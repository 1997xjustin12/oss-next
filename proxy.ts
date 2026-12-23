import { NextRequest, NextResponse, type NextFetchEvent } from 'next/server'
import { isMaintenanceMode } from '@/lib/maintenance'
import { isAdminOpenEnv, isAdminPath } from '@/lib/admin'
import { ADMIN_COOKIE, verifyAdminToken } from '@/lib/adminSession'
import { wpPathMayExist } from '@/lib/wpPaths'
import { blogPostCount, blogSlugMayExist } from '@/lib/blogSlugs'
import { WP_BLOG_LIST_PAGE_COUNT, WP_BLOG_LIST_PER_PAGE, WP_BLOG_LIST_POST_COUNT } from '@/lib/data/wpBlogListPageCount'
import { ROUTES } from '@/config/routes'
import { HOME_PREVIEW_PARAM, HOME_VARIANTS } from '@/config/homeAb'
import { recordAgentHit } from '@/lib/agentLog'
import { BLOG_LIST_PAGE_PATH, getUnknownChildTarget, isNativePath } from '@/config/routes'
import { ORDER_STATUS_DEMO_ID } from '@/lib/data/orderStatusDemo'
import { allCityOldUrlTarget } from '@/lib/allCityOldUrlRedirects'
import { redirectFor } from '@/lib/redirectRules'
import { redirectLocation } from '@/lib/redirects'
import { needsTrailingSlash, withoutTrailingSlash } from '@/lib/trailingSlash'
import { oldBlogsListTarget } from '@/lib/blogIndex'

// ── Trailing slashes ────────────────────────────────────────────────────────
// Public pages end in `/` (lib/trailingSlash.ts): a page loaded without it gets
// a 308 to the same address with it, query string kept. Only a page load: a
// GET or HEAD for a document. The router's own data requests (a click inside
// the site fetches the next page's RSC payload) and Server Action POSTs are
// left alone, since redirecting them would turn a click into a full reload.
// The API, the admin, Next internals and files are never redirected.
function isRouterRequest(request: NextRequest): boolean {
  return (
    request.headers.has('rsc') ||
    request.headers.has('next-router-state-tree') ||
    request.headers.has('next-action') ||
    request.nextUrl.searchParams.has('_rsc')
  )
}

function handleTrailingSlash(request: NextRequest): NextResponse | null {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null
  const { pathname, search } = request.nextUrl
  if (!needsTrailingSlash(pathname) || isRouterRequest(request)) return null
  return NextResponse.redirect(new URL(`${pathname}/${search}`, request.url), 308)
}

// ── Maintenance wall ────────────────────────────────────────────────────────
// When the wall is up, every request is served the /maintenance page with a
// 503, EXCEPT a holder of the bypass cookie (so you and QA can verify the live
// site while it's walled for everyone else).
//
// State comes from lib/maintenance.ts, which layers a Redis flag (flip it in
// seconds via POST /api/maintenance, no redeploy) under an env kill-switch
// (MAINTENANCE_MODE, which forces the wall on even if Redis is down). The Redis
// read is cached with a short TTL, so this is not a per-request round-trip.
const MAINTENANCE_PATH = '/maintenance'
const BYPASS_COOKIE = 'maintenance-bypass'
// Visiting ?maintenance-bypass=<token> sets the cookie, then subsequent
// requests pass through. Unset token => bypass disabled (nobody can slip past).
const BYPASS_TOKEN = process.env.MAINTENANCE_BYPASS_TOKEN

// Retry-After in seconds — tells crawlers/monitors this is temporary, so a
// maintenance window isn't mistaken for the site going permanently dark.
const RETRY_AFTER = '3600'

// ── Homepage A/B/C test ─────────────────────────────────────────────────────
// Single canonical URL (/) instead of separate /version2 /version3 routes,
// which were live, crawlable, duplicate-content pages with their own (wrong)
// canonical + hand-rolled JSON-LD. The proxy assigns a sticky variant per
// visitor and rewrites `/` to that variant's prebuilt page at
// /home-variant/<n>, keeping the URL. Each variant is a static page served from
// the CDN; nothing on the page reads the request.
// The three Hero designs used to be the /version2 and /version3 routes; they
// now live as branches inside (home)/_components/Hero.tsx.
const VARIANT_COOKIE = 'ab-home-variant'
const VARIANTS: readonly string[] = HOME_VARIANTS.map(String)
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

