import { Search, X } from 'lucide-react'
import { HoverPrefetchLink as Link } from '@/components/shared/HoverPrefetchLink'
import { BLOG_CITIES, BLOG_TOPICS } from '@/config/blogTopics'
import { ROUTES } from '@/config/routes'
import { BLOG_INDEX_MAX_QUERY, BLOG_INDEX_PAGE_SIZE, blogIndexSearchParams, isPlainBlogIndexQuery } from '@/lib/blogIndex'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { SubmitOnChange } from './SubmitOnChange'
import type { BlogIndexFacet, BlogIndexQuery, BlogIndexResult, BlogIndexSort } from '@/types/blogIndex'

type Props = {
  query: BlogIndexQuery
  facets: BlogIndexResult['facets']
}

const SORT_LABELS: Record<BlogIndexSort, string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  title: 'Title A–Z',
  '-title': 'Title Z–A',
}

const FIELD =
  'h-11 w-full rounded-md border border-theme-border bg-white px-3 text-sm text-theme-dark focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-theme-primary dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100'
const LABEL = 'mb-1 block text-xs font-bold uppercase tracking-wider text-theme-muted dark:text-neutral-400'

/** A search page URL for a query (defaults left out). */
export function blogSearchHref(query: BlogIndexQuery, overrides: Partial<BlogIndexQuery> = {}): string {
  const params = blogIndexSearchParams(query, overrides).toString()
  const base = withTrailingSlash(ROUTES.BLOG_SEARCH)
  return params ? `${base}?${params}` : base
}

/**
 * Search, filters and sort for the blog listing: a plain GET form to the
 * search page, so it works without JavaScript. Each option shows how many
 * posts it would give with the rest of the query; one that gives none is
 * disabled (unless it is the current choice).
 */
export function BlogIndexFilters({ query, facets }: Props) {
  // One removable chip per active choice.
  const chips: { label: string; remove: Partial<BlogIndexQuery> }[] = []
  if (query.q) chips.push({ label: `“${query.q}”`, remove: { q: '' } })
  if (query.topic) chips.push({ label: BLOG_TOPICS.find((t) => t.id === query.topic)?.label ?? query.topic, remove: { topic: '' } })
  if (query.city) chips.push({ label: BLOG_CITIES.find((c) => c.id === query.city)?.label ?? query.city, remove: { city: '' } })
  if (query.year) chips.push({ label: query.year, remove: { year: '' } })
  if (query.sort !== 'newest') chips.push({ label: SORT_LABELS[query.sort], remove: { sort: 'newest' } })

  return (
    <div className="mt-8">
      <form action={withTrailingSlash(ROUTES.BLOG_SEARCH)} method="get" role="search" aria-label="Search the blog" className="grid gap-4 rounded-lg border border-theme-border bg-theme-subtle p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto] lg:items-end dark:border-neutral-800 dark:bg-neutral-900">
        <SubmitOnChange />
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="blog-q" className={LABEL}>
            Search articles
          </label>
          <input id="blog-q" name="q" type="search" defaultValue={query.q} maxLength={BLOG_INDEX_MAX_QUERY} placeholder="e.g. 40 ft price" className={FIELD} />
        </div>
        <FacetSelect id="blog-topic" name="topic" label="Topic" all="All topics" options={facets.topic} value={query.topic} />
        <FacetSelect id="blog-city" name="city" label="City" all="All cities" options={facets.city} value={query.city} />
        <FacetSelect id="blog-year" name="year" label="Year" all="All years" options={facets.year} value={query.year} />
        <div>
          <label htmlFor="blog-sort" className={LABEL}>
            Sort
          </label>
          <select id="blog-sort" name="sort" defaultValue={query.sort} className={FIELD}>
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {query.pageSize !== BLOG_INDEX_PAGE_SIZE && <input type="hidden" name="page_size" value={query.pageSize} />}
        <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-theme-primary px-5 text-sm font-bold text-white transition hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary sm:col-span-2 lg:col-span-1">
          <Search className="h-4 w-4" aria-hidden />
          Search
        </button>
      </form>

      {chips.length > 0 && (
        <ul aria-label="Active filters" className="mt-4 flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <li key={chip.label}>
              <Link
                href={blogSearchHref(query, { ...chip.remove, page: 1 })}
                aria-label={`Remove ${chip.label}`}
                className="inline-flex min-h-8 items-center gap-1 rounded-full border border-theme-border bg-white px-3 py-1 text-sm font-semibold text-theme-dark hover:border-theme-primary hover:text-theme-primary dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:text-red-400"
              >
                {chip.label}
                <X className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </li>
          ))}
          {!isPlainBlogIndexQuery({ ...query, page: 1 }) && (
            <li>
              <Link href={withTrailingSlash(ROUTES.WP_BLOG_LIST)} className="text-sm font-semibold text-theme-primary underline underline-offset-2 dark:text-red-400">
                Clear all
              </Link>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

function FacetSelect({ id, name, label, all, options, value }: { id: string; name: string; label: string; all: string; options: BlogIndexFacet[]; value: string }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <select id={id} name={name} defaultValue={value} className={FIELD}>
        <option value="">{all}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.count === 0 && option.value !== value}>
            {option.label} ({option.count})
          </option>
        ))}
      </select>
    </div>
  )
}
