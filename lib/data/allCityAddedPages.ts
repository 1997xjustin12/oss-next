import type { AllCityRow } from '@/lib/allCitySeed'

/**
 * /all-city/ pages that were not in WordPress's "Cities" posts, in the seed's
 * row shape. Apart from allCityPages.json, which the import script rewrites.
 *
 * - Williston, ND (2026-12-03): from WordPress's /williston-storage-units, which
 *   now redirects here (config/wpHiddenPages.ts). Heading and SEO are that
 *   page's, word for word. It named no depot: Minneapolis is the nearest US one.
 */
export const ALL_CITY_ADDED_ROWS: AllCityRow[] = [
  [
    'storage-units-in-williston-nd',
    'Williston',
    'Williston Storage Units',
    'Williston Storage Unit | Lowest Price Shipping Containers',
    'Williston storage unit. Lowest price guaranteed. Sturdy and reliable containers. Huge range of sizes and grades. Call us now!',
    'minneapolis-mn',
    3,
    null,
    'ND',
  ],
]
