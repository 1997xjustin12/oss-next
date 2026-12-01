'use client'

import { useCallback, useMemo, useRef, useEffect, useState } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import {
  InstantSearch,
  Hits,
  Configure,
  Pagination,
  useInstantSearch,
  useInstantSearchContext,
  useSearchBox,
  InstantSearchSSRProvider,
} from 'react-instantsearch'
import Image from 'next/image'
import { HoverPrefetchLink as Link } from '@/components/shared/HoverPrefetchLink'
import { AlertTriangle, ArrowUpRight, ChevronDown, Phone, Search, SlidersHorizontal, Star, X } from 'lucide-react'
import { ZipLookup } from './ZipLookup'
import { AccessoryCard } from './AccessoryCard'
import { useStoredZip } from '@/hooks/useStoredZip'
import { TileLink } from './TileLink'
import { isBestSeller } from '@/lib/accessoryCatalog'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { formatMoney } from '@/lib/formatters'
import { CONTACT_NUMBER } from '@/lib/helpers'
import { displayRating, normaliseRating } from '@/lib/ratings'
import { GOOGLE_REVIEWS_URL } from '@/config/reviews'
import { getContainerImages } from '@/lib/containerImages'
import { usePdpMedia } from '@/context/PdpMediaContext'
import { isContainerHit } from '@/lib/pricing'
import type { CustomField, HitData } from './hitData'
import type { Accessory, BadgeTone } from '@/types/product'

const INDEX         = process.env.NEXT_PUBLIC_SEARCH_INDEX ?? 'onsite_products_index'
const HITS_PER_PAGE = 12
// The WordPress promotions page, as the header and footer link it. The old
// '/on-site-specials' is a dead URL here (404) and redirects to the homepage on
// onsitestorage.com.
const SPECIALS_HREF = '/special-promotions'

// ─── Filter options ───────────────────────────────────────────────────────────

type ProductType = 'buy' | 'rental' | 'rto' | 'accessories'
type FilterParam = 'size' | 'condition' | 'grade' | 'height' | 'type' | 'term'

const FILTER_TABS: Array<{ label: string; value: ProductType }> = [
  { label: 'Buy',         value: 'buy' },
  { label: 'Rent',        value: 'rental' },
  { label: 'Rent-To-Own', value: 'rto' },
  { label: 'Accessories', value: 'accessories' },
]

const SIZE_OPTIONS           = ["10'", "20'", "40'", "45'", "53'", 'Other']                                        as const
const CONDITION_OPTIONS      = ['New', 'Used']                                                                      as const
const GRADE_OPTIONS          = ['Wind and Water tight (WWT)', 'IICL', 'Cargo Worthy (CW)', 'AS IS']                as const
const HEIGHT_OPTIONS         = ["8' 6\" Standard", "9' 6\" High Cube (HC)"]                                        as const
const CONTAINER_TYPE_OPTIONS = ['Dry Van Shipping Container With Double Doors at 1 End']                           as const

// Payment Terms options depend on product type — Rent offers shorter terms,
// Rent-To-Own amortizes over longer ones. Values are the raw month counts;
// display label ("N Months") is applied via MultiFilter's formatLabel.
const RENTAL_TERM_OPTIONS = ['3', '6', '12']       as const
const RTO_TERM_OPTIONS    = ['12', '24', '36', '48'] as const

const ACCESSORY_CATEGORY_OPTIONS: Array<{ label: string; value: string | null }> = [
  { label: 'All',      value: null },
  { label: 'Lighting', value: 'Lighting' },
  { label: 'Parts',    value: 'Parts' },
  { label: 'Ramp',     value: 'Ramp' },
  { label: 'Security', value: 'Security' },
  { label: 'Shelving', value: 'Shelving' },
  { label: 'Others',   value: 'Others' },
]

type SortOption = { value: string; label: string }

const CONTAINER_SORT_OPTIONS: SortOption[] = [
  { value: 'default',    label: 'Most Popular' },
  { value: 'price_asc',  label: 'Price: Low To High' },
  { value: 'price_desc', label: 'Price: High To Low' },
  { value: 'best_rated', label: 'Best Rated' },
]

const ACCESSORY_SORT_OPTIONS: SortOption[] = [
  { value: 'default',    label: 'Default' },
  { value: 'price_asc',  label: 'Price: Low To High' },
  { value: 'price_desc', label: 'Price: High To Low' },
  { value: 'name_asc',   label: 'Name: A → Z' },
  { value: 'name_desc',  label: 'Name: Z → A' },
]

// ─── Shared filter state type ─────────────────────────────────────────────────

type AllFilters = {
  productType:       ProductType
  location:          string
  sort:              string
  accessoryCategory: string | null
  sizes:             string[]
  conditions:        string[]
  grades:            string[]
  heights:           string[]
  containerTypes:    string[]
  terms:             string[]
}

// ─── Sidebar props ────────────────────────────────────────────────────────────

type SidebarProps = {
  selectedType:             ProductType
  onTypeSelect:             (t: ProductType) => void
  selected:                 Record<FilterParam, string[]>
  onToggle:                 (param: FilterParam, value: string) => void
  selectedAccessoryCategory: string | null
  onAccessoryCategory:      (cat: string | null) => void
}

