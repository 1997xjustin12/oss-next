// Typed path constants for this app's own in-scope routes (Home, PLP, PDP,
// Cart, Checkout, My Account + subpages) — see AGENTS.md's own "Navigation"
// rule. Deliberately does NOT cover WordPress-owned content pages (Locations,
// Privacy, Terms, the quote landing page, the Navbar's mega-menu, etc.) —
// this app doesn't own those slugs, WordPress does, so encoding them here
// would misrepresent who's responsible for keeping them correct.

import { LOCATION_PAGE_SLUGS } from '@/lib/data/locationPageSlugs'

export const ROUTES = {
  HOME: '/',
  PLP: '/sale-shipping-containers',
  PLP_ACCESSORIES: '/sale-shipping-containers?ptype=accessories',
  /** The accessories page, native since 2026-10-26 (was a WordPress page). */
  ACCESSORY_PRODUCTS: '/shipping-container-accessory-products',
  /** The rent-to-own page, native since 2026-10-27 (was a WordPress page). */
  RENT_TO_OWN: '/shipping-container-rent-to-own-financing',
  /** TEMPORARY (2026-12-10): the pre-redesign rent-to-own page, noindex, for reference while the new one is built. Remove with its folder. */
  RENT_TO_OWN_OLD: '/shipping-container-rent-to-own-financing-old',
  /** The rent-to-own application form (new 2026-12-03). */
  RTO_APPLICATION: '/rent-to-own-application',
  /** The rent-to-own agreement form and the page it goes to, native since 2026-12-03 (were WordPress pages). */
  RTO_AGREEMENT: '/rent-to-own-agreement',
  RTO_ACCEPT: '/rent-to-own-accept',
  /** The sales tax exemption request, native since 2026-11-05 (was a WordPress page). */
  TAX_EXEMPTION: '/sales-tax-exemption-request',
  /** The refrigerated container page, native since 2026-11-06 (was a WordPress page). */
  REEFER: '/reefer-refrigerated-container',
  /** Four content pages, native since 2026-11-06 (were WordPress pages). */
  CONTAINER_TYPES: '/types-of-shipping-containers',
  CONTAINER_CONDITIONS: '/shipping-container-conditions',
  SPECIAL_PROMOTIONS: '/special-promotions',
  WHY_ONSITE: '/why-onsite-storage',
  /** Native since 2026-11-06: missing from the backend's import, so they 404'd. */
  REFURBISHED_CONTAINERS: '/refurbished-shipping-container',
  CARGO_WORTHY_CONTAINERS: '/cargo-worthy-shipping-container',
  /** A WordPress blog post at the root, kept at its URL as a fixed article. */
  CONTAINER_DIMENSIONS: '/shipping-container-dimensions',
  /** Two more WordPress posts at the root the backend never imported (404'd), fixed articles since 2026-11-11. */
  CONTAINER_OFFICE: '/shipping-container-office',
  CONTAINER_RESTAURANT: '/shipping-container-restaurant',
  /** The FAQ page, native since 2026-11-06 (was a WordPress page). */
  FAQS: '/shipping-container-faqs',
  /** The quote request form, native since 2026-12-03 (was a WordPress page). */
  QUOTE_REQUEST: '/shipping-container-quote',
  /** Where the quote request form goes after it is sent (was WordPress's). */
  THANK_YOU: '/thank-you',
  /** The buy and rental landing pages, native since 2026-11-06 (were WordPress pages). */
  FOR_SALE: '/shipping-containers-for-sale',
  RENTAL: '/shipping-container-rental',
  /** The ChatGPT product feed (Parquet), for OpenAI's hosted-URL option. */
  FEED_CHATGPT: '/api/feeds/chatgpt.parquet',
  /** Health check (app/api/health/route.ts). Add `?checks` for Redis and Elasticsearch. */
  HEALTH: '/api/health',
  HEALTH_CHECKS: '/api/health?checks',
  /** Where Zoho sends a visitor after that form (TAX_EXEMPTION_FORM.hidden.returnURL). */
  TAX_EXEMPTION_THANK_YOU: '/sales-tax-exemption-request-thank-you',
  // The four builders below return the public form, with its trailing slash
  // (lib/trailingSlash.ts), so links need no redirect. Plain constants stay
  // without one: code compares and prefixes them; the proxy adds the slash on
  // a page load.
  PRODUCT: (handle: string) => `/product/${handle}/`,
  BLOGS: '/blogs',
  /**
   * The blog listing, on WordPress's URL: every post, old (the WordPress
   * archive) and new (the backend), one list (docs/reference/blog-list-merge.md).
   * Page 1 has no number; /2/ … /N/ follow, N growing with new posts.
   */
  WP_BLOG_LIST: '/shipping-containers-blogs',
  WP_BLOG_LIST_PAGE: (page: number) => (page <= 1 ? '/shipping-containers-blogs/' : `/shipping-containers-blogs/${page}/`),
  /**
   * The listing's search, filters and sort: `?q=…&topic=…&sort=…&page=N`. Its
   * own route, noindex, so the listing pages above stay fully static.
   */
  BLOG_SEARCH: '/shipping-containers-blogs/search',
  AGENTS: '/agents',
  BLOG: (slug: string) => `/blogs/${slug}/`,
  CART: '/cart',
  CHECKOUT: '/checkout',
  /**
   * The depot index. This app's page as of 2026-10-13 — the cities beneath it
   * are still WordPress's, which is why it is in NATIVE_EXACT_PATHS below and
   * not in NATIVE_ROUTE_SEGMENTS.
   */
  WHERE_TO_BUY: '/where-to-buy-shipping-containers',
  /** WordPress's "Cities" pages (8,541), native at the same paths (docs/reference/all-city-pages.md). */
  ALL_CITY: (slug: string) => `/all-city/${slug}/`,
  /** The index of those pages, by state (native; WordPress had none and sent it to the homepage). */
  ALL_CITY_INDEX: '/all-city',
  WISHLIST: '/wishlist',
  /** Quotes this browser has saved from a product page. */
  SAVED_QUOTES: '/saved-quotes',
  /**
   * The delivery-quote flow. Step 3 captures contact details, step 4 shows the
   * quote those details bought. Steps 1 and 2 are the product page and its ZIP
   * field — real pages, just not ones this flow owns.
   */
  DELIVERY_QUOTE: '/get-exact-delivery-quote',
  DELIVERY_QUOTE_REVIEW: '/get-exact-delivery-quote/review',
  /**
   * The quote flow, carrying what the product page already knows.
   *
   * Built here rather than at the call site because the page reads these
   * parameters server-side, and a typo in one is invisible: the page still
   * renders, just describing a container nobody chose. Empty values are dropped
   * rather than sent as blanks.
   */
  DELIVERY_QUOTE_FOR: (params: { handle?: string; zip?: string; qty?: number }) => {
    const query = new URLSearchParams()
    if (params.handle) query.set('handle', params.handle)
    if (params.zip) query.set('zip', params.zip)
    if (params.qty && params.qty > 1) query.set('qty', String(params.qty))
    const search = query.toString()
    return search ? `/get-exact-delivery-quote?${search}` : '/get-exact-delivery-quote'
  },
  SITEMAP: '/sitemap.xml',
  /**
   * One order's status page, `/order-status/<order_uuid>`. Reached through the
   * links in the order emails; the uuid comes from the backend with the order.
   * The bare path is the canonical URL, so the uuid never lands in metadata.
   */
  ORDER_STATUS: '/order-status',
  ACCOUNT: {
    ROOT: '/my-account',
    ORDERS: '/my-account/orders',
    NEWSLETTER: '/my-account/newsletter',
    EDIT_ACCOUNT: '/my-account/edit-account',
    EDIT_ADDRESS: '/my-account/edit-address',
    DOWNLOADS: '/my-account/downloads',
    PAYMENT_METHODS: '/my-account/payment-methods',
    LOGOUT: '/my-account/logout',
    LOST_PASSWORD: '/my-account/lost-password',
    RESET_PASSWORD: '/my-account/reset-password',
  },
} as const

