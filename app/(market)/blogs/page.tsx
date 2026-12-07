import { permanentRedirect } from 'next/navigation'
import { ROUTES } from '@/config/routes'

/**
 * The old /blogs list (backend posts only) is now the merged list at
 * /shipping-containers-blogs/ (docs/reference/blog-list-merge.md §3.4). The
 * proxy answers /blogs with a 301 that carries the search, sort and page over
 * (proxy.ts, lib/blogIndex.ts); this only catches what skips the proxy, such
 * as a router prefetch. Articles under /blogs/<slug> are not touched.
 */
export default function OldBlogsList() {
  permanentRedirect(ROUTES.WP_BLOG_LIST_PAGE(1))
}