// ─── Filter styling ───────────────────────────────────────────────────────────

const filterItemCls  = 'flex w-full items-center gap-2.5 rounded-md px-1 py-1.5 text-sm text-theme-dark-2 dark:text-gray-300 transition-colors hover:bg-theme-subtle dark:hover:bg-neutral-800'
// The checkbox is a picture of the state: the button carries it (aria-pressed),
// so the input is hidden from assistive tech and skipped by the keyboard.
const filterCheckCls = 'h-4 w-4 accent-red-600 pointer-events-none'
const filterLabelCls = 'mb-1 text-[10px] font-extrabold uppercase tracking-wider text-theme-muted dark:text-gray-500'

// ─── Filter components ────────────────────────────────────────────────────────

function ProductTypeFilter({ selectedType, onTypeSelect }: Pick<SidebarProps, 'selectedType' | 'onTypeSelect'>) {
  return (
    <div className="mt-3">
      <div className={filterLabelCls}>Products</div>
      {FILTER_TABS.map((tab) => (
        <button key={tab.value} type="button" onClick={() => onTypeSelect(tab.value)} aria-pressed={selectedType === tab.value} className={filterItemCls}>
          <input type="checkbox" checked={selectedType === tab.value} readOnly aria-hidden tabIndex={-1} className={filterCheckCls} />
          {tab.label}
        </button>
      ))}
      <Link href={SPECIALS_HREF} className={filterItemCls}>
        <ArrowUpRight className="h-4 w-4 text-theme-muted shrink-0" />
        On-site Specials
      </Link>
    </div>
  )
}

type MultiFilterProps = {
  label:        string
  options:      readonly string[]
  selected:     string[]
  onToggle:     (value: string) => void
  formatLabel?: (opt: string) => string
}

function MultiFilter({ label, options, selected, onToggle, formatLabel = (opt) => opt }: MultiFilterProps) {
  return (
    <div className="mt-3">
      <div className={filterLabelCls}>{label}</div>
      {options.map((opt) => (
        <button key={opt} type="button" onClick={() => onToggle(opt)} aria-pressed={selected.includes(opt)} className={filterItemCls}>
          <input type="checkbox" checked={selected.includes(opt)} readOnly aria-hidden tabIndex={-1} className={filterCheckCls} />
          {formatLabel(opt)}
        </button>
      ))}
    </div>
  )
}

