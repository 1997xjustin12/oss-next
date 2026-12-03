import { cacheLife } from 'next/cache'
import { getProductByHandle } from '@/services/search.service'
import { cachedGeoapifyAutocomplete } from '@/services/geoapify.service'
import { getDeliveryRates } from '@/services/delivery.service'
import { CALL_FOR_RATES, defaultDeliveryOption, displayedDeliveryOption, hasQuotedDelivery } from '@/lib/delivery'
import { formatMoney } from '@/lib/formatters'
import { toQuoteProduct } from '@/lib/quoteProduct'
import { getPdpMediaOverrides } from '@/services/pdpMedia.service'
// Shapes live in types/ so the client-side summary panel can import them
// without pulling in this module's `'use cache'` directive.
import type { DeliveryQuoteContext, QuoteLine } from '@/types/deliveryQuote'
export type { DeliveryQuoteContext, QuoteLine } from '@/types/deliveryQuote'

/**
 * The quote a visitor is asking about, resolved on the server from the URL.
 *
 * The flow's state lives in the query string rather than a session because the
 * page has to be server-rendered for SEO, and a server render cannot read
 * localStorage — where the rest of the app keeps the visitor's ZIP and cart.
 * A link is also the only thing a visitor can send to a colleague, bookmark, or
 * come back to a day later.
 *
 * Every field is optional. Someone can land here from an ad with no parameters
 * at all, and that is a legitimate way to arrive: the form still works, the
 * summary just describes what it does not yet know instead of inventing a
 * container. Nothing here throws — a dead handle or a delivery lookup that
 * times out degrades to a thinner summary, never to an error page.
 */

const FALLBACK_TITLE = 'Your shipping container'

/**
 * A postcode as a place: "New York, NY 10001".
 *
 * Deliberately the same source and the same join as `zipcode_label`, the key
 * `useGeoapify.selectResult` writes — so the destination reads identically
 * whether the visitor set it here, on the product page, or in the header. The
 * delivery lookup also names the ZIP, but names it worse: it answers "South Los
 * Angeles" and "Manhattan" where geoapify says "Los Angeles" and "New York".
 *
 * The `String(… ?? '')` guards matter. Geoapify returns some postcodes with no
 * city at all — 30345 is one — and interpolating that directly renders the
 * literal text "undefined, GA 30345", which is exactly the bug this join was
 * written to avoid on the client.
 *
 * Never throws: an unresolvable ZIP falls back to the caller's own fallback.
 */
async function resolveZipLabel(zip: string): Promise<string | null> {
  'use cache'
  cacheLife('days')

  try {
    const data = await cachedGeoapifyAutocomplete({
      text: zip,
      limit: '1',
      type: 'postcode',
      filter: 'countrycode:us,ca',
    })

    const properties = (data.features?.[0] as { properties?: Record<string, unknown> } | undefined)
      ?.properties
    if (!properties) return null

    const city = String(properties.city ?? '')
    const stateCode = String(properties.state_code ?? '')
    const postcode = String(properties.postcode ?? '') || zip
    const place = [city, stateCode].filter(Boolean).join(', ')
    return [place, postcode].filter(Boolean).join(' ') || null
  } catch {
    return null
  }
}

function readQuantity(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? '', 10)
  // A quantity from a URL is untrusted input, and the summary multiplies by it.
  // Clamped rather than rejected: a nonsense value should not 500 the page.
  if (!Number.isFinite(n) || n < 1) return 1
  return Math.min(n, 99)
}

/**
 * `ip` is the visitor's address (visitorIp in lib/backendAuth.ts), passed down
 * so the backend counts the delivery lookup against them.
 *
 * Not cached itself: every part it assembles already is — the product
 * (getProductByHandle), the ZIP label (resolveZipLabel) and the delivery quote
 * (getDeliveryRates, shared across visitors). Caching this layer with `use
 * cache` would put `ip` in its key and make the whole quote per visitor.
 */
