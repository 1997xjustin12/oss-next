import { cacheLife, cacheTag } from 'next/cache'
import { Client } from '@elastic/elasticsearch'
import { CACHE_TAGS, OUTAGE_CACHE_LIFE } from '@/config/cache'
import { PLP_ORDER_MAX_PRODUCTS } from '@/config/plpOrder'
import { sortByPlpOrder } from '@/lib/plpOrder'
import { getPlpOrder } from '@/lib/plpOrderSettings'
import { DEFAULT_LOCATION, SHIPPING_CONTAINER_CATEGORIES } from '@/lib/constants'
import { formatProduct, getCustomFieldValue, isContainerHit } from '@/lib/pricing'
import type { FormattedContainerHit, ProductDetailResponse, ProductHit, ShippingContainerHit } from '@/types/product'

function cleanEnv(val: string | undefined): string {
  return (val ?? '').split('#')[0].trim().replace(/\/$/, '')
}

const client = new Client({
  node: cleanEnv(process.env.ELASTIC_URL) || 'http://localhost:9200',
  auth: { apiKey: cleanEnv(process.env.ELASTIC_API_KEY) },
  // Bounded on purpose. Without these a single slow Elasticsearch response
  // holds the request open until the platform kills it, which the listing page
  // experiences as a hard failure rather than a slow one. 8s is far longer than
  // a healthy query (tens of milliseconds) and short enough to retry inside a
  // request the visitor is still waiting on.
  requestTimeout: 8_000,
  // One retry covers the common case — a dropped connection or a node briefly
  // rebalancing. More would multiply the worst-case wait.
  maxRetries: 1,
})

const INDEX = cleanEnv(process.env.NEXT_PUBLIC_SEARCH_INDEX) || 'onsite_products_index'

/**
 * For /api/health?checks: can the product index be read? A count, not a ping,
 * because the API key may lack the cluster privilege a ping needs. No retry,
 * and the caller puts its own deadline on it.
 */
export async function pingSearchIndex(timeoutMs: number): Promise<void> {
  await client.count({ index: INDEX }, { requestTimeout: timeoutMs, maxRetries: 0 })
}

/**
 * "This product is for sale": the one filter every storefront read uses (the
 * listings, the PDP and its related products, the sitemap, the feeds).
 *
 * `published`, the backend's own switch, not WordPress's `status`. Until
 * 2026-11-23 the two agreed on every document, because every product came from
 * the WordPress import. A product created in the new backend has
 * `published: true` but `status: null`, so it 404ed on its own page and was
 * missing from every list (sea-rail-…-clamp-brand-new-380mm). Checked on the
 * switch: no document has `status: 'publish'` without `published: true`, so
 * nothing that showed before disappears.
 */
const PUBLISHED = { term: { published: true } } as const

/**
 * Every category an accessory is filed under. Checked against the index on
 * 2026-10-26: "Accessories" (161 products) is spelled with a double s. The
 * single-s "Accesories" this list used to hold matches nothing, so products
 * filed only under "Accessories" never reached the accessories listing, and
 * "Lighting" was missing. The old spelling stays, harmlessly, in case any
 * document still carries it.
 */
export const ACCESSORY_CATEGORY_NAMES = ['Accessories', 'Accesories', 'Lighting', 'Others', 'Shelving', 'Parts', 'Security', 'Ramp']

const FACET_FIELD_MAP: Record<string, string> = {
  'product_category.category_name': 'product_category.category_name.keyword',
  tags: 'tags',
}

export type FacetFilter = string | string[]

/** InstantSearch numeric filter, e.g. "variants.price>=50"; arrays are OR groups. */
export type NumericFilter = string | string[]

/**
 * Numeric fields a client may filter on. Anything else is ignored rather than
 * passed to Elasticsearch, so a request cannot range-scan arbitrary fields.
 */
const NUMERIC_FILTER_FIELDS = new Set(['variants.price', 'variants.qty'])
const NUMERIC_OPS = { '>=': 'gte', '<=': 'lte', '>': 'gt', '<': 'lt' } as const

export type SearchInput = {
  query:               string
  hitsPerPage:         number
  page:                number
  facets:              string[]
  facetFilters:        FacetFilter[]
  numericFilters?:     NumericFilter[]
  productType:         string | undefined
  locationFilter:      string
  sortParam:           string
  accessoryCategory:   string | undefined
  sizeFilter:          string[]
  conditionFilter:     string[]
  gradeFilter:         string[]
  heightFilter:        string[]
  containerTypeFilter: string[]
  termFilter:          string[]
}

export { DEFAULT_LOCATION }

function buildFilters(facetFilters: FacetFilter[] = []): object[] {
  const clauses: object[] = []
  for (const group of facetFilters) {
    const entries = Array.isArray(group) ? group : [group]
    const terms = entries.map((f) => {
      const sep   = f.indexOf(':')
      const facet = f.substring(0, sep)
      const value = f.substring(sep + 1)
      const field = FACET_FIELD_MAP[facet] ?? `${facet}.keyword`
      return { term: { [field]: value } }
    })
    if (terms.length === 1) {
      clauses.push(terms[0])
    } else {
      clauses.push({ bool: { should: terms, minimum_should_match: 1 } })
    }
  }
  return clauses
}

function numericClause(filter: string): object | null {
  const m = filter.replace(/\s+/g, '').match(/^([\w.]+)(>=|<=|>|<|=)(-?\d+(?:\.\d+)?)$/)
  if (!m || !NUMERIC_FILTER_FIELDS.has(m[1])) return null
  const [, field, op, raw] = m
  const value = Number(raw)
  if (op === '=') return { term: { [field]: value } }
  return { range: { [field]: { [NUMERIC_OPS[op as keyof typeof NUMERIC_OPS]]: value } } }
}

