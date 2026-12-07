import { BLOG_CITIES, BLOG_TOPICS } from '@/config/blogTopics'
import { ROUTES } from '@/config/routes'
import type { BlogSummary } from '@/types/blog'
import type { BlogIndexFacet, BlogIndexItem, BlogIndexQuery, BlogIndexResult, BlogIndexSort } from '@/types/blogIndex'
import type { WpBlogListPost } from '@/types/wpBlogList'

/**
 * The merged blog list, pure (docs/reference/blog-list-merge.md): mapping both
 * sources to one shape, merging them, and answering a visitor's search,
 * filters, sort and page. No fetching here: services/blogIndex.service.ts reads
 * the sources; this is what the unit tests cover.
 */

export const BLOG_INDEX_PAGE_SIZE = 12
export const BLOG_INDEX_MAX_PAGE_SIZE = 48
/** Longer search text is cut, not refused. */
export const BLOG_INDEX_MAX_QUERY = 100
const MAX_PAGE = 1000

export const BLOG_INDEX_SORTS: readonly BlogIndexSort[] = ['newest', 'oldest', 'title', '-title']

/**
 * Lower case, no accents, an "'s" dropped ("Chicago’s" = "chicago", "Buyer’s"
 * = "buyer", "What’s" = "what"), other apostrophes dropped ("don’t" = "dont"), any
 * other punctuation a space, "20ft" / "20-foot" → "20 ft". Search and topic
 * matching both go through this, so they agree.
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[‘’ʼ'](?=s\b)s/g, '')
    .replace(/[‘’ʼ']/g, '')
    .replace(/(\d)\s*-?\s*(?:ft|foot|feet)\b/g, '$1 ft')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// ─── The two sources, as one shape ──────────────────────────────────────────

export function fromWpArchive(post: WpBlogListPost): BlogIndexItem {
  return {
    key: `wp:${post.wpId}`,
    source: 'wordpress',
    path: stripSlash(post.path),
    title: post.title,
    excerpt: post.excerpt,
    date: post.date,
    image: post.image ?? null,
    imageAlt: post.imageAlt || post.title,
    imageWidth: post.imageWidth,
    imageHeight: post.imageHeight,
  }
}

export function fromBackend(post: BlogSummary): BlogIndexItem {
  return {
    key: `backend:${post.id}`,
    source: 'backend',
    path: `/blogs/${post.slug}`,
    title: post.title,
    excerpt: post.excerpt,
    date: post.date.slice(0, 10),
    image: post.imageUrl || null,
    imageAlt: post.imageAlt || post.title,
  }
}

function stripSlash(path: string): string {
  return path.replace(/\/+$/, '') || '/'
}

/**
 * One list, newest first. A backend post takes the place of the archive entry
 * with the same path (posts published to both: the backend's copy is the one
 * editors still change). `hidden` paths are left out: duplicates a person
 * picked (config/blogIndex.ts). Equal dates keep WordPress's order.
 */
export function mergeBlogIndex(
  archive: readonly WpBlogListPost[],
  backend: readonly BlogSummary[],
  hidden: readonly string[] = [],
): BlogIndexItem[] {
  const fromApi = new Map(backend.filter((post) => post.slug).map((post) => [`/blogs/${post.slug}`, fromBackend(post)]))
  const hide = new Set(hidden.map(stripSlash))
  const merged: BlogIndexItem[] = []
  const seen = new Set<string>()
  const add = (item: BlogIndexItem) => {
    if (seen.has(item.path) || hide.has(item.path)) return
    seen.add(item.path)
    merged.push(item)
  }
  for (const post of archive) {
    const item = fromWpArchive(post)
    add(fromApi.get(item.path) ?? item)
  }
  for (const item of fromApi.values()) add(item)
  // Array.prototype.sort is stable, so equal dates keep the order above.
  return merged.sort((a, b) => b.date.localeCompare(a.date))
}

// ─── Topics and cities (from titles) ────────────────────────────────────────

const has = (text: string, phrase: string) => ` ${text} `.includes(` ${normalizeText(phrase)} `)

