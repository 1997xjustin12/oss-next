import { Suspense } from 'react'
import { ArrowLeft } from 'lucide-react'
import { HoverPrefetchLink as Link } from '@/components/shared/HoverPrefetchLink'
import { ROUTES } from '@/config/routes'
import { parseBlogIndexQuery } from '@/lib/blogIndex'
import { resolvePageMetadata } from '@/lib/seo'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { getBlogIndexResult } from '@/services/blogIndex.service'
import { BlogIndexFilters, blogSearchHref } from '../_components/BlogIndexFilters'
import { BlogIndexGrid } from '../_components/BlogIndexGrid'
import { BlogIndexPager } from '../_components/BlogIndexPager'
import type { Metadata } from 'next'

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * Search, filters and sort over every post, old and new
 * (docs/reference/blog-list-merge.md §3.5). Its own route so the listing pages
 * stay fully static; noindex, so search engines don't index endless query
 * combinations. The head is static (config/pageSeoDefaults.ts).
 */
export function generateMetadata(): Promise<Metadata> {
  return resolvePageMetadata(ROUTES.BLOG_SEARCH)
}

export default function BlogSearchPage({ searchParams }: Props) {
  return (
    <div className="page-fill bg-theme-bg text-theme-dark dark:bg-neutral-950 dark:text-neutral-200">
      <section className="px-[5%] py-10 sm:py-14">
        <Link href={withTrailingSlash(ROUTES.WP_BLOG_LIST)} className="inline-flex items-center gap-1 text-sm font-semibold text-theme-primary underline underline-offset-2 dark:text-red-400">
          <ArrowLeft className="h-4 w-4" aria-hidden /> All articles
        </Link>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-theme-dark sm:text-4xl dark:text-white">Search the Shipping Container Blogs</h1>
        <Suspense fallback={<ResultsSkeleton />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  )
}

async function Results({ searchParams }: Props) {
  const query = parseBlogIndexQuery(await searchParams)
  const result = await getBlogIndexResult(query)
  const first = (result.page - 1) * result.pageSize + 1
  const last = first + result.items.length - 1
  const pastEnd = result.total > 0 && result.items.length === 0

  return (
    <>
      <BlogIndexFilters query={query} facets={result.facets} />

      {/* Announced when the results change. */}
      <p role="status" aria-live="polite" className="mt-8 text-sm text-theme-muted dark:text-neutral-400">
        {result.total === 0
          ? 'No articles match.'
          : pastEnd
            ? `There is no page ${result.page} for this search: it has ${result.totalPages} ${result.totalPages === 1 ? 'page' : 'pages'}.`
            : `Showing ${first}–${last} of ${result.total} ${result.total === 1 ? 'article' : 'articles'}${query.q ? ` for “${query.q}”` : ''}`}
      </p>

      {result.total === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-theme-border px-6 py-16 text-center dark:border-neutral-700">
          <p className="text-lg font-bold text-theme-dark dark:text-neutral-100">No articles match this search.</p>
          <p className="mt-2 text-sm text-theme-muted dark:text-neutral-400">
            Try fewer words, or remove a filter.{' '}
            <Link href={withTrailingSlash(ROUTES.WP_BLOG_LIST)} className="font-semibold text-theme-primary underline underline-offset-2 dark:text-red-400">
              See all articles
            </Link>
          </p>
        </div>
      ) : pastEnd ? (
        <p className="mt-4">
          <Link href={blogSearchHref(query, { page: 1 })} className="font-semibold text-theme-primary underline underline-offset-2 dark:text-red-400">
            Go to page 1 of the results
          </Link>
        </p>
      ) : (
        <>
          <BlogIndexGrid posts={result.items} />
          <BlogIndexPager page={result.page} totalPages={result.totalPages} href={(page) => blogSearchHref(query, { page })} />
        </>
      )}
    </>
  )
}

/** The form and a row of cards, at their final heights. */
function ResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading results">
      <div className="mt-8 h-[180px] animate-pulse rounded-lg bg-theme-subtle sm:h-[148px] lg:h-[84px] dark:bg-neutral-900" />
      <div className="mt-8 h-5 w-48 animate-pulse rounded bg-theme-subtle dark:bg-neutral-900" />
      <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[380px] animate-pulse rounded-lg bg-theme-subtle dark:bg-neutral-900" />
        ))}
      </div>
    </div>
  )
}