// Prebuilt variants of `/`. Internal only: reached through the rewrite in
// handleAbTest, never as a public URL.
const HOME_VARIANT_PREFIX = '/home-variant'

function isHomeVariantPath(pathname: string): boolean {
  return pathname === HOME_VARIANT_PREFIX || pathname.startsWith(`${HOME_VARIANT_PREFIX}/`)
}

function rewriteToVariant(request: NextRequest, variant: string): NextResponse {
  const url = request.nextUrl.clone()
  url.pathname = `${HOME_VARIANT_PREFIX}/${variant}`
  return NextResponse.rewrite(url)
}

// ── Markdown representation ─────────────────────────────────────────────────
// Every page is also available as Markdown, two ways:
//
//   GET /privacy-policy.md
//   GET /privacy-policy      Accept: text/markdown
//
// Both rewrite to /api/md/<path>, so the Markdown view is an implementation
// detail rather than a second set of public URLs competing for canonicalisation.
// A rewrite, not a redirect: the URL the consumer asked for is the URL it keeps.
const MD_SUFFIX = '.md'
const MD_HANDLER = '/api/md'

/** Does this client explicitly prefer Markdown over HTML? */
function wantsMarkdown(request: NextRequest): boolean {
  const accept = request.headers.get('accept') ?? ''
  if (!/text\/markdown/i.test(accept)) return false
  // A browser sends `text/html,...,*/*` — the wildcard must not count as a
  // request for Markdown, so HTML winning anywhere in the header disqualifies.
  return !/text\/html/i.test(accept)
}

function handleMarkdown(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl

  // Never negotiate away from the API or Next internals — those already speak
  // their own content types, and /api/md would rewrite onto itself.
  if (pathname.startsWith('/api/') || pathname.startsWith('/_next/')) return null

  // `/` becomes `/api/md` with no trailing segment, which is why the handler is
  // an optional catch-all — the homepage has a Markdown view too.
  const toHandler = (path: string) => `${MD_HANDLER}${path.replace(/\/+$/, '')}`

  if (pathname.endsWith(MD_SUFFIX)) {
    return NextResponse.rewrite(
      new URL(toHandler(pathname.slice(0, -MD_SUFFIX.length)), request.url),
    )
  }

  if (wantsMarkdown(request)) {
    return NextResponse.rewrite(new URL(toHandler(pathname), request.url))
  }

  return null
}

/**
 * Turn a missing WordPress path into a real 404 before anything streams.
 *
 * Scope is deliberately narrow — only paths that would fall through to the
 * catch-all. Native routes, the API, Next internals and the Markdown handler
 * all own their own responses and must not be second-guessed here.
 *
 * `wpPathMayExist` fails open, so a backend blip degrades this to the previous
 * behaviour (a noindex'd Not Found page with a 200) rather than to a site that
 * 404s everything.
 */
async function handleMissingWpPath(
  request: NextRequest,
  event: NextFetchEvent,
): Promise<NextResponse | null> {
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/api/') || pathname.startsWith('/_next/')) return null

  // Strip the Markdown suffix first: /foo.md exists exactly when /foo does.
  const target = pathname.endsWith(MD_SUFFIX)
    ? pathname.slice(0, -MD_SUFFIX.length) || '/'
    : pathname

  // /blogs/{slug} is a native route, so the WordPress list can't answer for it
  // — it has its own list and its own check.
  const blogPath = await handleBlogPath(request, target, event)
  if (blogPath !== undefined) return blogPath

  const listPage = await handleBlogListPage(request, target, event)
  if (listPage !== undefined) return listPage

  if (isNativePath(target)) return null
  if (await wpPathMayExist(target, (p) => event.waitUntil(p))) return null

  return notFoundRewrite(request)
}

/**
 * The old /blogs list (backend posts only) is now the merged list at
 * /shipping-containers-blogs/: a 301, its search, sort and page carried over
 * (lib/blogIndex.ts). Articles under /blogs/<slug> are not touched.
 */
