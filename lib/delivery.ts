import { formatMoney } from '@/lib/formatters'
import type { DeliveryRates, DeliveryRateOption } from '@/types/delivery'
import type { ShippingOption, ShippingQuote } from '@/types/order'

/**
 * Collecting it yourself is not a delivery price.
 *
 * Two spellings because two systems: WordPress called it `pick-up`, the Django
 * backend calls it `pickup`. Quotes saved before the switch still carry the
 * old key, so both are recognised rather than one being migrated.
 */
function isPickup(option: DeliveryRateOption): boolean {
  return option.key === 'pick-up' || option.key === 'pickup'
}

/**
 * Readers for a delivery-rate response.
 *
 * Pure functions over the shape, deliberately kept out of
 * `services/delivery.service.ts`: that module contains a `'use cache'`
 * function, and Next refuses to pull such a module into a client bundle. The
 * PDP reads these from a Client Component, so they live here.
 */

/**
 * Whether there is a real delivery price to put on screen.
 *
 * The distinction `rates_available` fails to make. A far-flung destination
 * comes back `rates_available: true` with every delivery rate `null` and
 * `call_for_rate: true`, because anything over $1,000 is withheld upstream in
 * favour of a phone call. Pick-up is excluded here — it is always $0 and always
 * available, so counting it would make every response look quotable.
 */
export function hasQuotedDelivery(rates: Pick<DeliveryRates, 'options'>): boolean {
  return rates.options.some(
    (o) => !isPickup(o) && o.available && !o.call_for_rate && o.rate !== null,
  )
}

/** The delivery options worth rendering as prices, cheapest first. */
export function quotedDeliveryOptions(rates: Pick<DeliveryRates, 'options'>): DeliveryRateOption[] {
  return rates.options
    .filter((o) => o.available && !o.call_for_rate && o.rate !== null)
    .sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0))
}

/** The cheapest quotable delivery method, or null when the customer must call. */
export function cheapestDeliveryOption(rates: Pick<DeliveryRates, 'options'>): DeliveryRateOption | null {
  return quotedDeliveryOptions(rates).find((o) => !isPickup(o)) ?? null
}

/**
 * The delivery method every page shows by default: tilt bed whenever it has a
 * quotable rate, else the cheapest method that has one (decided 2026-12-02).
 *
 * It used to be the cheapest outright, which was tilt bed while tilt bed was
 * cheaper. Once the admins' rates made flat bed cheaper at some depots, pages
 * switched to flat bed, which needs the customer to have lifting equipment on
 * site. Tilt bed sets the container on the ground, so it leads; flat bed is
 * only shown when tilt bed has no published rate (withheld as "call for a
 * quote", say). Checkout still offers every method.
 */
export function defaultDeliveryOption(rates: Pick<DeliveryRates, 'options'>): DeliveryRateOption | null {
  const quoted = quotedDeliveryOptions(rates).filter((o) => !isPickup(o))
  return quoted.find((o) => o.key === PREFERRED_DELIVERY_METHOD) ?? quoted[0] ?? null
}

/** Shown in place of a delivery price when one was asked for and none came back. */
export const CALL_FOR_RATES = 'Call for Rates'

/** The method pages lead with when it has a rate (the backend's id). */
export const PREFERRED_DELIVERY_METHOD = 'tilt_bed'

/** The most containers one delivery quote is asked for (the product page's own limit). */
export const DELIVERY_MAX_QUANTITY = 99

/**
 * The quantity a delivery quote is asked for: a whole number from 1 to
 * DELIVERY_MAX_QUANTITY, 1 for anything else (it often comes from a URL).
 *
 * The backend is asked for the real quantity rather than one container times
 * the quantity: it works out trucks from the total length, so two 20ft
 * containers ride one truck ($450 at Atlanta 30303, 2026-12-02), where
 * multiplying showed $900 and disagreed with the cart.
 */
export function deliveryQuantity(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number.parseInt(String(raw ?? ''), 10)
  if (!Number.isFinite(n) || n < 1) return 1
  return Math.min(Math.floor(n), DELIVERY_MAX_QUANTITY)
}

/**
 * The delivery row's name on the product page.
 *
 * A rental's figure is two trips, out and back: the backend prices it with 2
 * trucks ($900 where buying is $450, Atlanta 30303, 2026-12-02), so it is
 * named for both. Buy and rent-to-own are one trip, an estimate until the
 * address is confirmed.
 */
export function deliveryRowLabel(tab: 'buy' | 'rent' | 'rto'): string {
  return tab === 'rent' ? 'Delivery and Pickup' : 'Estimated Delivery'
}

/** The backend's reason for a method it prices but does not offer on these lines. */
const RENTAL_OR_RENT_TO_OWN = 'rto_rental'

