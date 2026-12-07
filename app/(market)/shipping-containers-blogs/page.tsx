import { BlogIndexPage, blogIndexMetadata } from './_components/BlogIndexPage'

/**
 * The blog listing, page 1: every post, old and new, newest first
 * (docs/reference/blog-list-merge.md). Static, refreshed with the blog cache.
 */
export function generateMetadata() {
  return blogIndexMetadata(1)
}

export default function Page() {
  return <BlogIndexPage page={1} />
}