function AccessoryCategoryFilter({ selected, onSelect }: { selected: string | null; onSelect: (v: string | null) => void }) {
  return (
    <div className="mt-3">
      <div className={filterLabelCls}>Category</div>
      {ACCESSORY_CATEGORY_OPTIONS.map((opt) => {
        const isActive = opt.value === null ? selected === null : selected === opt.value
        return (
          <button key={opt.label} type="button" onClick={() => onSelect(opt.value)} aria-pressed={isActive} className={filterItemCls}>
            <input type="checkbox" checked={isActive} readOnly aria-hidden tabIndex={-1} className={filterCheckCls} />
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

// ─── SearchRefresher ──────────────────────────────────────────────────────────

/**
 * Hands the parent a way to re-run the search — one that is safe to call.
 *
 * The parent keeps the function in a ref and calls it when a URL filter
 * changes. But Next.js keeps a visited listing alive while it is hidden, and
 * instantsearch.js disposes its instance a tick after the subtree hides
 * (`setTimeout(cleanup)` in useInstantSearchApi). Come back to the listing with
 * *different* filters and the parent's filter effect fires against the ref it
 * still holds — the refresh of that disposed instance — which throws "The
 * `start` method needs to be called before `refresh`" straight into the error
 * boundary. Reproduced every time: open the listing, open a product, set a
 * ZIP there, click back into the listing through any link that now carries it.
 *
 * Skipping the call is not just safe but correct. A reconnect remounts a fresh
 * <InstantSearch> (see `instanceKey` below), and its first search reads the
 * filters the parent has already written to `filtersRef` — so the new location
 * is searched either way, by the instance that is actually alive.
 */
function SearchRefresher({ onReady }: { onReady: (fn: () => void) => void }) {
  const search = useInstantSearchContext()
  useEffect(() => {
    onReady(() => {
      if (search.started) search.refresh()
    })
  }, [onReady, search])
  return null
}

// Accessories-only free-text search — containers are browsed by location/ZIP
// instead (see ZipLookup, hidden for this view), but the flat accessories
// catalog has no location dimension, so a search box fits here specifically.
// The ES backend already supports free-text query (services/search.service.ts's
// multi_match on title/tags/sku/custom_fields/category) — this just needed a
// UI. useSearchBox()'s refine() flows straight into makeSearchClient()'s
// request, which already forwards params.query untouched.
function CatalogSearchBox({ placeholder, onQueryChange }: { placeholder: string; onQueryChange: (q: string) => void }) {
  const { query, refine } = useSearchBox()
  const [value, setValue] = useState(query)
  // Adjusted during render (React's documented pattern for "reset state when
  // a prop changes"), not in an effect — keeps the input in sync if
  // InstantSearch resets the query out from under this component (e.g. a
  // filters reset) without an extra render-after-commit round trip.
  const [lastQuery, setLastQuery] = useState(query)
  if (query !== lastQuery) {
    setLastQuery(query)
    setValue(query)
  }
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  function handleChange(next: string) {
    setValue(next)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      refine(next)
      // Mirror the query into the URL on the same debounce. Without this the
      // search is invisible to anything that isn't the browser session that
      // typed it: not shareable, not bookmarkable, and — the reason this
      // exists — not addressable by the WebSite SearchAction that tells search
      // engines and assistants how to search this site. See T3.9 in
      // docs/audits/AGENTIC_READINESS.md.
      onQueryChange(next)
    }, 300)
  }

  return (
    <div className="relative mb-4">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-theme-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search the catalog"
        className="w-full rounded-lg border border-theme-border dark:border-neutral-700 bg-white dark:bg-neutral-900 py-3 pl-10 pr-4 text-sm text-theme-dark dark:text-white placeholder:text-theme-muted outline-none focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/20 transition-colors"
      />
    </div>
  )
}

// ─── Search client ────────────────────────────────────────────────────────────

type ISearchRequest = { indexName: string; params?: Record<string, unknown> }

/**
 * A valid, empty result per request.
 *
 * InstantSearch pairs replies to queries by position and reads `.hits` off each
 * one without checking. Handing it anything shorter than the request list — or
 * nothing at all — throws a TypeError that escapes into the route's error
 * boundary and replaces the whole listing page with "Something Went Wrong".
 * The server guarantees this shape too; this is the client's own floor, so no
 * response can ever crash the page.
 */
function emptyResults(requests: ISearchRequest[]) {
  return {
    results: requests.map((request) => ({
      hits: [],
      nbHits: 0,
      page: (request.params?.page as number) ?? 0,
      nbPages: 0,
      hitsPerPage: (request.params?.hitsPerPage as number) ?? 20,
      processingTimeMS: 0,
      query: (request.params?.query as string) ?? '',
      params: '',
      index: request.indexName,
      facets: {},
      facets_stats: {},
    })),
  }
}

type SearchClientProp = React.ComponentProps<typeof InstantSearch>['searchClient']

function makeSearchClient(
  getFilters: () => AllFilters,
  onSearchError: (failed: boolean) => void,
): SearchClientProp {
  const client = {
    search(requests: unknown[]) {
      const f = getFilters()
      const enriched = (requests as Array<{ indexName: string; params?: Record<string, unknown> }>)
        .map((r) => ({
          ...r,
          params: {
            ...(r.params ?? {}),
            productType:    f.productType,
            locationFilter: f.location,
            sortParam:      f.sort,
            ...(f.accessoryCategory                 ? { accessoryCategoryFilter: f.accessoryCategory } : {}),
            ...(f.sizes.length                      ? { sizeFilter:              f.sizes }              : {}),
            ...(f.conditions.length                 ? { conditionFilter:         f.conditions }         : {}),
            ...(f.grades.length                     ? { gradeFilter:             f.grades }             : {}),
            ...(f.heights.length                    ? { heightFilter:            f.heights }            : {}),
            ...(f.containerTypes.length             ? { containerTypeFilter:     f.containerTypes }     : {}),
            ...(f.terms.length                      ? { termFilter:              f.terms }              : {}),
          },
        }))
      return runSearch(enriched, onSearchError)
    },
  }

  // One cast, at the one place it belongs. Our responses are Algolia-shaped but
  // are not built from their generated types; before this, the same gap was
  // being papered over by the implicit `any` that `res.json()` returns.
  return client as unknown as SearchClientProp
}

/**
 * POST the queries, once, and retry a single time before giving up.
 *
 * The retry is what makes a one-off blip invisible: a dropped connection, a
 * cold serverless function, a node rebalancing. A second consecutive failure is
 * a real outage, and the caller shows a notice rather than pretending the
 * catalogue is empty.
 *
 * This function never rejects and never returns a malformed body — an
 * exception here would land in the page's error boundary, which is the bug this
 * whole path exists to prevent.
 */
async function runSearch(
  requests: ISearchRequest[],
  onSearchError: (failed: boolean) => void,
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requests }),
      })

      // Checked explicitly. Without this a 500 body was parsed as if it were a
      // success, which is exactly how the page used to crash.
      if (!res.ok) throw new Error(`HTTP ${res.status}`)

      const data = (await res.json()) as { results?: unknown }
      // Trust the shape only if it can actually satisfy every query.
      if (!Array.isArray(data.results) || data.results.length < requests.length) {
        throw new Error('malformed search response')
      }

      onSearchError(false)
      return data
    } catch (err) {
      const lastAttempt = attempt === 1
      if (!lastAttempt) {
        // A short pause — long enough for a transient blip to clear, short
        // enough that the visitor reads it as the search being slow.
        await new Promise((resolve) => setTimeout(resolve, 400))
        continue
      }

      console.error('[plp] search failed after retry:', err)
      onSearchError(true)
      return emptyResults(requests)
    }
  }

  // Unreachable — the loop either returns or falls into the catch above.
  return emptyResults(requests)
}

