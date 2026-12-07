/**
 * Posts left out of the merged blog list (docs/reference/blog-list-merge.md),
 * by path. Only duplicates a person picked: each URL stays live, it just isn't
 * listed twice.
 */
export const BLOG_INDEX_HIDDEN: readonly string[] = [
  // Republished on the backend as /blogs/what-not-to-store-in-shipping-container-safety-guide
  // (same title). Decided 2026-12-07 (M4): the list keeps the newer one.
  '/what-not-to-store-in-shipping-container',
]