/**
 * Above this the backend asks for a phone call rather than publishing a rate.
 *
 * It says so with `call_for_quote` on a purchase. On a rental or rent-to-own
 * line `rto_rental` takes that reason's place, so the ceiling is applied here.
 */
const PUBLISHED_RATE_CEILING = 1000

/** The rate to show for a rental or rent-to-own line, or null when there is none to show. */
export function planDeliveryRate(option: {
  available: boolean
  hidden_reason?: string
  cost: number
}): number | null {
  if (option.available || option.hidden_reason !== RENTAL_OR_RENT_TO_OWN) return null
  return option.cost > 0 && option.cost <= PUBLISHED_RATE_CEILING ? option.cost : null
}

/**
 * The delivery method the product page shows: a purchase's quotable rate, else
 * the rate for a rental or rent-to-own line. Tilt bed first either way, then
 * the cheapest (defaultDeliveryOption).
 */
export function displayedDeliveryOption(rates: Pick<DeliveryRates, 'options'>): DeliveryRateOption | null {
  const quoted = defaultDeliveryOption(rates)
  if (quoted) return quoted

  const planRates = rates.options
    .flatMap((o) => (!isPickup(o) && o.plan_rate !== null ? [{ ...o, rate: o.plan_rate }] : []))
    .sort((a, b) => a.rate - b.rate)
  return planRates.find((o) => o.key === PREFERRED_DELIVERY_METHOD) ?? planRates[0] ?? null
}

/**
 * "Shipping is Additional" is a $0 placeholder meaning the rate is quoted after
 * the order. Left in the list it would sort to the front as the cheapest option
 * and the page would announce free delivery.
 */
const NOT_A_DELIVERY_PRICE = new Set(['additional', 'free_shipping'])

/** Per-method rate card, when the depot publishes one. */
function rateCard(quote: ShippingQuote, id: string): { perMile: number | null; min: number | null } {
  const depot = quote.depot as unknown as Record<string, unknown> | undefined
  const num = (value: unknown) => {
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  }
  if (id === 'tilt_bed') {
    return { perMile: num(depot?.tilt_bed_rate_per_mile), min: num(depot?.tilt_bed_min_rate) }
  }
  if (id === 'flat_bed') {
    return { perMile: num(depot?.flat_bed_rate_per_mile), min: num(depot?.flat_bed_min_rate) }
  }
  return { perMile: null, min: null }
}

function toOption(quote: ShippingQuote, option: ShippingOption): DeliveryRateOption {
  // A withheld rate keeps its price to itself. The backend still sends the
  // figure it declined to publish (it hides anything over $1,000 in favour of a
  // phone call), and printing it would undo that decision.
  const withheld = !option.available || option.hidden_reason === 'call_for_quote'
  const rate = withheld ? null : option.cost
  const card = rateCard(quote, option.id)

  return {
    key: option.id,
    label: option.plain_label || option.label,
    rate,
    rate_formatted: rate === null ? '' : formatMoney(rate),
    available: option.available,
    call_for_rate: withheld,
    rate_per_mile: card.perMile,
    min_rate: card.min,
    // Not when the backend refuses the route: a figure it worked out for an
    // address it will not deliver to is not a rate.
    plan_rate: quote.can_deliver === false ? null : planDeliveryRate(option),
  }
}

/** A backend quote's methods, as every page reads them. */
export function toDeliveryOptions(quote: ShippingQuote): DeliveryRateOption[] {
  return (quote.options ?? [])
    .filter((option) => !NOT_A_DELIVERY_PRICE.has(option.id))
    .map((option) => toOption(quote, option))
}

/** What a page shows for delivery: a price, or "Call for Rates". */
export type DeliveryDisplay =
  | { kind: 'price'; amount: number; method: string; methodLabel: string; rowLabel: string }
  | { kind: 'call'; rowLabel: string }

/**
 * What the cart, checkout and quote page show for a backend quote: the product
 * page's own choice (displayedDeliveryOption), so the four cannot differ. Null
 * when there is no delivery to show (no quote, or accessories only). Never
 * pickup: that is the customer's to choose, not a price for delivery.
 */
export function deliveryDisplay(quote: ShippingQuote | undefined): DeliveryDisplay | null {
  if (!quote || quote.accessories_only) return null
  const rowLabel = deliveryRowLabel(quote.is_rental ? 'rent' : 'buy')
  const shown = displayedDeliveryOption({ options: toDeliveryOptions(quote) })
  return shown?.rate != null
    ? { kind: 'price', amount: shown.rate, method: shown.key, methodLabel: shown.label, rowLabel }
    : { kind: 'call', rowLabel }
}