export function topicsOf(item: Pick<BlogIndexItem, 'title'>): string[] {
  const title = normalizeText(item.title)
  return BLOG_TOPICS.filter((topic) => {
    if (!topic.keywords.some((keyword) => has(title, keyword))) return false
    // "Rent to own" alone is not renting; a title that also says "rental" is.
    if (!topic.unless?.length) return true
    const rest = topic.unless.reduce((text, phrase) => ` ${text} `.replaceAll(` ${normalizeText(phrase)} `, ' ').trim(), title)
    return topic.keywords.some((keyword) => has(rest, keyword))
  }).map((topic) => topic.id)
}

export function citiesOf(item: Pick<BlogIndexItem, 'title'>): string[] {
  const title = normalizeText(item.title)
  return BLOG_CITIES.filter((city) => (city.names ?? [city.label]).some((name) => has(title, name))).map((city) => city.id)
}

// ─── A visitor's query ──────────────────────────────────────────────────────

type Params = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? ''

function int(value: string, fallback: number, min: number, max: number): number {
  if (!/^\d{1,6}$/.test(value)) return fallback
  return Math.min(Math.max(Number(value), min), max)
}

/**
 * The query from the URL. Anything unknown or malformed is dropped rather
 * than refused, so a hand-edited URL still shows a list. `per_page` is an alias
 * of `page_size`, as on the old /blogs list.
 */
export function parseBlogIndexQuery(params: Params): BlogIndexQuery {
  const topic = first(params.topic)
  const city = first(params.city)
  const year = first(params.year)
  const sort = first(params.sort) as BlogIndexSort
  return {
    q: first(params.q).replace(/\s+/g, ' ').slice(0, BLOG_INDEX_MAX_QUERY).trim(),
    topic: BLOG_TOPICS.some((t) => t.id === topic) ? topic : '',
    city: BLOG_CITIES.some((c) => c.id === city) ? city : '',
    year: /^(19|20)\d\d$/.test(year) ? year : '',
    sort: BLOG_INDEX_SORTS.includes(sort) ? sort : 'newest',
    page: int(first(params.page), 1, 1, MAX_PAGE),
    pageSize: int(first(params.page_size) || first(params.per_page), BLOG_INDEX_PAGE_SIZE, 1, BLOG_INDEX_MAX_PAGE_SIZE),
  }
}

/** The plain list (only a page number): the indexable, path-paged URLs. */
export function isPlainBlogIndexQuery(query: BlogIndexQuery): boolean {
  return !query.q && !query.topic && !query.city && !query.year && query.sort === 'newest' && query.pageSize === BLOG_INDEX_PAGE_SIZE
}

/** The query as URL parameters, defaults left out, `overrides` applied (the pager, a chip's "remove"). */
export function blogIndexSearchParams(query: BlogIndexQuery, overrides: Partial<BlogIndexQuery> = {}): URLSearchParams {
  const q = { ...query, ...overrides }
  const params = new URLSearchParams()
  if (q.q) params.set('q', q.q)
  if (q.topic) params.set('topic', q.topic)
  if (q.city) params.set('city', q.city)
  if (q.year) params.set('year', q.year)
  if (q.sort !== 'newest') params.set('sort', q.sort)
  if (q.pageSize !== BLOG_INDEX_PAGE_SIZE) params.set('page_size', String(q.pageSize))
  if (q.page > 1) params.set('page', String(q.page))
  return params
}

// ─── The old /blogs list ────────────────────────────────────────────────────

/** The old /blogs list's `ordering` (config/blog.ts) as this list's sort. */
const OLD_ORDERING: Record<string, BlogIndexSort> = {
  '-published_at': 'newest',
  published_at: 'oldest',
  '-updated_at': 'newest',
  updated_at: 'oldest',
  '-created_at': 'newest',
  created_at: 'oldest',
  title: 'title',
  '-title': '-title',
}

/**
 * Where the old /blogs list (backend posts only) sends a visitor now: the
 * merged list, with the query carried over (`search` → `q`, `ordering` →
 * `sort`, `page`, `page_size` / `per_page`; `category` dropped: no post had
 * one). The plain list keeps its own pages; anything else is a search.
 * The proxy answers /blogs with a 301 to this (docs/reference/blog-list-merge.md §3.4).
 */