function handleOldBlogsList(request: NextRequest): NextResponse | null {
  const { pathname, searchParams } = request.nextUrl
  if (withoutTrailingSlash(pathname) !== ROUTES.BLOGS) return null
  return NextResponse.redirect(new URL(oldBlogsListTarget(searchParams), request.url), 301)
}

/**
 * Verdict for a numbered page of the blog listing, `/shipping-containers-blogs/N`.
 *
 * The list is the WordPress archive plus the backend's posts, so its last page
 * moves as posts are published. The route renders inside a Suspense boundary,
 * too late to set a 404, so a number past the end is answered here. The
 * bound counts every backend post as new (some replace an archive entry), so
 * it can only allow a page too many, never refuse a real one; with no healthy
 * backend list, it allows. `undefined`: not a numbered listing page.
 */
async function handleBlogListPage(
  request: NextRequest,
  pathname: string,
  event: NextFetchEvent,
): Promise<NextResponse | null | undefined> {
  const clean = withoutTrailingSlash(pathname)
  if (!BLOG_LIST_PAGE_PATH.test(clean)) return undefined

  const page = Number(clean.slice(clean.lastIndexOf('/') + 1))
  if (page <= WP_BLOG_LIST_PAGE_COUNT) return null

  const backendPosts = await blogPostCount((p) => event.waitUntil(p))
  if (backendPosts === null) return null
  const lastPage = Math.ceil((WP_BLOG_LIST_POST_COUNT + backendPosts) / WP_BLOG_LIST_PER_PAGE)
  return page <= lastPage ? null : notFoundRewrite(request)
}

/**
 * Verdict for a path under `/blogs/`.
 *
 * `undefined` means "not mine, keep checking"; `null` means "let it through";
 * a response means 404. Three states rather than two because this handler sits
 * in the middle of a chain and "no opinion" is different from "allow".
 */
async function handleBlogPath(
  request: NextRequest,
  pathname: string,
  event: NextFetchEvent,
): Promise<NextResponse | null | undefined> {
  const prefix = `${ROUTES.BLOGS}/`
  if (!pathname.startsWith(prefix)) return undefined

  const rest = pathname.slice(prefix.length).replace(/\/+$/, '')

  // `/blogs/` — a trailing slash on the index. Next normalises it; not ours.
  if (!rest) return null

  // Deeper than one segment: no route file matches, so this is a certain 404
  // and needs no list to decide.
  if (rest.includes('/')) return notFoundRewrite(request)

  let slug: string
  try {
    slug = decodeURIComponent(rest)
  } catch {
    // Malformed percent-encoding can't name a real post, but let the route
    // answer for it rather than guessing here.
    return null
  }

  return (await blogSlugMayExist(slug, (p) => event.waitUntil(p))) ? null : notFoundRewrite(request)
}

/**
 * Rewrite rather than a bare body, so the visitor gets the app's real not-found
 * page (chrome, styling, navigation) with an honest status.
 */
function notFoundRewrite(request: NextRequest): NextResponse {
  return NextResponse.rewrite(new URL('/_not-found', request.url), { status: 404 })
}

function handleMaintenance(request: NextRequest): NextResponse | null {
  const { pathname, searchParams } = request.nextUrl

  // Let anyone with the token set the bypass cookie and continue. Done first so
  // it works even while the wall is up.
  if (BYPASS_TOKEN && searchParams.get(BYPASS_COOKIE) === BYPASS_TOKEN) {
    const res = NextResponse.redirect(new URL(pathname, request.url))
    res.cookies.set(BYPASS_COOKIE, BYPASS_TOKEN, {
      maxAge: COOKIE_MAX_AGE,
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
    })
    return res
  }

  const hasBypass = BYPASS_TOKEN && request.cookies.get(BYPASS_COOKIE)?.value === BYPASS_TOKEN
  if (hasBypass) return null // let it through untouched

  // Compared without a trailing slash: pages are served at `/maintenance-control/`.
  const path = withoutTrailingSlash(pathname)

  // Avoid rewriting the maintenance page onto itself (would loop).
  if (path === MAINTENANCE_PATH) return null

  // The toggle route and its browser control page must never be walled —
  // otherwise turning the wall ON locks you out of turning it back OFF.
  if (path === '/api/maintenance' || path === '/maintenance-control') return null

  // The Docker health check: the wall is the app working, not a dead container.
  if (path === ROUTES.PROXY_HEALTH) return null

  // API clients expect JSON, not an HTML page — answer them with a 503 JSON
  // body rather than rewriting the route to the maintenance markup.
  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      { error: 'Service temporarily unavailable for maintenance.' },
      { status: 503, headers: { 'Retry-After': RETRY_AFTER, 'Cache-Control': 'no-store' } },
    )
  }

  // Serve the maintenance page in place, keeping the original URL, with a 503
  // so search engines treat it as temporary. `status` is honoured because
  // MiddlewareResponseInit extends ResponseInit.
  return NextResponse.rewrite(new URL(MAINTENANCE_PATH, request.url), {
    status: 503,
    headers: { 'Retry-After': RETRY_AFTER, 'Cache-Control': 'no-store' },
  })
}

