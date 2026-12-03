import { SITE } from '@/config/site'
import { deliveryQuantity, toDeliveryOptions } from '@/lib/delivery'
import { countryForZip, deliveryQuestion } from '@/lib/deliveryQuestion'
import { ShippingRefusedError } from '@/lib/shippingQuote'
import { getOrderTotal, getSharedDelivery } from '@/services/order.service'
import { getProductByHandle } from '@/services/search.service'
import type { ProductHit } from '@/types/product'
import type { OrderTotal, ShippingQuote } from '@/types/order'
import type {
  DeliveryRates,
  DeliveryRatesResult,
} from '@/types/delivery'

/**
 * Delivery rates for one product and one destination.
 *
 * **Now served by the Django backend**, the same `api/orders/get-total` quote
 * the cart and checkout price against. It used to call WordPress
 * (`/wp-json/custom/v1/delivery-rates`), and that move is the point:
 *
 *   * WordPress was failing. Eight identical requests for ZIP 30303 on
 *     2026-09-21 returned six Cloudflare 502s; the two that answered came back
 *     `call_for_rate` with no depot and no distance, which this service cached
 *     as a success for an hour. That is why the product page showed a real
 *     price sometimes and "Call for rate" the rest of the time.
 *   * WordPress answered `distance_miles: 0` for every ZIP while still
 *     returning rates, so the summary could never show how far away the depot
 *     was. Django returns the real figure (5.75 mi for 30303, 122.65 for
 *     37402).
 *   * The product page and the cart were quoting from two different systems.
 *     A customer seeing $450 on the product page and "call for rate" at
 *     checkout is worse than either number on its own.
 *
 * The exported signature is unchanged on purpose — this file's whole job is to
 * hand callers {@link DeliveryRatesResult} whatever sits behind it, and the PDP,
 * the delivery-quote flow and the cart estimate all switched over without a
 * line of component code changing.
 *
 * ## What this costs
 *
 * Each uncached quote makes the backend call Google Distance Matrix, which is
 * billed. So the answer is saved once for every page and visitor
 * (getSharedDelivery in services/order.service.ts).
 */

export type DeliveryRatesQuery = {
  /** Destination ZIP or Canadian postal code. Required. */
  zipcode: string
  /** Product slug — the ES handle. Required; the backend prices real products. */
  slug?: string
  /**
   * How many of the product, 1 when unset. Sent to the backend as it is: the
   * delivery for several containers is not one container's times the count
   * (see deliveryQuantity in lib/delivery.ts).
   */
  quantity?: number
  /**
   * WP post id. Accepted for backwards compatibility with the old endpoint and
   * ignored: the backend prices a catalogue line, which is found by handle.
   */
  itemId?: number
  /**
   * Destination label, accepted and ignored. WordPress needed it to resolve
   * awkward ZIPs; the backend geocodes the ZIP itself.
   */
  state?: string
}

/**
 * The id the backend expects for a cart line.
 *
 * Same rule as `cartItemsToLineItems` in lib/cart, repeated here rather than
 * imported: that module is built for the browser's cart, and this one runs on
 * the server inside a cached function.
 */
function lineProductId(hit: ProductHit): number | string {
  const raw = hit as unknown as Record<string, unknown>
  const productId = Number(raw.product_id)
  if (Number.isInteger(productId) && productId > 0) return productId
  const objectId = Number(raw.objectID)
  if (Number.isInteger(objectId) && objectId > 0) return objectId
  return String(raw.objectID ?? '')
}