/**
 * URL first segments this app owns. Everything else belongs to the WordPress
 * catch-all at `app/(market)/[...slug]/page.tsx`.
 *
 * One list, three consumers, and they must agree:
 *
 *   - the catch-all, which 404s these rather than forwarding them to the pages
 *     API (guarding partial matches like "/product" with no handle);
 *   - `app/sitemap.ts`, which drops backend content-page rows whose path
 *     collides with a native route — the catch-all would 404 them, so listing
 *     them in the sitemap advertises dead URLs;
 *   - the Markdown routes, which must not claim `/cart.md`.
 *
 * Previously this lived as two hand-maintained copies that had already drifted
 * (the sitemap's copy omitted the operational routes). A third copy was one
 * feature away.
 */
/**
 * GBP location pages that are live as native routes (app/(gbp)/<slug>/). Their
 * content is lib/data/gbpPages.ts; add a slug here when its route folder
 * exists, and WordPress stops serving that page. The rest are still WordPress.
 * Reference: docs/reference/gbp-subdomain-pages.md
 */
export const GBP_ROUTE_SEGMENTS = [
  'shipping-containers-for-sale-in-san-diego-ca',
  'shipping-containers-for-sale-in-phoenix-az',
  'shipping-containers-for-sale-in-houston-tx',
  'shipping-containers-for-sale-in-wildomar-ca',
  'shipping-containers-for-sale-in-newark-nj',
  'shipping-containers-for-sale-in-los-angeles-ca',
  'shipping-containers-for-sale-in-temecula-ca',
  'shipping-containers-for-sale-in-las-vegas-nv',
  'shipping-containers-for-sale-in-oakland-ca',
  'shipping-containers-for-sale-in-miami-fl',
  'shipping-containers-for-sale-in-chicago-il',
  // The national page: the GBP template with no single location (2026-11-25).
  'get',
] as const