function handleAbTest(request: NextRequest): NextResponse {
  // Preview: /?version=2 shows that variant to anyone, the live site included,
  // so the client can see each design on demand. Without it there is no way to
  // see the other two — assignment is random on first visit and then pinned
  // for 30 days.
  //
  // It cannot skew the test or hand a crawler a second homepage:
  // - the cookie is not touched, so a preview never changes enrolment;
  // - the page's own analytics (HomeVariantTracker, the ossHomeVariant /
  //   dataLayer tag) see `version=` in the URL and record nothing;
  // - the response says noindex, and the page's canonical is `/` anyway.
  const forced = request.nextUrl.searchParams.get(HOME_PREVIEW_PARAM)
  if (forced && VARIANTS.includes(forced)) {
    const response = rewriteToVariant(request, forced)
    response.headers.set('X-Robots-Tag', 'noindex')
    return response
  }

  const existing = request.cookies.get(VARIANT_COOKIE)?.value
  const variant =
    existing && VARIANTS.includes(existing)
      ? existing
      : VARIANTS[Math.floor(Math.random() * VARIANTS.length)]

  const response = rewriteToVariant(request, variant)

  if (!existing) {
    response.cookies.set(VARIANT_COOKIE, variant, {
      maxAge: COOKIE_MAX_AGE,
      path: '/',
      sameSite: 'lax',
    })
  }

  return response
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  // ── Admin gate ────────────────────────────────────────────────────────────
  // The admin layout refuses to render on its own, and each Server Action
  // re-checks; this is the outermost of those three layers, so an admin URL
  // never reaches the app at all without a session. Checked before maintenance
  // so the result is the same either way — a plain 404, with nothing that hints
  // the route exists, whether the visitor is a stranger or a signed-in customer
  // who simply isn't on the allowlist.
  if (isAdminPath(request.nextUrl.pathname) && !(await hasAdminSession(request))) {
    return new NextResponse(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }

  // The prebuilt home variants exist only behind the rewrite of `/`.
  if (isHomeVariantPath(request.nextUrl.pathname)) return notFoundRewrite(request)

  // The admin's redirects (Admin → Redirects) come first among the redirects,
  // so the admin can move any page they cover, and before the slash redirect,
  // so an old address costs one hop, not two.
  const toAdminTarget = await handleAdminRedirect(request, event)
  if (toAdminTarget) {
    await logAgent(request, toAdminTarget.status)
    return toAdminTarget
  }

  // The old /blogs list: one hop to the merged list, before the slash redirect
  // would add a second.
  const toBlogList = handleOldBlogsList(request)
  if (toBlogList) {
    await logAgent(request, 301)
    return toBlogList
  }

  // /get shows only its own pages (get.onsitestorage.com): any other address
  // under it goes to /get/ (query kept, e.g. an ad's gclid), in one hop.
  const getTarget = getUnknownChildTarget(request.nextUrl.pathname)
  if (getTarget && (request.method === 'GET' || request.method === 'HEAD')) {
    return NextResponse.redirect(new URL(`${getTarget}${request.nextUrl.search}`, request.url), 307)
  }

  // An old city URL goes straight to its /all-city/ page (already slashed),
  // not first to its own slashed form and then on: one hop, not two.
  if (needsTrailingSlash(request.nextUrl.pathname)) {
    const toAllCityFirst = await handleAllCityOldUrl(request, event)
    if (toAllCityFirst) {
      await logAgent(request, 301)
      return toAllCityFirst
    }
  }

  // Before everything else that answers a page, so each page has one address
  // (maintenance included: the wall then shows at the slashed address).
  const toSlashed = handleTrailingSlash(request)
  if (toSlashed) return toSlashed

  if (await isMaintenanceMode(Date.now(), (p) => event.waitUntil(p))) {
    const maintenance = handleMaintenance(request)
    if (maintenance) return maintenance
    // bypass holder — fall through to normal handling below
  }

  const toAccountOrders = handleOrderStatusWhileLoggedIn(request)
  if (toAccountOrders) return toAccountOrders

  // Before the WordPress 404 check: an old URL keeps redirecting even after
  // its WordPress page is gone from the backend.
  const toAllCity = await handleAllCityOldUrl(request, event)
  if (toAllCity) {
    await logAgent(request, 301)
    return toAllCity
  }

  // Real 404s for missing WordPress paths. Must happen here, before anything
  // streams: once the catch-all's Suspense boundary flushes, the status line is
  // already sent and notFound() can only change the body. See lib/wpPaths.ts.
  const notFoundResponse = await handleMissingWpPath(request, event)
  if (notFoundResponse) {
    await logAgent(request, 404)
    return notFoundResponse
  }

  // After maintenance (a walled site must not serve content as Markdown either)
  // and before the A/B branch, so `/?...` with Accept: text/markdown gets the
  // Markdown homepage rather than being handed a Hero variant it can't render.
  const markdown = handleMarkdown(request)
  if (markdown) return markdown

  // Logged last, so the status recorded is the one actually returned. Only
  // known agents cost anything here — see lib/agentLog.ts.
  await logAgent(request, 200)

  // A/B assignment only concerns the homepage.
  if (request.nextUrl.pathname === '/') return handleAbTest(request)

  return NextResponse.next()
}

/**
 * May this request see the admin section?
 *
 * Open on a local dev box; everywhere else it takes the signed cookie that
 * /api/auth/login issues to allowlisted accounts. No network call and no
 * session-token decoding — just one HMAC verification, and only on /admin
 * paths, so ordinary traffic pays nothing for this.
 */
async function hasAdminSession(request: NextRequest): Promise<boolean> {
  if (isAdminOpenEnv()) return true

  const token = request.cookies.get(ADMIN_COOKIE)?.value
  return (await verifyAdminToken(token)) !== null
}

/**
 * Record a request if it came from a crawler we track.
 *
 * Awaited rather than fired-and-forgotten: an un-awaited promise in a proxy can
 * be killed when the response is returned, which would make the counters
 * silently lossy — and a metric you can't trust is worse than no metric. The
 * cost lands only on identified agents, never on human traffic.
 */
async function logAgent(request: NextRequest, status: number): Promise<void> {
  const userAgent = request.headers.get('user-agent')
  if (!userAgent) return
  await recordAgentHit(userAgent, redactSecretPath(request.nextUrl.pathname), status)
}

/**
 * The path as it may be stored. Order-status links carry the order's uuid, and a
 * link-preview bot opening a shared link would otherwise write it into the
 * agent log, where anyone with admin access can read it.
 */
function redactSecretPath(pathname: string): string {
  return pathname.startsWith(`${ROUTES.ORDER_STATUS}/`) ? `${ROUTES.ORDER_STATUS}/[order_uuid]` : pathname
}

/**
 * An old address on the list edited in Admin → Redirects answers its redirect
 * (301 or 302) to the page or site it names, the query string kept (ad and
 * email tags). Only a page load (GET or HEAD): a form post to an old address
 * is left alone rather than turned into a GET. The list is read through
 * lib/redirectRules.ts, one Redis read a minute per instance, and every row
 * was checked (lib/redirects.ts) before it got there.
 *
 * A 301 is cached for an hour in browsers and the CDN, not forever (a browser
 * keeps a bare 301 indefinitely), so a wrong row can be taken back. A 302 is
 * not cached at all.
 */
async function handleAdminRedirect(request: NextRequest, event: NextFetchEvent): Promise<NextResponse | null> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null
  const { pathname } = request.nextUrl
  if (pathname.endsWith(MD_SUFFIX)) return null
  const rule = await redirectFor(pathname, Date.now(), (p) => event.waitUntil(p))
  if (!rule) return null
  const location = redirectLocation(rule, new URL(request.url))
  if (!location) return null
  const response = NextResponse.redirect(location, rule.status)
  response.headers.set('Cache-Control', rule.status === 301 ? 'public, max-age=3600, s-maxage=3600' : 'no-store')
  return response
}

