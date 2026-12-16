import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, OUTAGE_CACHE_LIFE, SHELL_OUTAGE_CACHE_LIFE } from '@/config/cache'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { conditionSlug, gradeSlug, sizeSlug } from '@/lib/containerSpecTerms'
import { resolveContainerVariant } from '@/lib/containerVariant'
import { resolveCondition, resolveGrade } from '@/lib/containerOverview'
import { getContainerImages } from '@/lib/containerImages'
import { getContainerVideo } from '@/lib/containerVideo'
import { getCustomFieldValue, isInStockHit } from '@/lib/pricing'
import { normaliseRating } from '@/lib/ratings'
import { comparePrices, lowestOffer, type CompareOffer } from '@/lib/rentalCompare'
import { sizePrices, type SizeOffer } from '@/lib/sizeCompare'
import { FOR_SALE_CONFIGURATOR } from '@/lib/data/forSaleContent'
import { ALL_RESULTS_CAP, customFieldsSearchWithin, getShippingContainersByLocation } from '@/services/search.service'
import { getPdpMediaOverrides } from '@/services/pdpMedia.service'
import type { PdpMediaOverrides } from '@/types/pdpMedia'
import type { ConfiguratorPaymentType, ConfiguratorProduct } from '@/lib/configurator'
import type { FormattedContainerHit, ProductHit } from '@/types/product'

function toConfiguratorProduct(hit: FormattedContainerHit, pdpMedia: PdpMediaOverrides): ConfiguratorProduct {
  const product = hit as unknown as ProductHit
  // Curated photographs replace the record's own, as on the product page.
  const curated = getContainerImages(product, pdpMedia)
  const images = curated.length > 0 ? curated : (product.images ?? []).map((img) => img.src).filter(Boolean)
  const rating = normaliseRating(product.ratings)

  return {
    id: product.objectID,
    handle: String(product.handle ?? ''),
    title: product.title,
    price: product.sale_price,
    sku: product.variants?.[0]?.sku ?? '',
    location: getCustomFieldValue(hit, 'location'),
    specs: {
      size: sizeSlug(resolveContainerVariant(product)),
      condition: conditionSlug(resolveCondition(product)),
      grade: gradeSlug(resolveGrade(product)),
      // Stored as a list literal, "['48']".
      term: getCustomFieldValue(hit, 'payment_term').match(/\d+/)?.[0] ?? '',
    },
    sizeLabel: getCustomFieldValue(hit, 'length_width'),
    conditionLabel: getCustomFieldValue(hit, 'condition'),
    images,
    video: getContainerVideo(product, pdpMedia),
    rating: { value: rating.value, count: rating.count },
  }
}

/**
 * A depot's containers of one payment type, ready for the configurator.
 *
 * The depot listing is about 260 KB (every container for sale, rent and
 * rent-to-own, with descriptions and metadata); this is the 48 or so the
 * configurator can offer, at a few hundred bytes each. Out-of-stock and
 * unpriced listings are left out, so their options show as unavailable.
 *
 * Throws when the search does: a failure is not cached as an empty depot.
 * It throws here, outside the cache: during a build an error thrown inside a
 * `'use cache'` function fails the page even when the page catches it (the
 * rent-to-own and rental pages do), as the depot search once did
 * (the old rent-to-own copy page's build, 2026-12-15; the same reason as
 * cachedLocationPool's).
 */
export async function getConfiguratorProducts(
  location: string,
  paymentType: ConfiguratorPaymentType,
): Promise<ConfiguratorProduct[]> {
  const result = await cachedConfiguratorProducts(location, paymentType)
  if (!result.ok) throw new Error(`[configurator] the ${paymentType} products at ${location} could not be read`)
  return result.products
}