// The document shapes live in ./hitData — see the note there about the cycle.

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getCF(fields: CustomField[] | undefined, name: string): string {
  return fields?.find((f) => f.name === name)?.value ?? ''
}

function hitToAccessory(hit: HitData): Accessory {
  const price    = hit.sale_price ?? 0
  const promoTag = isBestSeller(hit) ? 'Best Seller' : hit.tags?.find((t) => /best|popular|sale|deal/i.test(t))
  const tone: BadgeTone = promoTag && /best|popular/i.test(promoTag) ? 'red' : 'amber'
  const { value: rating, count: reviews } = normaliseRating(hit.ratings)
  return {
    id:           hit.objectID,
    title:        hit.title,
    price,
    thumbnailUrl: hit.images?.[0]?.src,
    permalink:    `/product/${hit.handle}`,
    sku:          hit.variants?.[0]?.sku ?? '',
    category:     hit.product_category?.[0]?.category_name ?? '',
    badge:        promoTag ? { label: promoTag, tone } : null,
    // Its own rating only. The Google fallback is for containers: an accessory
    // with no reviews shows none, as its product page does.
    rating,
    reviews,
  }
}

// ─── Hit card ─────────────────────────────────────────────────────────────────

const BADGE_CLASSES = {
  red:   'bg-theme-primary',
  amber: 'bg-amber-700',
  green: 'bg-green-700',
} as const

function StarRow({ rating }: { rating: number }) {
  const full = Math.round(rating)
  return (
    <div className="flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={13}
          className={n <= full ? 'fill-yellow-400 text-yellow-400' : 'fill-gray-200 text-gray-200'}
        />
      ))}
    </div>
  )
}

function ProductHit({ hit }: { hit: HitData }) {
  const { postcode } = useStoredZip()

  /**
   * The curated photograph for this spec, where one exists.
   *
   * Same override the product page applies, for the same reason — a tile and
   * the page it opens should not show two different containers. `_1` is the
   * first of the set by the numeric ordering in `getContainerImages`, which is
   * the shot chosen to lead.
   *
   * Guarded on `isContainerHit`: the spec resolvers fall back to 20ft / Used /
   * AS IS for a product carrying none of those fields, so an accessory that
   * reached this card would otherwise resolve to the `used_20s_asis` stem and
   * wear a shipping container's photograph.
   */
  const pdpMedia = usePdpMedia()
  const curated  = isContainerHit(hit) ? getContainerImages(hit, pdpMedia) : []
  const img      = curated.length ? { src: curated[0], alt: hit.title } : hit.images?.[0]
  const variant  = hit.variants?.[0]
  const price    = hit.sale_price ?? 0
  const location = getCF(hit.custom_fields, 'location')
  // A reference listing has no depot to deliver from.
  const deliveryZip = location && location !== DEFAULT_LOCATION ? postcode : ''
  const size     = getCF(hit.custom_fields, 'length_width')
  const height   = getCF(hit.custom_fields, 'height')
  const cond     = getCF(hit.custom_fields, 'condition')
  const grade    = getCF(hit.custom_fields, 'grade')
  const sku      = variant?.sku ?? ''
  const href     = `/product/${hit.handle}`
  const { value: rating, count: reviewCount, fromGoogle } = displayRating(hit.ratings)

  const badge = (() => {
    const tag = hit.tags?.find((t) => /best|popular/i.test(t)) ?? hit.tags?.[0] ?? ''
    if (!tag) return { label: 'In Stock', tone: 'green' as const }
    if (/best|popular/i.test(tag)) return { label: tag, tone: 'red' as const }
    if (/sale|deal/i.test(tag))    return { label: tag, tone: 'amber' as const }
    return { label: 'In Stock', tone: 'green' as const }
  })()

  return (
    <article
      className="relative grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-5 rounded-lg border border-theme-border bg-white p-4 sm:p-5 transition-all hover:border-theme-primary/40 hover:shadow-lg"
    >
      {/* Thumbnail */}
      <div className="relative sm:col-span-3 aspect-4/3 rounded-md bg-theme-subtle overflow-hidden">
        <span className={`pointer-events-none absolute top-0 left-0 z-10 rounded-br-md px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white ${BADGE_CLASSES[badge.tone]}`}>
          {badge.label}
        </span>
        {img?.src ? (
          // The first card's photo is the page's LCP image on a phone.
          <Image src={img.src} alt={img.alt || hit.title} fill preload={hit.__position === 1} className="object-cover" sizes="(max-width: 640px) 100vw, 25vw" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl">📦</div>
        )}
      </div>

      {/* Info */}
      <div className="sm:col-span-6 flex min-w-0 flex-col gap-2">
        {/* h2: the page h1 is the location header; tiles are the next level. */}
        <h2 className="text-lg font-extrabold leading-tight text-theme-dark">
          <TileLink href={href} rounded="lg">{hit.title}</TileLink>
        </h2>

        <div className="flex items-center gap-2 text-xs">
          <StarRow rating={rating} />
          <span className="text-theme-dark-2">{rating.toFixed(1)}</span>
          {reviewCount > 0 && fromGoogle && (
            // The Google rating stands in for the product's own: its count opens the
            // reviews on Google. Above the card's stretched link, like the phone link.
            <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="relative z-10 text-theme-muted underline-offset-2 hover:underline">
              ({reviewCount} reviews)
            </a>
          )}
          {reviewCount > 0 && !fromGoogle && (
            <span className="text-theme-muted">
              ({reviewCount} review{reviewCount === 1 ? '' : 's'})
            </span>
          )}
        </div>

        {location && location !== DEFAULT_LOCATION && (
          <div className="text-xs font-bold text-theme-primary">{location}</div>
        )}

        <div className="flex items-center gap-1.5 text-xs font-semibold text-theme-accent">
          <Phone size={12} />
          Found It Cheaper? Call{' '}
          <a href="tel:8889779085" className="relative z-10 hover:underline">
            (888) 977-9085
          </a>
        </div>

        <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          {cond && (
            <>
              <dt className="font-bold uppercase tracking-wide text-theme-muted text-[10px]">Condition</dt>
              <dd className="text-theme-dark-2">{cond}</dd>
            </>
          )}
          {grade && (
            <>
              <dt className="font-bold uppercase tracking-wide text-theme-muted text-[10px]">Grade</dt>
              <dd className="text-theme-dark-2">{grade}</dd>
            </>
          )}
          {size && (
            <>
              <dt className="font-bold uppercase tracking-wide text-theme-muted text-[10px]">Size</dt>
              <dd className="text-theme-dark-2">{size}{height ? ` — ${height}` : ''}</dd>
            </>
          )}
        </dl>

        {sku && <div className="text-[10px] text-theme-muted">SKU: {sku}</div>}
      </div>

      {/* Action */}
      <div className="sm:col-span-3 flex flex-row sm:flex-col items-center sm:items-end justify-between gap-3">
        <div className="text-left sm:text-right">
          <div className="text-3xl font-black leading-none text-theme-dark">
            {price > 0 ? formatMoney(price) : 'Call for Price'}
          </div>
          {/* No "+ delivery, no tax" line (removed 2026-09-16, decided with the
              user): it promised something about tax the site cannot stand
              behind — the cart says only that tax is calculated at checkout,
              and the backend has no tax rates loaded — and it read as
              "+ delivery" on Rent and Rent-To-Own tiles, whose monthly price
              already covers delivery and pickup. Delivery and tax are shown
              where they are actually worked out: the product page and checkout. */}
        </div>
        <div className="flex w-full max-w-45 flex-col gap-2">
          {/* The product page works out delivery and the total for this ZIP. */}
          <Link
            href={deliveryZip ? `${href}?zipcode=${encodeURIComponent(deliveryZip)}` : href}
            // Tall enough for the ZIP line from the start: the ZIP is only read
            // after hydration, and the card should not grow when it arrives.
            className="relative z-10 flex min-h-13 w-full flex-col items-center justify-center rounded-md bg-theme-primary px-3 py-1.5 text-center text-white transition-colors hover:bg-theme-primary-dark"
          >
            <span className="text-sm font-extrabold">See Total Price</span>
            {deliveryZip && <span className="text-xs font-normal">Delivery to {deliveryZip}</span>}
          </Link>
          <a
            href="tel:8889779085"
            className="relative z-10 flex w-full items-center justify-center gap-2 rounded-md bg-theme-dark px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-black"
          >
            <Phone size={13} />
            (888) 977-9085
          </a>
        </div>
      </div>
    </article>
  )
}

