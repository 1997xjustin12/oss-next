import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { WP_BLOG_LIST_PAGE_COUNT } from '@/lib/data/wpBlogListPageCount'
import { BlogIndexPage, blogIndexMetadata } from '../_components/BlogIndexPage'
import type { Metadata } from 'next'

type Props = {
  params: Promise<{ page: string }>
}

/**
 * /shipping-containers-blogs/2 … /N: the listing's numbered pages. The
 * archive's pages are built at deploy time; pages that new posts add later
 * render on first visit. config/routes.ts claims them by pattern, and the
 * proxy 404s a number past the end.
 */
export function generateStaticParams() {
  return Array.from({ length: WP_BLOG_LIST_PAGE_COUNT - 1 }, (_, i) => ({ page: String(i + 2) }))
}

/** "2" and on, exactly as the pager writes them: no "1", no "02", no "+2". */
function pageNumber(segment: string): number | null {
  return /^([2-9]|[1-9]\d+)$/.test(segment) ? Number(segment) : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = pageNumber((await params).page)
  if (page === null) return { title: 'Not Found' }
  return blogIndexMetadata(page)
}

async function Content({ params }: Props) {
  const page = pageNumber((await params).page)
  if (page === null) notFound()
  return <BlogIndexPage page={page} />
}

/** `params` is request-time data, so under cacheComponents it sits behind a Suspense boundary. */
export default function Page(props: Props) {
  return (
    <Suspense fallback={<div className="page-fill min-h-screen animate-pulse bg-theme-subtle dark:bg-neutral-900" />}>
      <Content {...props} />
    </Suspense>
  )
}