function toDeliveryRates(
  quote: ShippingQuote,
  product: ProductHit,
  slug: string,
  zipcode: string,
  taxRate: number | null,
): DeliveryRates {
  const options = toDeliveryOptions(quote)

  const depotTitle = quote.depot?.title ?? ''
  const trucks = Math.max(0, ...(quote.options ?? []).map((o) => Number(o.trucks) || 0))

  return {
    rates_available: quote.can_deliver !== false,
    // Our own cache, not upstream's — see getDeliveryRates.
    cached: false,
    product: {
      id: Number(lineProductId(product)) || 0,
      slug,
      title: String(product.desc_title || product.title || ''),
    },
    destination: {
      zipcode,
      label: '',
      // The backend geocodes the ZIP but does not echo the place back. The
      // quote page prefers its own Geoapify label anyway and falls back to the
      // bare ZIP, so empty is honest rather than guessed.
      city: '',
      state: '',
      country: countryForZip(zipcode),
      address: '',
    },
    depot: {
      address: String((quote.depot as unknown as Record<string, unknown>)?.address ?? ''),
      stores: depotTitle ? [depotTitle] : [],
      is_miami: /miami/i.test(depotTitle),
    },
    distance_miles: quote.distance_miles ?? null,
    duration_hours: null,
    trucks_needed: trucks || null,
    total_size: null,
    is_rent_to_own: false,
    handling_fee: 0,
    relocation_fee: 0,
    tax_rate: taxRate,
    options,
    call_for_rate: !options.some((o) => o.key !== 'pickup' && !o.call_for_rate && o.rate !== null),
    phone: SITE.telephoneDisplay,
    message: quote.need_to_call ? quote.restriction || '' : '',
    raw: null,
  }
}

const INCOMPLETE_ZIP: DeliveryRatesResult = {
  ok: false,
  reason: 'unresolved-zipcode',
  message: 'Enter a complete ZIP or postal code.',
}

/** A refusal is an answer, not a fault: it stays true until the address changes. */
function refused(code: string, message: string): DeliveryRatesResult {
  return { ok: false, reason: code === 'no_address' ? 'unresolved-zipcode' : 'undeliverable', message }
}

const FALLBACK_MESSAGE =
  'Delivery rates are unavailable right now. Please call for the best trucking rates.'

/**
 * A quote for one product, from the price every page shares (getSharedDelivery).
 *
 * `fresh` skips the saved price and asks the backend: the route's `refresh=1`,
 * for checking a price by hand. No page uses it, so no page can differ by it.
 */
export async function getDeliveryRates(
  query: DeliveryRatesQuery,
  ip: string | null,
  { fresh = false }: { fresh?: boolean } = {},
): Promise<DeliveryRatesResult> {
  const zipcode = query.zipcode?.trim()
  if (!zipcode) {
    return { ok: false, reason: 'missing-zipcode', message: 'Enter a ZIP or postal code.' }
  }

  const slug = query.slug?.trim()
  if (!slug) {
    return {
      ok: false,
      reason: 'product-not-found',
      message: 'A product is needed to quote delivery.',
    }
  }

  const found = await getProductByHandle(slug)
  if (!found?.product) {
    return { ok: false, reason: 'product-not-found', message: 'That product could not be found.' }
  }

  const product = found.product
  const items = [{ product_id: lineProductId(product), quantity: deliveryQuantity(query.quantity) }]

  try {
    // The visitor's address, passed down from the request, so the backend counts
    // this quote against them (lib/backendAuth.ts).
    let total: OrderTotal
    if (fresh) {
      const question = deliveryQuestion(items, zipcode)
      if (!question) return INCOMPLETE_ZIP
      total = await getOrderTotal(question, { ip })
    } else {
      const shared = await getSharedDelivery(items, zipcode, ip)
      if (!shared) return INCOMPLETE_ZIP
      if (shared.status === 400) return refused(shared.body.code, shared.body.error)
      total = shared.body
    }

    if (!total.shipping) {
      return { ok: false, reason: 'unavailable', message: FALLBACK_MESSAGE }
    }

    // The same reply that priced delivery also prices tax for this
    // destination. Kept as a rate against the sub-total it was worked out
    // from, so the page can apply it to the quantity on screen.
    const taxable = Number(total.sub_total)
    const taxed = Number(total.total_tax)
    const taxRate =
      Number.isFinite(taxable) && Number.isFinite(taxed) && taxable > 0 && taxed > 0
        ? taxed / taxable
        : null

    return { ok: true, rates: toDeliveryRates(total.shipping, product, slug, zipcode, taxRate) }
  } catch (err) {
    // "Too far to deliver" and "we need an address" are answers, not faults:
    // they are written for the customer and stay true until the address
    // changes, so they travel with their own message.
    if (err instanceof ShippingRefusedError) {
      return refused(err.code, err.message)
    }
    console.error('[delivery.service] quote failed:', err)
    return { ok: false, reason: 'unavailable', message: FALLBACK_MESSAGE }
  }
}