export async function resolveDeliveryQuote(
  params: {
    handle?: string
    zip?: string
    qty?: string
  },
  ip: string | null,
): Promise<DeliveryQuoteContext> {
  const handle = params.handle?.trim() || null
  const zip = params.zip?.trim() || null
  const quantity = readQuantity(params.qty)

  const [found, pdpMedia] = await Promise.all([handle ? getProductByHandle(handle) : null, getPdpMediaOverrides()])
  const product = found?.product ? toQuoteProduct(found.product, pdpMedia) : null

  const unitPrice = product?.unitPrice ?? 0
  const hasPrice = unitPrice > 0
  // Rental and rent-to-own quote a monthly payment. They never carry a quoted
  // delivery or tax below, so this suffix stays true of the total as well.
  const suffix = product?.priceSuffix ?? ''

  const lines: QuoteLine[] = []
  let runningTotal = hasPrice ? unitPrice * quantity : 0
  let deliveryLabel: string | null = zip
  let deliveryCharge: string | null = null
  let deliveryPending = true
  let salesTax: string | null = null

  if (hasPrice) {
    const base = product?.label ?? 'Item'
    lines.push({
      label: quantity > 1 ? `${base} x ${quantity}` : base,
      value: `${formatMoney(unitPrice * quantity)}${suffix}`,
      image: product?.image ?? null,
    })
  }

  // Delivery is the number this whole page exists to pin down, so it is worth
  // asking for even when we only have a ZIP and no product — but a miss here is
  // expected, not exceptional. Most depots quote nothing until a real address
  // is confirmed, which is exactly what the visitor is here to give us.
  if (zip) {
    // Both calls only need the ZIP, so they go together — the label must not
    // wait on a delivery lookup that can take seconds or time out entirely.
    const [result, geoLabel] = await Promise.all([
      getDeliveryRates({ zipcode: zip, quantity, ...(handle ? { slug: handle } : {}) }, ip),
      resolveZipLabel(zip),
    ])

    // Delivery's own destination is the fallback, not the first choice — see
    // `resolveZipLabel`. Either way the visitor gets a place rather than five
    // digits they cannot check at a glance.
    if (geoLabel) {
      deliveryLabel = geoLabel
    } else if (result.ok) {
      const { label, city, state } = result.rates.destination
      const place = [city, state].filter(Boolean).join(', ')
      deliveryLabel = [place, zip].filter(Boolean).join(' ') || label || zip
    }

    if (result.ok && hasQuotedDelivery(result.rates)) {
      // Tilt bed when priced, else the cheapest, as on the product page and in the cart.
      const shown = defaultDeliveryOption(result.rates)
      // `rate` is null whenever there is no quotable number — no depot on the
      // route, or a price over the ceiling upstream will not publish. Prefer
      // upstream's own formatting so this page and the PDP read the same.
      if (shown?.rate != null) {
        // The backend priced this quantity (trucks from total length: two 20ft
        // ride one truck), so its rate is the whole order's, as on the product
        // page and in the cart.
        const deliveryTotal = shown.rate
        deliveryCharge = formatMoney(deliveryTotal)
        deliveryPending = false
        lines.push({ label: 'Estimated Delivery', value: deliveryCharge })
        runningTotal += deliveryTotal
      }

      // Tax comes back with the same reply that priced delivery, as a rate
      // against the goods sub-total — see DeliveryRates.tax_rate. Applied to
      // the container price only: delivery is billed after the order, so it is
      // not part of what the backend taxed.
      if (result.rates.tax_rate && hasPrice) {
        const taxable = Math.round(unitPrice * quantity * result.rates.tax_rate * 100) / 100
        if (taxable > 0) {
          salesTax = formatMoney(taxable)
          runningTotal += taxable
        }
      }
    } else {
      // A rental or rent-to-own has a one-time rate on the product page that this
      // quote leaves out, so it is not told there is no rate.
      const hasPlanRate = result.ok && displayedDeliveryOption(result.rates) !== null
      deliveryCharge = hasPlanRate ? 'Quoted after we confirm your address' : CALL_FOR_RATES
      lines.push({ label: 'Delivery', value: deliveryCharge, muted: true })
    }
  }

  return {
    handle,
    productTitle: product?.title || FALLBACK_TITLE,
    productImage: product?.image ?? null,
    priceLabel: hasPrice ? `${formatMoney(unitPrice)}${suffix}` : null,
    zip,
    quantity,
    subtotal: hasPrice ? `${formatMoney(unitPrice * quantity)}${suffix}` : null,
    deliveryLabel,
    deliveryCharge,
    deliveryPending,
    salesTax,
    lines,
    total: runningTotal > 0 ? `${formatMoney(runningTotal)}${suffix}` : null,
    backHref: handle ? `/product/${handle}` : '/sale-shipping-containers',
    resolved: product !== null,
  }
}