/** InstantSearch numericFilters to Elasticsearch clauses: AND between entries, OR inside an array. */
export function buildNumericFilters(numericFilters: NumericFilter[] = []): object[] {
  const clauses: object[] = []
  for (const group of numericFilters) {
    const entries = (Array.isArray(group) ? group : [group])
      .map(numericClause)
      .filter((c): c is object => c !== null)
    if (entries.length === 1) clauses.push(entries[0])
    else if (entries.length > 1) clauses.push({ bool: { should: entries, minimum_should_match: 1 } })
  }
  return clauses
}

function buildAggs(facets: string[] = []): Record<string, object> {
  const aggs: Record<string, object> = {}
  for (const f of facets) {
    const field = FACET_FIELD_MAP[f] ?? `${f}.keyword`
    aggs[f] = { terms: { field, size: 50 } }
  }
  return aggs
}

function aggsToFacets(
  aggs: Record<string, { buckets?: { key: string | number; doc_count: number }[] }>,
): Record<string, Record<string, number>> {
  return Object.fromEntries(
    Object.entries(aggs)
      .filter(([, v]) => v?.buckets)
      .map(([name, { buckets = [] }]) => [
        name,
        Object.fromEntries(buckets.map((b) => [String(b.key), b.doc_count])),
      ]),
  )
}

function buildSort(sortParam: string): object[] {
  switch (sortParam) {
    case 'price_asc':  return [{ 'variants.price': { order: 'asc',  mode: 'min' } }]
    case 'price_desc': return [{ 'variants.price': { order: 'desc', mode: 'max' } }]
    // ratings is an object now ({ rating, review_count }) — sorting on the
    // bare field no longer works, the score lives at ratings.rating.
    case 'best_rated': return [{ 'ratings.rating': { order: 'desc' } }]
    case 'name_asc':   return [{ 'title.keyword': { order: 'asc' } }]
    case 'name_desc':  return [{ 'title.keyword': { order: 'desc' } }]
    case 'newest':     return [{ created_at: { order: 'desc' } }]
    default:           return []
  }
}

function cfFilter(fieldName: string, values: string[]): object {
  return {
    bool: {
      must: [
        { term:  { 'custom_fields.name.keyword':  fieldName } },
        { terms: { 'custom_fields.value.keyword': values } },
      ],
    },
  }
}

export type CustomFieldFilters = Record<string, string[]>

export type CustomFieldsSearchInput = {
  filters:     CustomFieldFilters
  categories?: string[]
  page:        number
  hitsPerPage: number
}

// Generic custom_fields filtering (any custom_fields.name) + pagination, for
// consumers that don't need the full PLP facet/sort machinery of cachedEsSearch.
export async function cachedCustomFieldsSearch(input: CustomFieldsSearchInput) {
  'use cache'
  cacheLife('minutes')
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS, CACHE_TAGS.SEARCH)

  return customFieldsSearch(input)
}

/**
 * The search, uncached, rejecting after LOCATION_POOL_DEADLINE_MS (20 s): for
 * a `'use cache'` function that runs several searches and must answer before
 * Next's 54 s limit on filling a cache during a build. Through
 * cachedCustomFieldsSearch, a stalled search is a nested cache fill with no
 * limit of its own, and it failed the rental page's build
 * (getLowestCompareOffer, 2026-12-15). The caller catches and falls back.
 */
export async function customFieldsSearchWithin(input: CustomFieldsSearchInput) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const search = customFieldsSearch(input)
  // The search may still fail after the deadline has answered; that must not surface as unhandled.
  search.catch(() => {})
  try {
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`no answer within ${LOCATION_POOL_DEADLINE_MS / 1000} s`)), LOCATION_POOL_DEADLINE_MS)
    })
    return await Promise.race([search, deadline])
  } finally {
    clearTimeout(timer)
  }
}

/** The search itself, uncached: cachedCustomFieldsSearch and cachedLocationPool each cache it their own way. */
async function customFieldsSearch(input: CustomFieldsSearchInput) {
  const { filters, categories = [], page, hitsPerPage } = input

  const filterClauses = Object.entries(filters)
    .filter(([, values]) => values.length > 0)
    .map(([name, values]) => cfFilter(name, values))

  if (categories.length > 0) {
    filterClauses.push({ terms: { 'product_category.category_name.keyword': categories } })
  }

  /**
   * Published only.
   *
   * The index is not a catalogue of what is for sale — it holds every product
   * document, and as of 2026-09-30 that is 10,264 `publish` against 249
   * `private` and 15 `draft`. **107 of those unpublished ones are in a
   * shipping-container category**, so without this clause they reached both
   * callers of this function: the listing API, and the PDP's related products.
   *
   * The second is the one that mattered. `related_products` is not a "you may
   * also like" row — ProductInfoPanel builds the size, condition and grade
   * selector from it, so an unpublished variant appeared as a selectable
   * option, priced, and could be added to the cart. A draft container was
   * purchasable on the Chicago depot's pages, which carried 45 of them.
   *
   * The same filter (PUBLISHED) as `getAllProductHandles` and
   * `getAllProductsForFeed`, so the sitemap, the feeds and the storefront
   * answer the same question the same way.
   */
  filterClauses.push(PUBLISHED)

  const esResponse = await client.search({
    index: INDEX,
    from:  page * hitsPerPage,
    size:  hitsPerPage,
    query: { bool: { filter: filterClauses } },
  })

  const total =
    typeof esResponse.hits.total === 'number'
      ? esResponse.hits.total
      : (esResponse.hits.total?.value ?? 0)

  const hits = esResponse.hits.hits.map((hit) =>
    formatProduct({
      objectID: hit._id ?? '',
      ...(hit._source as Record<string, unknown>),
    }),
  )

  return {
    hits,
    total,
    nbPages: Math.ceil(total / hitsPerPage),
  }
}