/**
 * The policy pages under /get (app/(gbp)/get/<segment>/, 2026-12-08): the
 * storefront's policy content (the pages API page `source`) inside the
 * national page's header and footer, so a visitor from an ad reads them
 * without leaving the Landing template's frame. The Landing footer links here.
 */
export const GET_POLICY_PAGES = {
  privacy: { segment: 'privacy-policy', source: 'privacy-policy', label: 'Privacy Policy' },
  terms: { segment: 'terms-and-conditions', source: 'terms-and-conditions', label: 'Terms And Conditions' },
  shipping: { segment: 'shipping-policy', source: 'shipping-policy', label: 'Shipping Policy' },
} as const

export type GetPolicyKey = keyof typeof GET_POLICY_PAGES

/** `/get/privacy-policy/`, with the trailing slash (no redirect). */
export const GET_POLICY_PATH = (key: GetPolicyKey) => `/get/${GET_POLICY_PAGES[key].segment}/`

/**
 * Where an address under /get that is not one of its pages goes: `/get/`
 * (2026-12-08). get.onsitestorage.com shows only /get and its pages, so a
 * mistyped or main-site address lands on the ad page instead of a storefront
 * "Page Not Found". Null for /get itself, its pages, and anything outside /get.
 */
export function getUnknownChildTarget(pathname: string): string | null {
  if (!pathname.startsWith('/get/')) return null
  const rest = pathname.slice('/get/'.length).replace(/\/+$/, '')
  if (rest === '') return null
  const known = Object.values(GET_POLICY_PAGES).some((p) => p.segment === rest)
  return known ? null : '/get/'
}

