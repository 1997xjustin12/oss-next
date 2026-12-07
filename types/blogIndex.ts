/**
 * The merged blog list: WordPress's archived listing plus the backend's posts,
 * as one shape (docs/reference/blog-list-merge.md).
 */

export type BlogIndexSource = 'wordpress' | 'backend'

export type BlogIndexItem = {
  /** Unique across both sources: `wp:<wpId>` or `backend:<id>`. */
  key: string
  source: BlogIndexSource
  /** Where the card links, root-relative without a trailing slash: `/rent-to-own-…` or `/blogs/<slug>`. */
  path: string
  title: string
  excerpt: string
  /** Publish date, YYYY-MM-DD: what the list sorts and filters by. */
  date: string
  /** Null for an old post WordPress showed without a picture: a text-only card. */
  image: string | null
  imageAlt: string
  imageWidth?: number
  imageHeight?: number
}

export type BlogIndexSort = 'newest' | 'oldest' | 'title' | '-title'

/** A visitor's query, already validated (parseBlogIndexQuery). */
export type BlogIndexQuery = {
  /** Search words; '' for none. */
  q: string
  /** A topic id from config/blogTopics.ts, or '' for all. */
  topic: string
  /** A city id from config/blogTopics.ts, or '' for all. */
  city: string
  /** A four-digit year, or '' for all. */
  year: string
  sort: BlogIndexSort
  page: number
  pageSize: number
}

/** One filter option and how many posts it would give with the rest of the query. */
export type BlogIndexFacet = { value: string; label: string; count: number }

export type BlogIndexResult = {
  items: BlogIndexItem[]
  /** Posts matching the query, across all pages. */
  total: number
  /** The page asked for. Past the end (a filter shrank the list), `items` is empty and the page says so. */
  page: number
  pageSize: number
  totalPages: number
  facets: { topic: BlogIndexFacet[]; city: BlogIndexFacet[]; year: BlogIndexFacet[] }
}
