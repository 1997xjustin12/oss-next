import type { ConfiguratorProduct } from '@/lib/configurator'

/**
 * The rent-to-own page's payment-plan table (docs/reference/rent-to-own-financing-page.md
 * §4.7): monthly prices by size and condition (rows) and term (columns), from
 * the configurator's products for one depot. Pure, unit-tested.
 *
 * A cell is the lowest price among the grades the depot has for it, so it
 * reads as "from"; a row the depot has nothing for is left out, an empty cell
 * is null.
 */

export const RTO_TABLE_TERMS = ['12', '24', '36', '48'] as const

const ROWS = [
  { size: '20s', condition: 'used', label: '20’ Standard (Used)' },
  { size: '20s', condition: 'new', label: '20’ Standard (New)' },
  { size: '40s', condition: 'used', label: '40’ Standard (Used)' },
  { size: '40s', condition: 'new', label: '40’ Standard (New)' },
  { size: '40h', condition: 'used', label: '40’ High Cube (Used)' },
  { size: '40h', condition: 'new', label: '40’ High Cube (New)' },
] as const

export type RtoPriceRow = { key: string; label: string; prices: (number | null)[] }

export function rtoPriceTable(products: readonly ConfiguratorProduct[]): RtoPriceRow[] {
  const lowest = new Map<string, number>()
  for (const p of products) {
    if (!(p.price > 0)) continue
    const key = `${p.specs.size}|${p.specs.condition}|${p.specs.term}`
    const seen = lowest.get(key)
    if (seen === undefined || p.price < seen) lowest.set(key, p.price)
  }
  return ROWS.map((row) => ({
    key: `${row.size}-${row.condition}`,
    label: row.label,
    prices: RTO_TABLE_TERMS.map((term) => lowest.get(`${row.size}|${row.condition}|${term}`) ?? null),
  })).filter((row) => row.prices.some((price) => price !== null))
}

/** "Chicago, IL 60601" → "Chicago IL": the visitor's place, for the heading. */
export function placeName(label: string, postcode: string): string {
  let name = label.trim()
  if (postcode && name.endsWith(postcode)) name = name.slice(0, -postcode.length).trim()
  name = name.replace(/,\s*$/, '').replace(/,\s*/g, ' ')
  // A bare postcode (the label's fallback) names no place.
  return /^[\dA-Z\s-]+$/i.test(name) && /\d/.test(name) ? '' : name
}

/**
 * A featured card's rent-to-own price (the rent-to-own page's "Near Me" cards):
 * the monthly price of the card's own container (`depotSpec`, e.g.
 * `used_20s_wwt`) over `term` months, the lowest-priced term. Without that
 * grade at the depot, the lowest grade of the same size and condition; none:
 * null (the card shows no price).
 */
export function rtoCardPrice(products: readonly ConfiguratorProduct[], depotSpec: string, term = '48'): number | null {
  const [condition, size, grade] = depotSpec.split('_')
  let exact: number | null = null
  let fallback: number | null = null
  for (const p of products) {
    if (!(p.price > 0) || p.specs.condition !== condition || p.specs.size !== size || p.specs.term !== term) continue
    if (p.specs.grade === grade && (exact === null || p.price < exact)) exact = p.price
    if (fallback === null || p.price < fallback) fallback = p.price
  }
  return exact ?? fallback
}