// Hard ceiling for "return everything" queries — keeps an unfiltered request
// from trying to dump the entire index in one response.
export const ALL_RESULTS_CAP = 1000

/**
 * `choices` (every value a field allows — about 2.5 KB for `location` alone)
 * and `group_name` ride on every custom field of every hit. Nothing in the
 * storefront reads them (fields are read by name and value), and they were
 * about half of each depot response and of the product page payload.
 */
function withoutFieldMetadata<T>(hit: T): T {
  const fields = (hit as { custom_fields?: unknown }).custom_fields
  if (!Array.isArray(fields)) return hit
  return {
    ...hit,
    custom_fields: fields.map((field) => {
      if (!field || typeof field !== 'object') return field
      const rest = { ...(field as Record<string, unknown>) }
      delete rest.choices
      delete rest.group_name
      return rest
    }),
  }
}

// Quick helper for the common case: every shipping container at a given location.
// Throws when the search failed, outside any cache (see cachedLocationPool), so
// a caller's own fallback can catch it.
export async function getShippingContainersByLocation(location: string) {
  const pool = await cachedLocationPool(location)
  if (!pool.ok) throw new Error(`[search] the search for containers at ${location} failed`)
  return pool.hits
}

/**
 * Every shipping container at a location, cached, and **never throwing**: a
 * failed search comes back as `{ ok: false }`, cached for a minute only.
 *
 * Why not throw from here: during a build, an error thrown inside a
 * `'use cache'` function fails the page being prerendered even when the code
 * around it catches the error. The depot pages' fallback (withSearchFallback)
 * did catch an Elasticsearch timeout and still lost the build
 * (/all-city/abbott-shipping-containers, 2026-11-18). Answering inside the
 * cache and throwing outside it lets every caller's fallback work.
 */
