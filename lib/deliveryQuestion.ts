import { DEFAULT_SHIPPING_METHOD, completeZip } from '@/lib/shippingQuote'
import type { GetOrderTotalPayload } from '@/types/order'

/**
 * The one way this site asks the backend what delivery costs (2026-12-03).
 *
 * The product page, quote page, cart and checkout used to word the question
 * differently (the whole product record or part of it, a method or none, a ZIP
 * or a full address) and cache the answers apart, so two pages could show two
 * prices for one order. They now share a question, so they share an answer.
 */

type Line = { product_id?: unknown; quantity?: unknown }

/**
 * Lines as the backend needs them: id and quantity, one per product, in a fixed
 * order. It prices from its own catalogue: checked 2026-12-03 for a purchase, a
 * rental, a mixed cart and an accessory, with totals identical to the cent.
 */
export function pricingLines(items: readonly unknown[]): GetOrderTotalPayload['items'] {
  const byId = new Map<string, { product_id: unknown; quantity: number }>()
  for (const raw of items) {
    const { product_id, quantity } = raw as Line
    const key = String(product_id ?? '')
    const count = Number(quantity) || 0
    const seen = byId.get(key)
    if (seen) seen.quantity += count
    else byId.set(key, { product_id, quantity: count })
  }
  return [...byId.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
    .map(([, line]) => line) as unknown as GetOrderTotalPayload['items']
}

/** Canadian postal codes start with a letter; US ZIPs do not. */
export function countryForZip(zip: string): string {
  return /^[A-Za-z]/.test(zip.trim()) ? 'CA' : 'US'
}

/**
 * The delivery question for these lines and this ZIP, or null without a whole ZIP.
 *
 * ZIP only, never the street address: the backend measures a different distance
 * from a city than from its ZIP, so an address would price the same order twice.
 */
export function deliveryQuestion(items: readonly unknown[], zip: string | undefined): GetOrderTotalPayload | null {
  const country = countryForZip(zip ?? '')
  const whole = completeZip(zip ?? '', country)
  if (!whole || items.length === 0) return null
  return {
    items: pricingLines(items),
    shipping_zip_code: whole,
    shipping_country: country,
    shipping_method: DEFAULT_SHIPPING_METHOD,
  }
}