export function oldBlogsListTarget(params: URLSearchParams): string {
  const get = (name: string) => params.get(name) ?? undefined
  const query = parseBlogIndexQuery({
    q: get('search'),
    sort: OLD_ORDERING[params.get('ordering')?.trim() ?? ''] ?? 'newest',
    page: get('page'),
    page_size: get('page_size'),
    per_page: get('per_page'),
  })
  if (isPlainBlogIndexQuery(query)) return ROUTES.WP_BLOG_LIST_PAGE(query.page)
  const search = blogIndexSearchParams(query).toString()
  return `${ROUTES.BLOG_SEARCH}/${search ? `?${search}` : ''}`
}

// ─── Answering it ───────────────────────────────────────────────────────────

type Prepared = { item: BlogIndexItem; title: string; text: string; topics: string[]; cities: string[]; year: string }

// Keyed by the array: a page that answers several queries over the same list
// (the results and the filter counts) works out titles and topics once.
const preparedCache = new WeakMap<readonly BlogIndexItem[], Prepared[]>()

function prepare(items: readonly BlogIndexItem[]): Prepared[] {
  let prepared = preparedCache.get(items)
  if (!prepared) {
    prepared = items.map((item) => {
      const title = normalizeText(item.title)
      return { item, title, text: `${title} ${normalizeText(item.excerpt)}`, topics: topicsOf(item), cities: citiesOf(item), year: item.date.slice(0, 4) }
    })
    preparedCache.set(items, prepared)
  }
  return prepared
}

/**
 * Search, filter, sort and page the merged list.
 *
 * Search: every word must appear (as part of a word: "contain" finds
 * "containers") in the title or excerpt; posts with every word in the title
 * come first, then the chosen sort. Filters: topic, city and year, each
 * counted against the rest of the query, so an option shows how many posts
 * picking it would give.
 */
export function queryBlogIndex(items: readonly BlogIndexItem[], query: BlogIndexQuery): BlogIndexResult {
  const all = prepare(items)
  const words = normalizeText(query.q).split(' ').filter(Boolean)

  const matchesSearch = (p: Prepared) => words.every((word) => p.text.includes(word))
  const inTopic = (p: Prepared, topic: string) => !topic || p.topics.includes(topic)
  const inCity = (p: Prepared, city: string) => !city || p.cities.includes(city)
  const inYear = (p: Prepared, year: string) => !year || p.year === year

  const searched = words.length ? all.filter(matchesSearch) : all
  const matched = searched.filter((p) => inTopic(p, query.topic) && inCity(p, query.city) && inYear(p, query.year))

  const titleHit = (p: Prepared) => (words.length && words.every((word) => p.title.includes(word)) ? 0 : 1)
  const order: Record<BlogIndexSort, (a: Prepared, b: Prepared) => number> = {
    newest: (a, b) => b.item.date.localeCompare(a.item.date),
    oldest: (a, b) => a.item.date.localeCompare(b.item.date),
    title: (a, b) => a.item.title.localeCompare(b.item.title, 'en', { sensitivity: 'base' }),
    '-title': (a, b) => b.item.title.localeCompare(a.item.title, 'en', { sensitivity: 'base' }),
  }
  const sorted = [...matched].sort((a, b) => titleHit(a) - titleHit(b) || order[query.sort](a, b))

  const total = sorted.length
  const totalPages = Math.ceil(total / query.pageSize)
  const start = (query.page - 1) * query.pageSize

  // Every option stays listed with its count (0 = the page shows it disabled), so
  // the controls don't jump around as the query changes. Cities are only those
  // some post names, and years only those with posts.
  const count = (keep: (p: Prepared) => boolean) => searched.filter(keep).length
  const facets = {
    topic: BLOG_TOPICS.map((t) => facet(t.id, t.label, count((p) => inTopic(p, t.id) && inCity(p, query.city) && inYear(p, query.year)))),
    city: BLOG_CITIES.filter((c) => all.some((p) => p.cities.includes(c.id)))
      .map((c) => facet(c.id, c.label, count((p) => inCity(p, c.id) && inTopic(p, query.topic) && inYear(p, query.year))))
      .sort((a, b) => a.label.localeCompare(b.label)),
    year: [...new Set(all.map((p) => p.year))]
      .sort((a, b) => b.localeCompare(a))
      .map((year) => facet(year, year, count((p) => inYear(p, year) && inTopic(p, query.topic) && inCity(p, query.city)))),
  }

  return {
    items: sorted.slice(start, start + query.pageSize).map((p) => p.item),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages,
    facets,
  }
}

function facet(value: string, label: string, count: number): BlogIndexFacet {
  return { value, label, count }
}