async function cachedLocationPool(location: string): Promise<{ ok: true; hits: FormattedContainerHit[] } | { ok: false }> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS, CACHE_TAGS.SEARCH)
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const search = customFieldsSearch({
      filters:     { location: [location] },
      categories:  SHIPPING_CONTAINER_CATEGORIES,
      page:        0,
      hitsPerPage: ALL_RESULTS_CAP,
    })
    // The search may still fail after the deadline has answered; that must not surface as unhandled.
    search.catch(() => {})
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`no answer within ${LOCATION_POOL_DEADLINE_MS / 1000} s`)), LOCATION_POOL_DEADLINE_MS)
    })
    const result = await Promise.race([search, deadline])
    cacheLife('minutes')
    return { ok: true, hits: result.hits.map(withoutFieldMetadata) }
  } catch (err) {
    console.error('[search] containers at', location, 'failed:', err)
    cacheLife(OUTAGE_CACHE_LIFE)
    return { ok: false }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * The longest cachedLocationPool waits for its search. The client's own limit
 * (8 s, one retry) did not stop a response that stalled mid-download ("Body
 * Timeout Error"), and during a build Next fails the page when any cache fill
 * passes 54 s, nested ones included: a lowest-rent lookup, which may search
 * twice in a row, did (/where-to-buy-shipping-containers/baltimore-md-2,
 * 2026-11-18). 20 s keeps two in a row under it.
 */
const LOCATION_POOL_DEADLINE_MS = 20_000

/**
 * The containers a depot page leads with, one per requested spec.
 *
 * By default four: 20ft standard used WWT, 40ft standard used WWT, 40ft high
 * cube used WWT, and 20ft standard new IICL — all for sale rather than rent.
 * Pass spec keys to load only those, in that order. Fewer come back when a
 * depot does not stock one; the caller gets what exists rather than a padded
 * list or an error.
 *
 * ## Why the matching happens here and not in Elasticsearch
 *
 * `custom_fields` is an array of `{ name, value }` objects mapped as a plain
 * object, **not** as `nested`. Elasticsearch therefore flattens it: a document
 * holds a bag of names and a bag of values with no link between them. So
 * `cfFilter`'s `must: [name = height, value = "9’ 6” High Cube (HC)"]` asks
 * "does this document have *a* field called height, and *a* field whose value
 * is high cube" — two independent questions, which any container answers yes
 * to as soon as it has both a height field and that string anywhere.
 *
 * Measured against the live index: aggregating `custom_fields.value.keyword`
 * under a `name = payment_type` filter returns the same value list as under
 * `name = grade` — heights, grades, conditions and all. The pairing simply is
 * not available to a query.
 *
 * Two of the six conditions could not be expressed as terms anyway: height and
 * grade are substring tests (`"Standard"` inside `8' 6" Standard`, `"WWT"`
 * inside `Wind and Water tight (WWT)`), and `.keyword` is exact.
 *
 * So Elasticsearch narrows — published containers at this depot, a few hundred
 * documents — and the pairing is decided here with `getCustomFieldValue`,
 * which reads the real `{ name, value }` pair. Correct whatever the mapping
 * does, and cheap at this size.
 */
export type DepotFeaturedKey =
  | 'used_20s_wwt'
  | 'used_40s_wwt'
  | 'used_40h_wwt'
  | 'new_20s_iicl'
  | 'new_40h_iicl'
  // The location pages' row (used 20 ft As-Is / WWT / Cargo Worthy, used 40 ft As-Is).
  | 'used_20s_asis'
  | 'used_20s_cw'
  | 'used_40s_asis'
  // Indianapolis's fourth card.
  | 'used_20s_iicl'
  // The /all-city/ pages' rows (lib/data/allCityPages.ts): WordPress's four per depot.
  | 'new_40s_iicl'
  | 'used_40s_cw'
  | 'used_40s_iicl'
  | 'used_40h_iicl'
  | 'used_40h_asis'

export type DepotFeaturedSpec = {
  /** Stable key for the slot, so a caller can ask for it and tell which one is missing. */
  key: DepotFeaturedKey
  label: string
  size: '20' | '40'
  /** Matched as a substring of `height`, which reads `8' 6" Standard`. */
  height: 'Standard' | 'High Cube'
  condition: 'Used' | 'New'
  /** Matched as a substring of `grade`, which reads `Wind and Water tight (WWT)`, `Cargo Worthy (CW)` or `AS IS`. */
  grade: 'WWT' | 'IICL' | 'CW' | 'AS IS'
}

export const DEPOT_FEATURED_SPECS: readonly DepotFeaturedSpec[] = [
  { key: 'used_20s_wwt', label: '20ft Standard — Used WWT',  size: '20', height: 'Standard',  condition: 'Used', grade: 'WWT' },
  { key: 'used_40s_wwt', label: '40ft Standard — Used WWT',  size: '40', height: 'Standard',  condition: 'Used', grade: 'WWT' },
  { key: 'used_40h_wwt', label: '40ft High Cube — Used WWT', size: '40', height: 'High Cube', condition: 'Used', grade: 'WWT' },
  { key: 'new_20s_iicl', label: '20ft Standard — New IICL',  size: '20', height: 'Standard',  condition: 'New',  grade: 'IICL' },
  { key: 'new_40h_iicl', label: '40ft High Cube — New IICL', size: '40', height: 'High Cube', condition: 'New',  grade: 'IICL' },
  { key: 'used_20s_asis', label: '20ft Standard — Used As-Is', size: '20', height: 'Standard', condition: 'Used', grade: 'AS IS' },
  { key: 'used_20s_cw',   label: '20ft Standard — Used Cargo Worthy', size: '20', height: 'Standard', condition: 'Used', grade: 'CW' },
  { key: 'used_40s_asis', label: '40ft Standard — Used As-Is', size: '40', height: 'Standard', condition: 'Used', grade: 'AS IS' },
  { key: 'used_20s_iicl', label: '20ft Standard — Used IICL', size: '20', height: 'Standard', condition: 'Used', grade: 'IICL' },
  { key: 'new_40s_iicl', label: '40ft Standard — New IICL', size: '40', height: 'Standard', condition: 'New', grade: 'IICL' },
  { key: 'used_40s_cw', label: '40ft Standard — Used Cargo Worthy', size: '40', height: 'Standard', condition: 'Used', grade: 'CW' },
  { key: 'used_40s_iicl', label: '40ft Standard — Used IICL', size: '40', height: 'Standard', condition: 'Used', grade: 'IICL' },
  { key: 'used_40h_iicl', label: '40ft High Cube — Used IICL', size: '40', height: 'High Cube', condition: 'Used', grade: 'IICL' },
  { key: 'used_40h_asis', label: '40ft High Cube — Used As-Is', size: '40', height: 'High Cube', condition: 'Used', grade: 'AS IS' },
]

/** What a caller gets when it does not choose. Its own list, so adding a spec above does not change every page. */
export const DEFAULT_DEPOT_FEATURED_KEYS: readonly DepotFeaturedKey[] = [
  'used_20s_wwt',
  'used_40s_wwt',
  'used_40h_wwt',
  'new_20s_iicl',
]

export function isDepotFeaturedKey(value: string): value is DepotFeaturedKey {
  return DEPOT_FEATURED_SPECS.some((spec) => spec.key === value)
}

/** Case-insensitive "contains", for the fields whose values carry punctuation. */
function has(value: string, needle: string): boolean {
  return value.toLowerCase().includes(needle.toLowerCase())
}

/** Which listings a featured row shows: to buy outright, or to rent by the month. */
export type FeaturedPaymentType = 'buy' | 'rental'

export function isFeaturedPaymentType(value: string): value is FeaturedPaymentType {
  return value === 'buy' || value === 'rental'
}

function matchesSpec(product: FormattedContainerHit, spec: DepotFeaturedSpec, paymentType: FeaturedPaymentType): boolean {
  const field = (name: string) => getCustomFieldValue(product, name)

  return (
    field('payment_type').toLowerCase() === paymentType &&
    // `length_width` reads `20'` / `40'`, so a substring test rather than
    // equality — and "20" cannot be confused with "40" or "10".
    has(field('length_width'), spec.size) &&
    has(field('height'), spec.height) &&
    field('condition').toLowerCase() === spec.condition.toLowerCase() &&
    has(field('grade'), spec.grade)
  )
}

export type DepotFeaturedContainer = {
  spec: DepotFeaturedSpec
  product: FormattedContainerHit
}

export async function getDepotFeaturedContainers(
  depot: string,
  specKeys: readonly DepotFeaturedKey[] = DEFAULT_DEPOT_FEATURED_KEYS,
  paymentType: FeaturedPaymentType = 'buy',
): Promise<DepotFeaturedContainer[]> {
  const trimmed = depot.trim()
  if (!trimmed) return []

  // Published containers at this depot. Already cached and capped.
  const pool = await getShippingContainersByLocation(trimmed)

  // The depot itself is paired here too: the location filter above has the
  // same flattening problem, so it narrows rather than decides.
  const atDepot = pool.filter(
    (product) => getCustomFieldValue(product, 'location').trim().toLowerCase() === trimmed.toLowerCase(),
  )

  return specKeys.flatMap((key) => {
    const spec = DEPOT_FEATURED_SPECS.find((candidate) => candidate.key === key)
    if (!spec) return []
    const matches = atDepot.filter((candidate) => matchesSpec(candidate, spec, paymentType))
    // A depot lists each rental once per term (3, 6 and 12 months) and the row
    // quotes "Starting at …/month", so the cheapest term is the one shown, as
    // on WordPress ($95 for a 20 ft is the 12-month rate). A buy listing is one
    // per spec, so its first match is the only one.
    const product =
      paymentType === 'rental'
        ? matches.reduce<FormattedContainerHit | undefined>(
            (cheapest, candidate) =>
              candidate.sale_price > 0 && (!cheapest || candidate.sale_price < cheapest.sale_price) ? candidate : cheapest,
            undefined,
          )
        : matches[0]
    return product ? [{ spec, product }] : []
  })
}

/**
 * The national listings' featured containers, for prebuilt pages.
 *
 * Its own cache life because the lookup underneath is cached for minutes, and a
 * page inherits the shortest life inside it: without this the homepage would
 * regenerate every minute rather than every hour. A price change still reaches
 * it at once through the products tag.
 */
export async function getNationalFeaturedContainers(
  specKeys: readonly DepotFeaturedKey[],
  paymentType: FeaturedPaymentType = 'buy',
): Promise<DepotFeaturedContainer[]> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS, CACHE_TAGS.HOMEPAGE)

  return withSearchFallback('national featured containers', () => getDepotFeaturedContainers(DEFAULT_LOCATION, specKeys, paymentType), [])
}

