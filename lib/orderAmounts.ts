import type { OrderTotal } from '@/types/order'

/** What an order costs, as the backend worked it out. */
export type OrderAmounts = {
  subTotal: number
  tax: number
  /** The backend's own total. Delivery is not in it while it is billed later. */
  total: number
}

/**
 * The amounts in a backend reply, or null when it is not a whole answer.
 *
 * Every page shows these rather than a price it remembers times a quantity. The
 * backend prices from its own catalogue and ignores any price sent to it
 * (checked 2026-12-03), so they are what the order will be recorded at.
 */
export function orderAmounts(total: Partial<OrderTotal> | null | undefined): OrderAmounts | null {
  if (!total) return null
  const subTotal = Number(total.sub_total ?? NaN)
  const tax = Number(total.total_tax ?? NaN)
  const sum = Number(total.total_price ?? NaN)
  if (![subTotal, tax, sum].every((n) => Number.isFinite(n) && n >= 0)) return null
  return { subTotal, tax, total: sum }
}

/** An amount in whole cents, so adding two never prints a stray fraction. */
export function cents(amount: number): number {
  return Math.round(amount * 100) / 100
}
