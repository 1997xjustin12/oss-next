import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, OUTAGE_CACHE_LIFE } from '@/config/cache'
import { BLOG_INDEX_HIDDEN } from '@/config/blogIndex'
import { mergeBlogIndex, queryBlogIndex } from '@/lib/blogIndex'
import { WP_BLOG_LIST_ARCHIVE } from '@/lib/data/wpBlogListArchive'
import { listAllBlogSummaries } from '@/services/blog.service'
import type { BlogIndexItem, BlogIndexQuery, BlogIndexResult } from '@/types/blogIndex'

/**
 * The merged blog list (docs/reference/blog-list-merge.md): WordPress's
 * archived listing (541 old posts, frozen) plus every backend post, one list,
 * newest first.
 *
 * Cached hourly under the blog tag, so a new backend post shows within the
 * hour, or at once through /api/revalidate with `blog`. If the backend does
 * not answer, the list is the archive alone, cached for a minute: never an
 * empty list, and never cached as "no new posts".
 */
export async function getBlogIndex(): Promise<BlogIndexItem[]> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.BLOG)

  const { posts, failed } = await listAllBlogSummaries()
  if (failed) cacheLife(OUTAGE_CACHE_LIFE)
  else cacheLife('hours')
  return mergeBlogIndex(WP_BLOG_LIST_ARCHIVE, posts, BLOG_INDEX_HIDDEN)
}

/**
 * One page of the list for a visitor's query (lib/blogIndex.ts). Not cached
 * itself: a cache entry per search term would fill up with single-use records,
 * and the work is a few milliseconds over the cached list.
 */
export async function getBlogIndexResult(query: BlogIndexQuery): Promise<BlogIndexResult> {
  return queryBlogIndex(await getBlogIndex(), query)
}