/**
 * A cached lookup that a slow or failed Elasticsearch must not take down: on
 * failure, the empty answer, cached briefly (OUTAGE_CACHE_LIFE) so it is asked
 * again within minutes; never cached for hours as if the depot stocked nothing.
 *
 * Called inside a `'use cache'` function. Before this, one search timing out
 * (8 s, one retry) threw out of the page that called it, and during a build
 * that stopped the whole build at whichever depot page was rendering
 * (/where-to-buy-shipping-containers/dallas-tx, 2026-11-17).
 */
async function withSearchFallback<T>(label: string, lookup: () => Promise<T>, fallback: T): Promise<T> {
  try {
    const result = await lookup()
    cacheLife('hours')
    return result
  } catch (err) {
    console.error(`[search] ${label} failed:`, err)
    cacheLife(OUTAGE_CACHE_LIFE)
    return fallback
  }
}

/**
 * The lowest monthly rent among a depot's published rental listings, or null
 * when it has none. A $0 listing is a price nobody entered, so it is skipped.
 */
function lowestRentAt(pool: FormattedContainerHit[], depot: string): number | null {
  const rents = pool
    .filter(
      (product) =>
        getCustomFieldValue(product, 'payment_type').toLowerCase() === 'rental' &&
        getCustomFieldValue(product, 'location').trim().toLowerCase() === depot.trim().toLowerCase(),
    )
    .map((product) => Number(product.sale_price))
    .filter((price) => price > 0)
  return rents.length ? Math.min(...rents) : null
}

/**
 * "Starting as low as …a month" on a depot's page: its cheapest rental, or the
 * national pool's when the depot rents none, so the figure is always one a
 * visitor can actually get. Null only when neither has a rental. Cached for
 * hours; a price change reaches it through the products tag.
 */
export async function getDepotLowestRent(depot: string): Promise<number | null> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  // Null on a failed search: the page drops the price clause, as for a depot with no rentals.
  return withSearchFallback(
    `lowest rent for ${depot}`,
    async () => {
      const own = lowestRentAt(await getShippingContainersByLocation(depot), depot)
      if (own !== null) return own
      return lowestRentAt(await getShippingContainersByLocation(DEFAULT_LOCATION), DEFAULT_LOCATION)
    },
    null,
  )
}

/**
 * The lowest price among a depot's published used containers for sale, or null
 * when it sells none. A $0 listing is a price nobody entered, so it is skipped.
 */
function lowestUsedBuyAt(pool: FormattedContainerHit[], depot: string): number | null {
  const prices = pool
    .filter(
      (product) =>
        getCustomFieldValue(product, 'payment_type').toLowerCase() === 'buy' &&
        getCustomFieldValue(product, 'condition').trim().toLowerCase() === 'used' &&
        getCustomFieldValue(product, 'location').trim().toLowerCase() === depot.trim().toLowerCase(),
    )
    .map((product) => Number(product.sale_price))
    .filter((price) => price > 0)
  return prices.length ? Math.min(...prices) : null
}

/**
 * "Used containers, starting price in <city>" on an /all-city/ page: its
 * depot's cheapest used container for sale, or the national pool's when the
 * depot sells none, so the figure is one a visitor can actually get. Null only
 * when neither has one (or the search is down): the page then leaves the
 * figure out. Cached for hours; a price change reaches it through the products tag.
 */
export async function getDepotLowestUsedBuy(depot: string): Promise<number | null> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  return withSearchFallback(
    `lowest used buy price for ${depot}`,
    async () => {
      const own = lowestUsedBuyAt(await getShippingContainersByLocation(depot), depot)
      if (own !== null) return own
      return lowestUsedBuyAt(await getShippingContainersByLocation(DEFAULT_LOCATION), DEFAULT_LOCATION)
    },
    null,
  )
}

/** The lowest price of one way to pay among a depot's own listings, or null when it has none. */
function lowestAt(pool: FormattedContainerHit[], depot: string, paymentType: 'buy' | 'rental' | 'rto'): number | null {
  const prices = pool
    .filter(
      (product) =>
        getCustomFieldValue(product, 'payment_type').toLowerCase() === paymentType &&
        getCustomFieldValue(product, 'location').trim().toLowerCase() === depot.trim().toLowerCase(),
    )
    .map((product) => Number(product.sale_price))
    .filter((price) => price > 0)
  return prices.length ? Math.min(...prices) : null
}

export type DepotStartingPrices = { buy: number | null; rent: number | null; rto: number | null }