export const NATIVE_ROUTE_SEGMENTS = [
  // GBP location pages, migrated from WordPress one at a time.
  ...GBP_ROUTE_SEGMENTS,
  'product',
  'blogs',
  'cart',
  'checkout',
  'wishlist',
  'saved-quotes',
  'get-exact-delivery-quote',
  'my-account',
  'sale-shipping-containers',
  'agents',
  'order-status',
  // Migrated from WordPress; nothing of WordPress's lives beneath them.
  'shipping-container-accessory-products',
  'shipping-container-rent-to-own-financing',
  // TEMPORARY: the pre-redesign copy (ROUTES.RENT_TO_OWN_OLD).
  'shipping-container-rent-to-own-financing-old',
  'rent-to-own-application',
  'rent-to-own-agreement',
  'rent-to-own-accept',
  'sales-tax-exemption-request',
  'sales-tax-exemption-request-thank-you',
  'shipping-container-quote',
  'thank-you',
  'reefer-refrigerated-container',
  'types-of-shipping-containers',
  'shipping-container-conditions',
  'special-promotions',
  'why-onsite-storage',
  'refurbished-shipping-container',
  'cargo-worthy-shipping-container',
  'shipping-container-dimensions',
  'shipping-container-office',
  'shipping-container-restaurant',
  'shipping-container-faqs',
  'shipping-containers-for-sale',
  'shipping-container-rental',
  // WordPress's "Cities" pages: every /all-city/ URL is this app's; an unknown
  // or hidden slug 404s in the route itself (app/(market)/all-city/[slug]).
  'all-city',
  // Operational and internal routes. Not reachable as WordPress content, but
  // listed so a stray backend row can never claim one of them.
  'maintenance',
  'maintenance-control',
  'admin',
  // The GBP screens' draft preview (app/(gbp)/admin-preview), gated like /admin.
  'admin-preview',
  'api',
  // The prebuilt homepage A/B variants, reached only through the proxy's
  // rewrite of `/` (and 404 when requested directly).
  'home-variant',
  // Machine-readable file routes. These MUST be here: the proxy 404s any
  // non-native path missing from the backend's page list, and these are served
  // by route handlers that list knows nothing about. Omitting them 404'd
  // /llms.txt and /llms-full.txt outright. (/robots.txt and /sitemap.xml only
  // escaped because the proxy matcher already excludes them.)
  'llms.txt',
  'llms-full.txt',
  'robots.txt',
  'sitemap.xml',
] as const

/**
 * Does this path's first segment belong to a native route?
 *
 * The bare root (`/`) counts as native — the homepage is `(home)/page.tsx`, and
 * the catch-all is a REQUIRED `[...slug]` precisely so it never matches it.
 */
/**
 * Native routes whose path is native but whose CHILDREN are not.
 *
 * `/where-to-buy-shipping-containers` is this app's page; every city under it
 * — `/where-to-buy-shipping-containers/atlanta-ga` and 57 others — is still
 * WordPress's. Putting the segment in the list above would make the whole
 * subtree native, which costs the real 404 those city pages get today when one
 * is missing: the proxy would stop checking them against the backend's page
 * list and a dead city URL would soft-404 instead.
 *
 * Matched on the exact path so the parent is served by us and the children
 * keep falling through to the catch-all, and their 404s keep working.
 */
const NATIVE_EXACT_PATHS: readonly string[] = [
  ROUTES.WHERE_TO_BUY,
  // The location pages that are native so far (lib/data/locationPages.ts).
  // Each is claimed by its exact path, so the cities not yet native keep their
  // backend check and their real 404.
  ...LOCATION_PAGE_SLUGS.map((slug) => `${ROUTES.WHERE_TO_BUY}/${slug}`),
  // The blog listing and its search. Its numbered pages match
  // BLOG_LIST_PAGE_PATH below; the proxy 404s a number past the end.
  ROUTES.WP_BLOG_LIST,
  ROUTES.BLOG_SEARCH,
]

/**
 * A numbered page of the blog listing, `/shipping-containers-blogs/2` on. Their
 * count grows with new posts, so they are claimed by pattern, not one by one.
 * No "1" (page 1 has no number) and no leading zeros: one URL per page.
 */
export const BLOG_LIST_PAGE_PATH = /^\/shipping-containers-blogs\/([2-9]|[1-9]\d+)$/

export function isNativePath(path: string): boolean {
  const clean = path.replace(/[?#].*$/, '').replace(/\/+$/, '') || '/'
  if (NATIVE_EXACT_PATHS.includes(clean)) return true
  if (BLOG_LIST_PAGE_PATH.test(clean)) return true

  const first = path.replace(/^\/+/, '').split(/[/?#]/)[0]
  if (first === '') return true
  if ((NATIVE_ROUTE_SEGMENTS as readonly string[]).includes(first)) return true

  // A dotted first segment is a file route (llms.txt, favicon.ico, an
  // opensearch.xml we haven't written yet), never a WordPress content slug.
  // Belt to the explicit list above: the cost of being wrong here is only that
  // a path skips the proxy's early 404 and falls back to the previous
  // behaviour, whereas the cost of the reverse is a live route returning 404.
  return first.includes('.')
}