/**
 * An old city page outside /all-city/ (a WordPress "Location Popular City"
 * page, say) answers a 301 to its /all-city/ page, from the list edited in
 * Admin → All City Pages → Old URL redirects. Here rather than in a route, so
 * it is a real 301 before anything streams. The query string is kept (ad and
 * email tags). Native routes never reach the lookup: the list cannot hold
 * them, and they need no Redis read.
 */
async function handleAllCityOldUrl(request: NextRequest, event: NextFetchEvent): Promise<NextResponse | null> {
  const { pathname, search } = request.nextUrl
  if (isNativePath(pathname) || pathname.endsWith(MD_SUFFIX)) return null
  const slug = await allCityOldUrlTarget(pathname, Date.now(), (p) => event.waitUntil(p))
  if (!slug) return null
  const response = NextResponse.redirect(new URL(`${ROUTES.ALL_CITY(slug)}${search}`, request.url), 301)
  // An hour, browser and CDN: the list can change in the admin.
  response.headers.set('Cache-Control', 'public, max-age=3600, s-maxage=3600')
  return response
}

/**
 * Customers who are logged in see their orders in their account, not on a
 * guest order link.
 *
 * Reads the `isLoggedIn` cookie, which anyone can set — fine here, because
 * this grants nothing: it only sends the visitor to a page that does its own
 * authentication. Faking the cookie just moves you away from the guest page.
 * Done here rather than in the page so the order is never looked up, and the
 * redirect is a real 307 rather than one issued mid-stream.
 *
 * The demo link is exempt, so it can be shown from a logged-in browser.
 */