/**
 * The lowest Buy, Rent and Rent-To-Own prices at a named depot, each from the
 * national pool when the depot has none of that kind: the Buy / Rent /
 * Rent-To-Own section on an /all-city/ page, rendered on the server for the
 * page's own depot. (The homepage's copy of the section reads the visitor's
 * saved depot in the browser, by the same rule: useDepotStartingPrices.) Null
 * per kind only when neither has one, or the search is down. Cached for hours;
 * a price change reaches it through the products tag.
 */
export async function getDepotStartingPrices(depot: string): Promise<DepotStartingPrices> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  return withSearchFallback(
    `starting prices for ${depot}`,
    async () => {
      const own = await getShippingContainersByLocation(depot)
      const ownPrices = { buy: lowestAt(own, depot, 'buy'), rent: lowestAt(own, depot, 'rental'), rto: lowestAt(own, depot, 'rto') }
      if (ownPrices.buy !== null && ownPrices.rent !== null && ownPrices.rto !== null) return ownPrices
      const national = await getShippingContainersByLocation(DEFAULT_LOCATION)
      return {
        buy: ownPrices.buy ?? lowestAt(national, DEFAULT_LOCATION, 'buy'),
        rent: ownPrices.rent ?? lowestAt(national, DEFAULT_LOCATION, 'rental'),
        rto: ownPrices.rto ?? lowestAt(national, DEFAULT_LOCATION, 'rto'),
      }
    },
    { buy: null, rent: null, rto: null },
  )
}

/**
 * One named depot's featured containers, for a page that is about that depot
 * (the /where-to-buy-shipping-containers/[location] pages), so its row is in
 * the server HTML rather than fetched after load. Cached like the national
 * lookup, for the same reason; a price change reaches it through the products tag.
 */
export async function getCachedDepotFeaturedContainers(
  depot: string,
  specKeys: readonly DepotFeaturedKey[],
  paymentType: FeaturedPaymentType = 'buy',
): Promise<DepotFeaturedContainer[]> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  // Empty on a failed search: the row is left out, as for a depot that stocks none of the specs.
  return withSearchFallback(`featured containers for ${depot}`, () => getDepotFeaturedContainers(depot, specKeys, paymentType), [])
}

// Single product lookup for the PDP (/product/[slug]). Accessories are
// standalone — returned with no siblings. Shipping containers are one of a
// family of documents (same physical container, different size/condition/
// grade/payment-type) tied together only by sharing a location — so we
// fetch every container at that location as `related_products`, mirroring
// the old WP endpoint's { product, related_products } response shape.
//
// **Published only.** An unpublished handle returns null, which the PDP turns
// into a 404 — a `private` or `draft` product is not something the storefront
// has to show anyone, and until 2026-09-30 its URL rendered a complete,
// purchasable page. Every other caller wants the same answer: the agent API,
// the chat product cards, the MCP tools, the markdown renderer and the
// delivery quote should none of them be quoting something that is not for
// sale, so the rule lives here rather than at six call sites.
export async function getProductByHandle(handle: string): Promise<ProductDetailResponse | null> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  const result = await lookUpProduct(handle)
  // A failed search used to be cached for the hour as "no such product", which
  // the product page turns into a 404. A failure is retried within minutes.
  if (result === LOOKUP_FAILED) cacheLife(OUTAGE_CACHE_LIFE)
  else cacheLife('hours')
  return result === LOOKUP_FAILED ? null : result
}

/**
 * What an uncached lookup returns when Elasticsearch failed, as opposed to
 * answering "nothing matches". Only ever seen inside this module: the cached
 * wrappers turn it into their usual empty answer with a short cache life.
 */
const LOOKUP_FAILED = Symbol('lookup failed')

async function lookUpProduct(handle: string): Promise<ProductDetailResponse | null | typeof LOOKUP_FAILED> {
  try {
    const esResponse = await client.search({
      index: INDEX,
      size: 1,
      query: {
        bool: {
          filter: [
            { term: { 'handle.keyword': handle } },
            // The same filter as the sitemap, the feeds and the listings.
            PUBLISHED,
          ],
        },
      },
    })

    const hit = esResponse.hits.hits[0]
    if (!hit) return null

    const product = formatProduct({
      objectID: hit._id ?? '',
      ...(hit._source as Record<string, unknown>),
    }) as unknown as ProductHit

    if (!isContainerHit(product)) {
      return { product, related_products: [] }
    }

    const location = getCustomFieldValue(product, 'location')
    const related_products = (await getShippingContainersByLocation(location)) as unknown as ProductHit[]

    return { product, related_products }
  } catch (err) {
    console.error('[search] product lookup failed for', handle, err)
    return LOOKUP_FAILED
  }
}

// Order/cart records from the OSS backend only carry `product_id` (no
// title/image) — this looks products up by that field (present on our ES
// documents alongside objectID/handle, confirmed via a direct product_id
// match during earlier PLP exploration) so order history can enrich items
// for display without threading full product data through the backend.
export async function getProductsByIds(productIds: (string | number)[]): Promise<ProductHit[]> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  const result = await searchProductsByIds(productIds)
  if (result === LOOKUP_FAILED) cacheLife(OUTAGE_CACHE_LIFE)
  // Minutes: the cart takes its line prices from here (fetchLinePrices).
  else cacheLife('minutes')
  return result === LOOKUP_FAILED ? [] : result
}

async function searchProductsByIds(productIds: (string | number)[]): Promise<ProductHit[] | typeof LOOKUP_FAILED> {
  const ids = productIds.map((id) => Number(id)).filter((id) => Number.isFinite(id))
  if (ids.length === 0) return []

  try {
    const esResponse = await client.search({
      index: INDEX,
      size: ids.length,
      query: {
        bool: {
          filter: [
            { terms: { product_id: ids } },
            // Published only, and safe to be: order history already handles a
            // product it cannot resolve — the line reads "No longer available"
            // and Buy Again returns early rather than re-adding it. Which is
            // the honest outcome for something withdrawn from sale since.
            PUBLISHED,
          ],
        },
      },
    })

    return esResponse.hits.hits.map((hit) =>
      formatProduct({
        objectID: hit._id ?? '',
        ...(hit._source as Record<string, unknown>),
      }) as unknown as ProductHit
    )
  } catch (err) {
    console.error('[search] product lookup by id failed', err)
    return LOOKUP_FAILED
  }
}

