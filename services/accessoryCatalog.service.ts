import { ALL_RESULTS_CAP, cachedEsSearch, DEFAULT_LOCATION, getProductsByIds } from '@/services/search.service'
import { ACCESSORY_HITS_PER_PAGE } from '@/lib/accessoryCatalog'
import { pickCartUpsell } from '@/lib/cartUpsell'
import type { ProductHit } from '@/types/product'

/** The accessories, cached by cachedEsSearch ('minutes'). */
async function searchAccessories(hitsPerPage: number): Promise<ProductHit[]> {
  const { hits } = await cachedEsSearch({
    query: '',
    hitsPerPage,
    page: 0,
    facets: [],
    facetFilters: [],
    productType: 'accessories',
    locationFilter: DEFAULT_LOCATION,
    sortParam: 'default',
    accessoryCategory: undefined,
    sizeFilter: [],
    conditionFilter: [],
    gradeFilter: [],
    heightFilter: [],
    containerTypeFilter: [],
    termFilter: [],
  })
  return hits as unknown as ProductHit[]
}

/**
 * The accessories page's first page of products, server-side.
 *
 * The visible grid is InstantSearch in the browser; this gives the server HTML
 * the same products for the ItemList structured data and the no-JavaScript
 * list, so crawlers see the catalogue without running the search. A failed
 * search yields an empty list: the page still renders, and the browser search
 * shows its own notice.
 */
export async function getAccessoryHighlights(): Promise<ProductHit[]> {
  try {
    return await searchAccessories(ACCESSORY_HITS_PER_PAGE)
  } catch (err) {
    console.error('[accessories] server product list failed:', err)
    return []
  }
}

/**
 * The Added to Cart dialog's accessories (config/cartUpsell.ts). A failed search
 * yields an empty list, and the dialog leaves the row out.
 */
export async function getCartUpsellAccessories(): Promise<ProductHit[]> {
  try {
    return pickCartUpsell(await searchAccessories(ALL_RESULTS_CAP))
  } catch (err) {
    console.error('[accessories] cart upsell failed:', err)
    return []
  }
}

/** What an accessory card shows: cut down from the catalogue product. */
export type AccessoryCard = { id: string; handle: string; title: string; price: number; image: string | null }

const toCard = (product: ProductHit): AccessoryCard => ({
  id: String(product.objectID),
  handle: String(product.handle ?? ''),
  title: product.title,
  price: Number(product.sale_price) || 0,
  image: product.images?.[0]?.src || null,
})

/** How many accessories the for-sale page's row shows. */
export const FEATURED_ACCESSORIES_MAX = 4

/**
 * The for-sale page's "Popular Accessories" row (§4.11 of
 * docs/reference/shipping-containers-for-sale-page.md): the products picked in
 * Admin → For-Sale Page, in that order, read by id (cached, tag `products`),
 * so their prices are the catalogue's. Ids no longer listed are skipped, and
 * any empty places (none picked, fewer than four, or one delisted) take the
 * Added to Cart dialog's next products, so the row stays full. A failed search
 * yields an empty row.
 */
export async function getFeaturedAccessories(ids: readonly string[]): Promise<AccessoryCard[]> {
  try {
    const wanted = ids.filter(Boolean).slice(0, FEATURED_ACCESSORIES_MAX)
    let picked: ProductHit[] = []
    if (wanted.length) {
      const found = await getProductsByIds(wanted)
      const byId = new Map(found.map((product) => [String(product.objectID), product]))
      picked = wanted.map((id) => byId.get(id)).filter((product): product is ProductHit => !!product)
    }
    if (picked.length < FEATURED_ACCESSORIES_MAX) {
      // Fewer than four picked, or a picked one delisted: the rest from the dialog's row, so the row stays full.
      const shown = new Set(picked.map((product) => String(product.objectID)))
      const fill = (await getCartUpsellAccessories()).filter((product) => !shown.has(String(product.objectID)))
      picked = [...picked, ...fill].slice(0, FEATURED_ACCESSORIES_MAX)
    }
    return picked.map(toCard)
  } catch (err) {
    console.error('[accessories] featured row failed:', err)
    return []
  }
}

/**
 * Every accessory, for Admin → For-Sale Page's product picker: id and
 * "title ($price)", by title. A failed search yields none (the picker then
 * keeps what is saved).
 */
export async function getAccessoryOptions(): Promise<{ value: string; label: string }[]> {
  try {
    return (await searchAccessories(ALL_RESULTS_CAP))
      .map(toCard)
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((card) => ({ value: card.id, label: `${card.title} (${card.price > 0 ? `$${card.price.toFixed(2)}` : 'no price'})` }))
  } catch (err) {
    console.error('[accessories] admin options failed:', err)
    return []
  }
}