/** getConfiguratorProducts' cache: a failure answers `{ ok: false }`, kept a minute only. */
async function cachedConfiguratorProducts(
  location: string,
  paymentType: ConfiguratorPaymentType,
): Promise<{ ok: true; products: ConfiguratorProduct[] } | { ok: false }> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  try {
    // The overrides read carries its own tag into this entry, so a save in
    // Admin → Container Media refreshes the configurator too.
    const [hits, pdpMedia] = await Promise.all([getShippingContainersByLocation(location), getPdpMediaOverrides()])
    cacheLife('minutes')
    return {
      ok: true,
      products: hits
        .filter((hit) => getCustomFieldValue(hit, 'payment_type') === paymentType)
        .filter((hit) => hit.sale_price > 0 && isInStockHit(hit))
        .map((hit) => toConfiguratorProduct(hit, pdpMedia)),
    }
  } catch (err) {
    console.error('[configurator] products at', location, 'failed:', err)
    cacheLife(OUTAGE_CACHE_LIFE)
    return { ok: false }
  }
}

/** What the compared container's listings carry, as custom field values. */
const COMPARE_FILTERS = { length_width: ["20'"], condition: ['Used'], grade: ['Wind and Water tight (WWT)'] }

/**
 * The rental page's "Rent Vs. Buy Vs. Rent-To-Own" table before the visitor
 * gives a ZIP: the depot with the lowest offer for a used 20 ft WWT, and its
 * three prices (lib/rentalCompare.ts picks it).
 *
 * Three searches across every depot (one per way to pay, filtered to that
 * container), not one per depot: the depot searches are the slow part of a
 * build. The national listing ("Various North America") is left out: it is not
 * a depot, and not the cheapest (2026-12-14: $1,350 to buy against Chicago's
 * $1,099). Cached for hours; a price change reaches it through the products
 * tag. Null when the search fails, takes over 20 s (each search runs
 * uncached with a deadline, so a stalled backend can't fail the build) or
 * nothing is listed: the table then waits for the visitor's depot.
 */
export async function getLowestCompareOffer(): Promise<CompareOffer | null> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  try {
    const search = (paymentType: ConfiguratorPaymentType) =>
      customFieldsSearchWithin({ filters: { ...COMPARE_FILTERS, payment_type: [paymentType] }, page: 0, hitsPerPage: ALL_RESULTS_CAP })
    const [rental, buy, rto] = await Promise.all([search('rental'), search('buy'), search('rto')])

    const byDepot = new Map<string, { rental: ConfiguratorProduct[]; buy: ConfiguratorProduct[]; rto: ConfiguratorProduct[] }>()
    const add = (type: 'rental' | 'buy' | 'rto', hits: FormattedContainerHit[]) => {
      for (const hit of hits) {
        if (!(hit.sale_price > 0) || !isInStockHit(hit)) continue
        const product = toConfiguratorProduct(hit, {})
        if (!product.location || product.location === DEFAULT_LOCATION) continue
        const depot = byDepot.get(product.location) ?? { rental: [], buy: [], rto: [] }
        depot[type].push(product)
        byDepot.set(product.location, depot)
      }
    }
    add('rental', rental.hits)
    add('buy', buy.hits)
    add('rto', rto.hits)

    cacheLife('hours')
    return lowestOffer([...byDepot].map(([location, products]) => ({ location, prices: comparePrices(products) })))
  } catch (err) {
    console.error('[configurator] lowest compare offer failed:', err)
    cacheLife(SHELL_OUTAGE_CACHE_LIFE)
    return null
  }
}

/**
 * The for-sale page's size table before the visitor gives a ZIP: one real
 * depot's starting purchase price per size (lib/sizeCompare.ts). The depot is
 * the rental table's "lowest location offer" (getLowestCompareOffer, cached),
 * so both pages name the same depot; the prices are its own buy listings
 * (getConfiguratorProducts, cached). Searching every depot's buy listings
 * instead is over 2,300 hits, more than one search returns. Null when either
 * read fails: the table then waits for the visitor's depot.
 */
export async function getSizeCompareOffer(): Promise<SizeOffer | null> {
  const offer = await getLowestCompareOffer()
  if (!offer) return null
  const products = await getConfiguratorProducts(offer.location, 'buy').catch(() => null)
  if (!products) return null
  return { location: offer.location, prices: sizePrices(products, FOR_SALE_CONFIGURATOR.groups) }
}