/**
 * Products by variant SKU — for rebuilding a signed-in customer's saved cart.
 *
 * The backend's saved cart echoes back each line's `product_sku` and nothing
 * that identifies the product otherwise: no `product_id`, no handle. A line
 * restored without the real product carried its SKU where the numeric id
 * belongs, and the backend then refused every save and every order total for
 * the whole cart. Looking the SKU up here recovers the real product.
 *
 * Matches on the keyword sub-field when the index has one and on the phrase
 * otherwise, so an exact SKU like `PADR1212.754P` is found either way without
 * matching its neighbours. Returns only hits whose SKU really is one asked for.
 */
export async function getProductsBySkus(skus: string[]): Promise<ProductHit[]> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  const result = await searchProductsBySkus(skus)
  if (result === LOOKUP_FAILED) cacheLife(OUTAGE_CACHE_LIFE)
  else cacheLife('hours')
  return result === LOOKUP_FAILED ? [] : result
}

async function searchProductsBySkus(skus: string[]): Promise<ProductHit[] | typeof LOOKUP_FAILED> {
  const wanted = [...new Set(skus.map((sku) => sku.trim()).filter(Boolean))]
  if (wanted.length === 0) return []

  try {
    const esResponse = await client.search({
      index: INDEX,
      size: wanted.length * 3,
      query: {
        bool: {
          should: [
            { terms: { 'variants.sku.keyword': wanted } },
            ...wanted.map((sku) => ({ match_phrase: { 'variants.sku': sku } })),
          ],
          minimum_should_match: 1,
          // Published only. This is what rebuildRestoredItems resolves a saved
          // cart against, and its rule is already "a line whose product is no
          // longer in the catalogue is dropped: it cannot be ordered". A
          // withdrawn product is exactly that, so this makes the rule true
          // rather than leaving an unorderable line to reach checkout.
          filter: [PUBLISHED],
        },
      },
    })

    const exact = new Set(wanted.map((sku) => sku.toLowerCase()))
    return esResponse.hits.hits
      .map((hit) => formatProduct({ objectID: hit._id ?? '', ...(hit._source as Record<string, unknown>) }) as unknown as ProductHit)
      .filter((product) => (product.variants ?? []).some((variant) => exact.has(String(variant?.sku ?? '').toLowerCase())))
  } catch (err) {
    console.error('[search] product lookup by sku failed', err)
    return LOOKUP_FAILED
  }
}

export type ProductHandleEntry = { handle: string; updatedAt?: string }

// Every published product's handle + updated_at, for app/sitemap.ts. Uses
// search_after (sorted on the efficient _doc order) rather than a single
// large `size`, since the real catalog (~10,264 published products,
// confirmed live 2026-07-15) exceeds Elasticsearch's default 10,000-result
// search window — this scans in pages regardless of how large the catalog
// grows.
export async function getAllProductHandles(): Promise<ProductHandleEntry[]> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  // Empty on a failed search: the product route prebuilds its placeholder only
  // (every product still renders on request), and the sitemap's product list is
  // asked again within minutes, rather than the build or the sitemap failing.
  return withSearchFallback('product handle list', listAllProductHandles, [])
}

async function listAllProductHandles(): Promise<ProductHandleEntry[]> {
  const PAGE_SIZE = 1000
  const entries: ProductHandleEntry[] = []
  let searchAfter: (string | number)[] | undefined

  for (;;) {
    const esResponse = await client.search({
      index: INDEX,
      size: PAGE_SIZE,
      query: PUBLISHED,
      _source: ['handle', 'updated_at'],
      sort: [{ _doc: { order: 'asc' } }],
      ...(searchAfter ? { search_after: searchAfter } : {}),
    })

    const hits = esResponse.hits.hits
    if (hits.length === 0) break

    for (const hit of hits) {
      const src = hit._source as { handle?: string; updated_at?: string } | undefined
      if (src?.handle) entries.push({ handle: src.handle, updatedAt: src.updated_at })
    }

    if (hits.length < PAGE_SIZE) break
    searchAfter = hits[hits.length - 1].sort as (string | number)[]
  }

  return entries
}

/**
 * Every published product with the fields a product feed needs — same
 * search_after pagination as getAllProductHandles, but full-enough _source to
 * build a Google Merchant item, and run through formatProduct so `sale_price`
 * (rental/RTO monthly rate included) is populated. Heavy (~10k docs); cached.
 */
export async function getAllProductsForFeed(): Promise<FormattedContainerHit[]> {
  'use cache'
  cacheLife('hours')
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS)

  const PAGE_SIZE = 1000
  const out: FormattedContainerHit[] = []
  let searchAfter: (string | number)[] | undefined

  for (;;) {
    const esResponse = await client.search({
      index: INDEX,
      size: PAGE_SIZE,
      query: PUBLISHED,
      _source: ['objectID', 'title', 'handle', 'variants', 'images', 'product_category', 'custom_fields'],
      sort: [{ _doc: { order: 'asc' } }],
      ...(searchAfter ? { search_after: searchAfter } : {}),
    })

    const hits = esResponse.hits.hits
    if (hits.length === 0) break

    for (const hit of hits) {
      if (hit._source) out.push(formatProduct(hit._source as ShippingContainerHit))
    }

    if (hits.length < PAGE_SIZE) break
    searchAfter = hits[hits.length - 1].sort as (string | number)[]
  }

  return out
}

