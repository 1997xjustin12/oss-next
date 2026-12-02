/**
 * Trailing slashes on onsitestorage.com (2026-12-02).
 *
 * Public pages end in `/`, as they did on WordPress: `/all-city/foo/`, not
 * `/all-city/foo`. The API, the admin, Next internals and files keep the
 * address they are called at, so health checks, webhooks and the backend's
 * calls never meet a redirect.
 *
 * next.config.ts sets `trailingSlash: true` (so the URLs Next generates, such
 * as canonicals, carry the slash) with `skipTrailingSlashRedirect: true` (so
 * Next does not redirect everything itself). proxy.ts redirects a public page
 * without the slash, through needsTrailingSlash; the URLs this app writes go
 * through withTrailingSlash so that no redirect is needed.
 *
 * Pure and dependency-free: the proxy, the server and the browser all use it.
 */

/** Never given a slash: they answer at the address they are called at. */
const KEEP_AS_IS = ['/api', '/admin', '/admin-preview', '/_next', '/.well-known', '/home-variant'] as const

/** A last segment with a dot is a file (`/llms.txt`, `/feed.xml`, `/foo.md`). */
const FILE = /\.[^/]+$/

/** Whether this path, as a page address, should end in `/`. */
export function wantsTrailingSlash(pathname: string): boolean {
  if (!pathname.startsWith('/') || pathname.startsWith('//')) return false
  if (KEEP_AS_IS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return false
  return !FILE.test(pathname)
}

/**
 * Whether a request for this path should be redirected to the same path with
 * a slash: a page address that lacks one. `/` already has it.
 */
export function needsTrailingSlash(pathname: string): boolean {
  return pathname !== '/' && !pathname.endsWith('/') && wantsTrailingSlash(pathname)
}

/**
 * A site path (query and hash kept) in its public form: `/foo?x=1` →
 * `/foo/?x=1`. Anything else (an absolute URL, an API path, a file) comes back
 * unchanged.
 */
export function withTrailingSlash(path: string): string {
  const cut = path.search(/[?#]/)
  const pathname = cut === -1 ? path : path.slice(0, cut)
  const rest = cut === -1 ? '' : path.slice(cut)
  return needsTrailingSlash(pathname) ? `${pathname}/${rest}` : path
}

/** The path without a trailing slash (`/` stays `/`), for exact comparisons. */
export function withoutTrailingSlash(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/'
}
