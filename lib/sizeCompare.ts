import type { ConfiguratorGroup, ConfiguratorProduct } from '@/lib/configurator'

/**
 * The prices in the for-sale page's "Find The Right Container Size For You"
 * table (docs/reference/shipping-containers-for-sale-page.md §4.8): the
 * starting purchase price of each size at one depot. Pure, unit-tested; the
 * server uses it for the default depot, the browser for the visitor's own.
 */

/** The table's columns, in order, by the configurator's size code. */
export const SIZE_COMPARE_SIZES = ['20s', '40s', '40h'] as const
export type SizeCompareSize = (typeof SIZE_COMPARE_SIZES)[number]

export type SizePrices = Record<SizeCompareSize, number | null>
export type SizeOffer = { location: string; prices: SizePrices }

/**
 * Each size's lowest purchase price among the products the configurator can
 * offer (every group's value one of its options: so not AS IS), so the
 * table's starting price is one a visitor can pick and add to the cart. Null
 * where the depot has none in that size.
 */
export function sizePrices(products: readonly ConfiguratorProduct[], groups: readonly ConfiguratorGroup[]): SizePrices {
  const offered = groups.map((g) => ({ key: g.key, values: new Set(g.options.map((o) => o.value)) }))
  const prices: SizePrices = { '20s': null, '40s': null, '40h': null }
  for (const product of products) {
    if (!(product.price > 0) || !offered.every(({ key, values }) => values.has(product.specs[key]))) continue
    const size = product.specs.size
    if (!(SIZE_COMPARE_SIZES as readonly string[]).includes(size)) continue
    const current = prices[size as SizeCompareSize]
    if (current === null || product.price < current) prices[size as SizeCompareSize] = product.price
  }
  return prices
}