// Each unique combination of inputs gets its own cache entry.
// Busted by revalidateTag(CACHE_TAGS.SEARCH) or revalidateTag(CACHE_TAGS.ALL).
export async function cachedEsSearch(input: SearchInput) {
  'use cache'
  cacheLife('minutes')
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PRODUCTS, CACHE_TAGS.SEARCH)

  const {
    query, hitsPerPage, page, facets, facetFilters, numericFilters = [],
    productType, locationFilter, sortParam, accessoryCategory,
    sizeFilter, conditionFilter, gradeFilter, heightFilter, containerTypeFilter, termFilter,
  } = input

  const filters = [...buildFilters(facetFilters), ...buildNumericFilters(numericFilters)]

  if (productType === 'buy' || productType === 'rental' || productType === 'rto') {
    filters.push(cfFilter('payment_type', [productType]))
    // Containers only. Accessories carry payment_type and location custom fields
    // too, so without this a depot listing was mostly ramps and shelving: Buy at
    // Atlanta returned 241 results, 225 of them accessories (2026-09-14).
    filters.push({ terms: { 'product_category.category_name.keyword': SHIPPING_CONTAINER_CATEGORIES } })
  } else if (productType === 'accessories') {
    if (accessoryCategory) {
      filters.push({ term: { 'product_category.category_name.keyword': accessoryCategory } })
    } else {
      filters.push({ terms: { 'product_category.category_name.keyword': ACCESSORY_CATEGORY_NAMES } })
    }
  }

  if (productType !== 'accessories') {
    filters.push(cfFilter('location', [locationFilter]))
    if (sizeFilter.length > 0)          filters.push(cfFilter('length_width',       sizeFilter))
    if (conditionFilter.length > 0)     filters.push(cfFilter('condition',          conditionFilter))
    if (gradeFilter.length > 0)         filters.push(cfFilter('grade',              gradeFilter))
    if (heightFilter.length > 0)        filters.push(cfFilter('height',             heightFilter))
    if (containerTypeFilter.length > 0) filters.push(cfFilter('type_selectiontype', containerTypeFilter))
    // Only rental/rto listings carry a payment_term — applying it to `buy`
    // would filter against a field those documents don't have and zero out
    // results, so it's scoped to the two product types that use it.
    if ((productType === 'rental' || productType === 'rto') && termFilter.length > 0) {
      // ES indexes this custom_fields value as a stringified list literal,
      // e.g. "['12']", not a plain "12" — see calculateProductPrice() in
      // lib/pricing.ts for the same quirk on the read side.
      filters.push(cfFilter('payment_term', termFilter.map((t) => `['${t}']`)))
    }
  }

  // Published only — see cachedCustomFieldsSearch for the counts. This is the
  // widest of the product queries: the listing page, instant search, the agent
  // API, the MCP tools and the Markdown renderer all come through here, and
  // none of them should be offering something that is not for sale. Pushed
  // after the caller's own filters so it cannot be displaced by one of them.
  filters.push(PUBLISHED)

  const aggs        = buildAggs(facets)
  const sortClauses = buildSort(sortParam)

  // The container listing's Default order is a rule over each product's own
  // fields (config/plpOrder.ts), which the index cannot sort on (lib/plpOrder.ts).
  // So the depot's whole list is fetched, sorted here, and the page cut from
  // it. Only with no text query: a search keeps its relevance order.
  const ruleOrder =
    sortClauses.length === 0 &&
    !query.trim() &&
    (productType === 'buy' || productType === 'rental' || productType === 'rto')
      ? productType
      : null

  // The accessories' Default order: best sellers first. Only with no text query
  // and no chosen sort, so a search keeps its relevance order. custom_fields is
  // not nested, so this cannot tie the value to the field's name; only sales_tags
  // holds this value (checked 2026-11-03: 2,325 documents, none anywhere else).
  const bestSellersFirst =
    sortClauses.length === 0 && !query.trim() && productType === 'accessories'
      ? { should: [{ constant_score: { filter: { term: { 'custom_fields.value.keyword': { value: 'bestseller', case_insensitive: true } } } } }] }
      : {}

  const esResponse = await client.search({
    index: INDEX,
    from:  ruleOrder ? 0 : page * hitsPerPage,
    size:  ruleOrder ? PLP_ORDER_MAX_PRODUCTS : hitsPerPage,
    query: {
      bool: {
        must: query.trim()
          ? [{ multi_match: { query, fields: ['title^3', 'tags', 'variants.sku', 'custom_fields.value', 'product_category.category_name'], fuzziness: 'AUTO' } }]
          : [{ match_all: {} }],
        filter: filters,
        ...bestSellersFirst,
      },
    },
    ...(Object.keys(aggs).length > 0 && { aggs }),
    ...(sortClauses.length > 0       && { sort: sortClauses }),
  })

  const total =
    typeof esResponse.hits.total === 'number'
      ? esResponse.hits.total
      : (esResponse.hits.total?.value ?? 0)

  const sources = esResponse.hits.hits.map(
    (hit): Record<string, unknown> & { _id?: string } => ({ ...(hit._source as Record<string, unknown>), _id: hit._id }),
  )
  const rawHits = ruleOrder
    ? sortByPlpOrder(sources, ruleOrder, await getPlpOrder()).slice(page * hitsPerPage, (page + 1) * hitsPerPage)
    : sources

  const hits = rawHits.map(({ _id, ...source }) =>
    formatProduct({
      objectID: _id ?? '',
      ...source,
    }),
  )

  const facetsResult = aggsToFacets(
    (esResponse.aggregations ?? {}) as Record<string, { buckets?: { key: string; doc_count: number }[] }>,
  )

  return {
    hits,
    total,
    nbPages:          Math.ceil(total / hitsPerPage),
    processingTimeMS: esResponse.took,
    facetsResult,
  }
}