// ─── Sort bar (results count + sort dropdown) ─────────────────────────────────

function InstantSortBar({ currentSort, onSortChange, sortOptions }: {
  currentSort:  string
  onSortChange: (sort: string) => void
  sortOptions:  SortOption[]
}) {
  const { results } = useInstantSearch()
  const nb = results?.nbHits ?? 0
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-lg border border-theme-border dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3 mb-4">
      <p className="text-sm text-theme-muted dark:text-gray-400">
        <span className="font-bold text-theme-dark dark:text-gray-100">{nb.toLocaleString()}</span>{' '}
        {nb === 1 ? 'product' : 'products'} found
      </p>
      <label className="flex items-center gap-2 text-sm font-semibold text-theme-muted dark:text-gray-400">
        Sort:
        <select
          value={currentSort}
          onChange={(e) => onSortChange(e.target.value)}
          className="rounded-md border border-theme-border dark:border-neutral-700 bg-white dark:bg-neutral-800 dark:text-gray-200 px-2.5 py-1.5 text-sm text-theme-dark-2 outline-none focus:border-theme-primary"
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </label>
    </div>
  )
}

// ─── Filter content (shared between sidebar and mobile drawer) ────────────────

function FilterContent({ selectedType, onTypeSelect, selected, onToggle, selectedAccessoryCategory, onAccessoryCategory }: SidebarProps) {
  const termOptions =
    selectedType === 'rental' ? RENTAL_TERM_OPTIONS :
    selectedType === 'rto'    ? RTO_TERM_OPTIONS :
    null

  return (
    <div className="flex flex-col gap-1 px-4 py-3">
      <ProductTypeFilter selectedType={selectedType} onTypeSelect={onTypeSelect} />
      {termOptions && (
        <MultiFilter
          label="Payment Terms"
          options={termOptions}
          selected={selected.term}
          onToggle={(v) => onToggle('term', v)}
          formatLabel={(v) => `${v} Months`}
        />
      )}
      {selectedType === 'accessories' ? (
        <AccessoryCategoryFilter selected={selectedAccessoryCategory} onSelect={onAccessoryCategory} />
      ) : (
        <>
          <MultiFilter label="Size / Length"  options={SIZE_OPTIONS}           selected={selected.size}      onToggle={(v) => onToggle('size', v)} />
          <MultiFilter label="Condition"      options={CONDITION_OPTIONS}      selected={selected.condition} onToggle={(v) => onToggle('condition', v)} />
          <MultiFilter label="Grade"          options={GRADE_OPTIONS}          selected={selected.grade}     onToggle={(v) => onToggle('grade', v)} />
          <MultiFilter label="Height"         options={HEIGHT_OPTIONS}         selected={selected.height}    onToggle={(v) => onToggle('height', v)} />
          <MultiFilter label="Container Type" options={CONTAINER_TYPE_OPTIONS} selected={selected.type}      onToggle={(v) => onToggle('type', v)} />
        </>
      )}
    </div>
  )
}