function handleOrderStatusWhileLoggedIn(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl
  if (!pathname.startsWith(`${ROUTES.ORDER_STATUS}/`)) return null
  if (withoutTrailingSlash(pathname) === `${ROUTES.ORDER_STATUS}/${ORDER_STATUS_DEMO_ID}`) return null
  if (request.cookies.get('isLoggedIn')?.value !== 'true') return null

  const response = NextResponse.redirect(new URL(ROUTES.ACCOUNT.ORDERS, request.url))
  response.headers.set('Referrer-Policy', 'no-referrer')
  response.headers.set('Cache-Control', 'no-store')
  return response
}

// Broadened from just '/' so the maintenance wall can gate every route. Excludes
// Next internals and common static assets, so CSS/JS/images/favicon still load
// on the maintenance page itself and aren't needlessly walled.
//
// Every static extension served from public/ has to be listed here. Anything
// missing is treated as a page path, and since it is not a native route and
// the backend has never heard of it, the proxy 404s it — which is exactly what
// happened to the resource PDFs, and to /llms.txt before them. Add the
// extension when a new kind of asset lands in public/.
//
// Router prefetches skip the proxy: they need neither the maintenance wall, the
// WordPress 404 check nor agent logging, because the navigation that follows a
// click still comes through here. So do the high-volume, read-only browser APIs
// listed below; cart, checkout, auth, agent, MCP and maintenance APIs keep it.
// /api/health skips it too: it must stay cheap, and it must answer 200 during
// maintenance, or the load balancer would pull every container off the wall.
// /api/proxy-health does not skip it, on purpose: it is the Docker health
// check, so a proxy that hangs shows as an unhealthy container.
// Values must be literals — the matcher is read at build time.
export const config = {
  matcher: [
    // `/` always runs, prefetches included: the A/B variant is decided here.
    { source: '/' },
    // So does the admin gate. The prefetch header is just a request header, so
    // skipping on it would let anyone step around this layer.
    { source: '/admin' },
    { source: '/admin/:path*' },
    {
      source:
        '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|api/(?:health|search|shipping-containers|reviews/list|chat/availability|chat/products|geoapify|products/by-skus|products/by-ids|delivery-rates|cart-notice|live-chat)(?:/|$)|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|pdf|mp4|webm)$).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
