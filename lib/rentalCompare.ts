import type { ConfiguratorProduct } from '@/lib/configurator'

/**
 * The prices in the rental page's "Rent Vs. Buy Vs. Rent-To-Own" table
 * (docs/reference/shipping-container-rental-page.md §4.8): one container, a
 * used 20 ft standard, wind & water tight, three ways to pay, at one depot.
 * Pure, unit-tested; the server uses it to find the cheapest depot, the
 * browser to price the visitor's own.
 */

/** The container the table compares, in the configurator's spec codes. */
export const COMPARE_SPEC = { size: '20s', condition: 'used', grade: 'wwt' } as const

/** The term the rent and rent-to-own prices quote (the design's "(12 months)"). */
export const COMPARE_TERM = '12'

export type ComparePrices = {
  /** Monthly, over COMPARE_TERM. */
  rent: number | null
  /** Outright. */
  buy: number | null
  /** Monthly, over COMPARE_TERM. */
  rto: number | null
}

export type CompareProducts = { rental: readonly ConfiguratorProduct[]; buy: readonly ConfiguratorProduct[]; rto: readonly ConfiguratorProduct[] }

const isSpec = (product: ConfiguratorProduct) =>
  product.specs.size === COMPARE_SPEC.size && product.specs.condition === COMPARE_SPEC.condition && product.specs.grade === COMPARE_SPEC.grade

function lowest(products: readonly ConfiguratorProduct[], term?: string): number | null {
  const prices = products
    .filter((product) => isSpec(product) && (term === undefined || product.specs.term === term) && product.price > 0)
    .map((product) => product.price)
  return prices.length ? Math.min(...prices) : null
}

/** One depot's three prices for the compared container; null where it doesn't offer that way to pay. */
export function comparePrices({ rental, buy, rto }: CompareProducts): ComparePrices {
  return { rent: lowest(rental, COMPARE_TERM), buy: lowest(buy), rto: lowest(rto, COMPARE_TERM) }
}

export type CompareOffer = { location: string; prices: ComparePrices }

/**
 * The default before the visitor gives a ZIP: "the lowest location offer".
 * Among the depots that offer all three, the one with the lowest purchase
 * price (the column with the most spread; rents are the same nearly
 * everywhere), then the lowest rent-to-own. A depot missing a column is used
 * only when no depot has all three. Null when there is nothing at all.
 */
export function lowestOffer(offers: readonly CompareOffer[]): CompareOffer | null {
  const priced = offers.filter(({ prices }) => prices.rent !== null || prices.buy !== null || prices.rto !== null)
  const complete = priced.filter(({ prices }) => prices.rent !== null && prices.buy !== null && prices.rto !== null)
  const pool = complete.length ? complete : priced
  const key = (price: number | null) => price ?? Number.POSITIVE_INFINITY
  return (
    [...pool].sort(
      (a, b) =>
        key(a.prices.buy) - key(b.prices.buy) ||
        key(a.prices.rto) - key(b.prices.rto) ||
        key(a.prices.rent) - key(b.prices.rent) ||
        a.location.localeCompare(b.location),
    )[0] ?? null
  )
}