// ─── Filter sidebar ───────────────────────────────────────────────────────────

function FilterSidebar(props: SidebarProps) {
  const [open, setOpen] = useState(true)
  return (
    <div className="rounded-lg border border-theme-border bg-white dark:bg-neutral-900 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between px-4 py-3 text-base font-extrabold transition-colors hover:bg-theme-subtle dark:hover:bg-neutral-800 text-theme-dark dark:text-gray-100 ${open ? 'border-b border-theme-border dark:border-neutral-800' : ''}`}
      >
        Filter
        <ChevronDown size={16} className={`text-theme-muted transition-transform duration-200 ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && <FilterContent {...props} />}
    </div>
  )
}

// ─── Mobile filter drawer ─────────────────────────────────────────────────────

type MobileFiltersProps = SidebarProps & {
  zipcode:  string | undefined
  location: string
}

function MobileFilters({ zipcode, location, ...props }: MobileFiltersProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="lg:hidden flex items-center gap-2 text-sm font-semibold border border-theme-border dark:border-neutral-700 rounded-lg px-4 py-2 bg-white dark:bg-neutral-900 text-theme-dark dark:text-white hover:border-theme-primary transition-colors mb-4"
      >
        <SlidersHorizontal className="w-4 h-4" /> Filters
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative ml-auto w-80 h-full bg-white dark:bg-neutral-900 shadow-xl overflow-y-auto">
            <div className="flex items-center justify-between px-6 pt-6 pb-4">
              <span className="font-bold text-theme-dark dark:text-white">Filters</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close filters">
                <X className="w-5 h-5 text-theme-muted" />
              </button>
            </div>
            {props.selectedType !== 'accessories' && (
              <div className="px-4 pb-2">
                <ZipLookup initialZip={zipcode} location={location} ptype={props.selectedType} />
              </div>
            )}
            <FilterContent {...props} />
          </div>
        </div>
      )}
    </>
  )
}

// ─── Main section ─────────────────────────────────────────────────────────────

function parseMulti(raw: string | null): string[] {
  return raw?.split(',').filter(Boolean) ?? []
}

// Params that only change what InstantSearch shows. The server-rendered part of
// the page (H1, breadcrumb, title) does not read them — only its JSON-LD does,
// which matters to a crawler loading the URL, not to a visitor already here —
// so changing one needs no server render: history.replaceState updates the URL
// and useSearchParams, and the effect below re-runs the search. `ptype` is not
// here: it changes the H1 and the breadcrumb.
const CLIENT_ONLY_PARAMS = new Set(['isort', 'q', 'accat', 'size', 'condition', 'grade', 'height', 'type', 'term'])

/** The first page of results for this URL, from the server. */
export type InitialListing = { hits: unknown[]; nbHits: number; nbPages: number }

type InstantSearchSectionProps = { initialListing?: InitialListing | null }

/**
 * Puts the server's results straight into InstantSearch, so the cards are in the
 * HTML and the first search needs no request. Without this the page painted a
 * placeholder until the JavaScript had run and /api/search had answered, which on
 * a phone made the first photo the slowest thing on the page by seconds.
 */
function toInitialResults(listing: InitialListing, query: string) {
  return {
    [INDEX]: {
      state: { index: INDEX, query, hitsPerPage: HITS_PER_PAGE, page: 0 },
      results: [{
        hits: listing.hits,
        nbHits: listing.nbHits,
        nbPages: listing.nbPages,
        page: 0,
        hitsPerPage: HITS_PER_PAGE,
        processingTimeMS: 0,
        query,
        params: '',
        index: INDEX,
        facets: {},
        facets_stats: {},
      }],
    },
  }
}

export function InstantSearchSection({ initialListing }: InstantSearchSectionProps) {
  const searchParams = useSearchParams()
  const router       = useRouter()
  const pathname     = usePathname()

  // All filter state is derived from the URL — no local state for filters
  const selectedType            = (searchParams.get('ptype') as ProductType | null) ?? 'buy'
  const location                = searchParams.get('location') ?? DEFAULT_LOCATION
  const zipcode                 = searchParams.get('zipcode') ?? undefined
  const currentSort             = searchParams.get('isort') ?? 'default'
  // Free-text query, in the URL so a search is shareable and — the point of
  // T3.9 — so the WebSite SearchAction has a real target to point at.
  const query                   = searchParams.get('q') ?? ''
  const accessoryCategory       = searchParams.get('accat') ?? null
  const selectedSizes           = useMemo(() => parseMulti(searchParams.get('size')),      [searchParams])
  const selectedConditions      = useMemo(() => parseMulti(searchParams.get('condition')), [searchParams])
  const selectedGrades          = useMemo(() => parseMulti(searchParams.get('grade')),     [searchParams])
  const selectedHeights         = useMemo(() => parseMulti(searchParams.get('height')),    [searchParams])
  const selectedTypes           = useMemo(() => parseMulti(searchParams.get('type')),      [searchParams])
  const selectedTerms           = useMemo(() => parseMulti(searchParams.get('term')),      [searchParams])

  const filtersRef = useRef<AllFilters>({
    productType:       selectedType,
    location,
    sort:              currentSort,
    accessoryCategory,
    sizes:             selectedSizes,
    conditions:        selectedConditions,
    grades:            selectedGrades,
    heights:           selectedHeights,
    containerTypes:    selectedTypes,
    terms:             selectedTerms,
  })
  const refreshRef = useRef<(() => void) | null>(null)
  // Snapshot of the filters this effect last actually ran with. Using a value
  // comparison (rather than a plain "first render" boolean) matters because
  // this ref survives Next.js's back/forward-cache reconnect of the page —
  // React replays every effect unconditionally on reconnect, with the same
  // filter values as before. A boolean guard would already be flipped from
  // the original mount and call refresh() on an InstantSearch instance that
  // hasn't re-started yet, throwing "The `start` method needs to be called
  // before `refresh`". Comparing snapshots lets an unchanged reconnect no-op
  // while a genuine filter change still triggers refresh().
  const lastRunKey = useRef<string | null>(null)

  // Set when a search fails twice in a row. The setter is stable, so the client
  // below is still built exactly once.
  const [searchFailed, setSearchFailed] = useState(false)

  // The getter reads the ref when InstantSearch sends a request, never while
  // rendering; the rule cannot see through the closure.
  // eslint-disable-next-line react-hooks/refs
  const searchClient = useMemo(() => makeSearchClient(() => filtersRef.current, setSearchFailed), [])

  // instantsearch.js disposes its search instance shortly after this
  // subtree is hidden (a debounced cleanup meant for fast unmount/remount
  // cycles), but doesn't restart it when React reconnects the subtree from
  // Next.js's back/forward cache — it only cancels the pending cleanup timer
  // without checking whether the instance already disposed. That leaves
  // <InstantSearch> permanently rendering null (see `if (!search.started)
  // return null` in react-instantsearch-core's InstantSearch component).
  // Forcing a fresh `key` here remounts <InstantSearch> from scratch on
  // reconnect, which always goes through the working first-mount `.start()`
  // path. `hasMountedRef` (a ref, so it survives the reconnect) tells a true
  // first mount (skip — nothing to fix yet) apart from every later
  // mount-like event, which under normal React only means reconnect since
  // this effect's empty dependency array otherwise never re-fires.
  const [instanceKey, setInstanceKey] = useState(0)
  const hasMountedRef = useRef(false)
  useEffect(() => {
    if (hasMountedRef.current) setInstanceKey((k) => k + 1)
    hasMountedRef.current = true
  }, [])

  // Sync refs and re-search whenever any URL filter changes (back/forward or updates)
  useEffect(() => {
    const nextFilters: AllFilters = {
      productType:       selectedType,
      location,
      sort:              currentSort,
      accessoryCategory,
      sizes:             selectedSizes,
      conditions:        selectedConditions,
      grades:            selectedGrades,
      heights:           selectedHeights,
      containerTypes:    selectedTypes,
      terms:             selectedTerms,
    }
    const key = JSON.stringify(nextFilters)
    filtersRef.current = nextFilters

    if (lastRunKey.current === key) return
    const isFirstRun = lastRunKey.current === null
    lastRunKey.current = key
    if (isFirstRun) return // InstantSearch already runs its own search on start

    refreshRef.current?.()
  }, [selectedType, location, currentSort, accessoryCategory, selectedSizes, selectedConditions, selectedGrades, selectedHeights, selectedTypes, selectedTerms])

  const updateUrl = useCallback((key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else       params.delete(key)
    const url = `${pathname}?${params.toString()}`
    if (CLIENT_ONLY_PARAMS.has(key)) window.history.replaceState(null, '', url)
    else router.replace(url, { scroll: false })
  }, [router, pathname, searchParams])

  const handleTypeSelect = useCallback((type: ProductType) => {
    updateUrl('ptype', type)
  }, [updateUrl])

  const handleAccessoryCategory = useCallback((cat: string | null) => {
    updateUrl('accat', cat)
  }, [updateUrl])

  const handleSortChange = useCallback((sort: string) => {
    updateUrl('isort', sort === 'default' ? null : sort)
  }, [updateUrl])

  // An empty query drops ?q= entirely rather than leaving ?q= behind, so the
  // canonical unfiltered listing keeps one URL.
  const handleQueryChange = useCallback((next: string) => {
    updateUrl('q', next.trim() || null)
  }, [updateUrl])

  const handleToggle = useCallback((param: FilterParam, value: string) => {
    const current = parseMulti(searchParams.get(param))
    const next    = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value]
    updateUrl(param, next.length ? next.join(',') : null)
  }, [searchParams, updateUrl])

  const captureRefresh = useCallback((fn: () => void) => {
    refreshRef.current = fn
  }, [])

  // Memoized: a new function here is a new component type, which remounted every
  // card, photo included, on each render of this section.
  const hitComponent = useMemo(() => {
    function ListingHit({ hit }: { hit: unknown }) {
      return selectedType === 'accessories'
        ? <AccessoryCard product={hitToAccessory(hit as HitData)} />
        : <ProductHit hit={hit as HitData} />
    }
    return ListingHit
  }, [selectedType])

  // Only for the first mount. They describe the URL the page loaded with, and a
  // remount (see instanceKey) can happen after the filters have moved on.
  const [initialResults] = useState(() =>
    initialListing?.hits.length ? toInitialResults(initialListing, query) : null,
  )

  const selected: Record<FilterParam, string[]> = {
    size:      selectedSizes,
    condition: selectedConditions,
    grade:     selectedGrades,
    height:    selectedHeights,
    type:      selectedTypes,
    term:      selectedTerms,
  }

  const sidebarProps: SidebarProps = {
    selectedType,
    onTypeSelect:              handleTypeSelect,
    selected,
    onToggle:                  handleToggle,
    selectedAccessoryCategory: accessoryCategory,
    onAccessoryCategory:       handleAccessoryCategory,
  }

  const listing = (
      <InstantSearch
        key={instanceKey}
        searchClient={searchClient}
        indexName={INDEX}
        future={{ preserveSharedStateOnUnmount: true }}
        // Seeds the query from ?q= on mount — and on remount, which is what
        // makes a shared or crawler-followed /sale-shipping-containers?q=40ft
        // land on filtered results instead of the unfiltered catalog.
        initialUiState={{ [INDEX]: { query } }}
      >
        <SearchRefresher onReady={captureRefresh} />
        <Configure hitsPerPage={HITS_PER_PAGE} />

        <MobileFilters {...sidebarProps} zipcode={zipcode} location={location} />

        <div className="flex gap-8">
          <div className="hidden lg:block w-80 shrink-0">
            {selectedType !== 'accessories' && (
              <div className="mb-3">
                <ZipLookup initialZip={zipcode} location={location} ptype={selectedType} />
              </div>
            )}
            <FilterSidebar {...sidebarProps} />
          </div>

          <div className="flex-1 min-w-0">
            {/* Now rendered for every product type, not just accessories. The
                ES query already searched title/tags/SKU/category for all of
                them — only the UI was accessories-only, which left containers
                unsearchable and the site with no addressable search at all. */}
            <CatalogSearchBox
              placeholder={
                selectedType === 'accessories'
                  ? 'Search accessories — locks, ramps, vents, shelving...'
                  : 'Search containers — 40ft high cube, cargo worthy, reefer...'
              }
              onQueryChange={handleQueryChange}
            />
            <InstantSortBar
              currentSort={currentSort}
              onSortChange={handleSortChange}
              sortOptions={selectedType === 'accessories' ? ACCESSORY_SORT_OPTIONS : CONTAINER_SORT_OPTIONS}
            />

            {/* Shown rather than letting an empty grid imply we have nothing in
                stock. The rest of the page — filters, navigation, the
                server-rendered content — is unaffected by a search outage. */}
            {searchFailed && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>
                  <strong className="font-bold">Search is temporarily unavailable.</strong> This is a
                  problem on our side, not an empty catalogue — try again in a moment, or call{' '}
                  {CONTACT_NUMBER} and we will look it up for you.
                </span>
              </div>
            )}

            <Hits
              hitComponent={hitComponent}
              classNames={{
                root: 'mb-6',
                list: selectedType === 'accessories'
                  ? 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4'
                  : 'flex flex-col gap-3',
                item: 'list-none p-0',
              }}
            />

            <Pagination
              classNames={{
                root:         'flex justify-center',
                list:         'flex items-center gap-1.5',
                item:         'list-none',
                link:         'flex h-9 w-9 items-center justify-center rounded-md border border-theme-border dark:border-neutral-700 text-sm font-bold text-theme-dark-2 dark:text-gray-400 hover:border-theme-primary hover:text-theme-primary transition-colors',
                selectedItem: '[&>a]:bg-theme-primary [&>a]:text-white [&>a]:border-theme-primary',
                disabledItem: 'opacity-40 pointer-events-none',
              }}
            />
          </div>
        </div>
      </InstantSearch>
  )

  return (
    <section className="px-4 sm:px-[5%] py-6">
      {initialResults && instanceKey === 0 ? (
        <InstantSearchSSRProvider initialResults={initialResults}>{listing}</InstantSearchSSRProvider>
      ) : listing}
    </section>
  )
}
