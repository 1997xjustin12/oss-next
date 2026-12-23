export const CACHE_TAGS = {
  /** Global tag — revalidating this single tag busts the entire store cache. */
  ALL:        'store',
  PRODUCTS:   'products',
  SEARCH:     'search',   // Elasticsearch PLP results
  CATEGORIES: 'categories',
  HOMEPAGE:   'homepage',
  PAGES:      'pages',    // Converted WordPress pages from the Django pages API
  SEO:        'seo',      // Per-page SEO overrides from the admin Page Configurator
  CONTENT:    'content',  // Visible on-page copy from the admin Content Editor
  GBP:        'gbp',      // GBP location pages: their content, shared content and template
  LOCATION_PAGES: 'location-pages', // /where-to-buy-shipping-containers/[location]: template and records
  ALL_CITY:   'all-city', // /all-city/[slug]: template, depots, page records and each state's city lists
  RTO_PAGE:   'rto-page', // /shipping-container-rent-to-own-financing: its template (Admin → Rent-To-Own Page)
  RENTAL_PAGE: 'rental-page', // /shipping-container-rental: its template (Admin → Rental Page)
  RENTAL_TOP_BAR: 'rental-top-bar', // The rental page's top bar, read by the site layout (so on every page)
  FOR_SALE_PAGE: 'for-sale-page', // /shipping-containers-for-sale: its template (Admin → For-Sale Page)
  FOR_SALE_TOP_BAR: 'for-sale-top-bar', // The for-sale page's top bar, read by the site layout (so on every page)
  BLOG:       'blog',     // Blog posts from the Django blogs API
  ORDERS:     'orders',
  USERS:      'users',
  REVIEWS:    'reviews',
  SETTINGS:   'settings', // Runtime switches flipped from the admin screens
  PRICING:    'pricing',  // Delivery quotes (product page, quote page) and cart/checkout totals; the backend busts it when rates change
  AGENT_TRAFFIC: 'agent-traffic', // Admin crawler / MCP traffic report
  HOME_AB:    'home-ab',  // Admin homepage A/B report (lib/homeAbStore.ts)
  ZIP_STATS:  'zip-stats', // Admin zip insights report (lib/zipStatsStore.ts)
  DEPOTS:     'depots',   // Depot (store) list and records from the backend (services/depot.service.ts)
  QUOTES:     'quotes',   // Admin list of quote requests (leads)
  DELIVERED:  'delivered', // Recently Delivered Containers, from the backend (/api/delivered-containers/)
  PDP_MEDIA:  'pdp-media', // Shipping-container media overrides per spec stem (Admin → Container Media)
  REDIRECTS:  'redirects', // The published redirect list (Admin → Redirects), as the sitemap reads it; the proxy keeps its own one-minute copy
  ROBOTS:     'robots',   // robots.txt settings (Admin → Robots.txt)
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/**
 * What each tag covers, for the admin Cache screen.
 *
 * `lifetime` is the `cacheLife` profile the underlying functions use — it is
 * documentation, not configuration, so if you change a profile in a service,
 * change it here too. It exists because "purge the cache" is a frightening
 * button to press without knowing what it reaches or how long the data would
 * have lived anyway.
 *
 * Deliberately excludes ORDERS and USERS: they are per-visitor and per-request,
 * nothing an admin needs to flush by hand, and offering a button implies
 * otherwise.
 */
export type CacheTagInfo = {
  tag: CacheTag;
  label: string;
  description: string;
  /** The cacheLife profile behind this tag, and how long an entry survives. */
  lifetime: string;
};

export const PURGEABLE_CACHE_TAGS: readonly CacheTagInfo[] = [
  {
    tag: CACHE_TAGS.PAGES,
    label: 'Content Pages',
    description:
      'The ~1,700 WordPress-authored pages served through the catch-all route, plus their Markdown views.',
    lifetime: 'days — refreshed daily, kept a week',
  },
  {
    tag: CACHE_TAGS.PRODUCTS,
    label: 'Products',
    description: 'Product detail pages, accessory and sale listings, and the sitemap’s product entries.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
  {
    tag: CACHE_TAGS.SEARCH,
    label: 'Search & Listings',
    description: 'Elasticsearch results behind the product listing page and its filters.',
    lifetime: 'minutes — refreshed every minute, kept an hour',
  },
  {
    tag: CACHE_TAGS.BLOG,
    label: 'Blog',
    description: 'The blog index and every article, from the backend blogs API.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
  {
    tag: CACHE_TAGS.SEO,
    label: 'SEO Overrides',
    description: 'Per-page titles, meta and scripts set in the Page Configurator.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
  {
    tag: CACHE_TAGS.CONTENT,
    label: 'On-Page Copy',
    description: 'Headings and visible copy set in the Content Editor.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
  {
    tag: CACHE_TAGS.GBP,
    label: 'GBP Location Pages',
    description: 'The published content, shared content and template of all the GBP location pages. Publishing in the GBP screens already refreshes them; to refresh one location only, use "Purge this page" on its screen in GBP Pages.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
  {
    tag: CACHE_TAGS.LOCATION_PAGES,
    label: 'Location Pages',
    description: 'The template and records of the native /where-to-buy-shipping-containers/[location] pages.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
  {
    tag: CACHE_TAGS.ALL_CITY,
    label: 'All City Pages',
    description:
      'Every /all-city/ page (8,539): the template, depots, page edits and the city lists. Publishing in All City Pages already refreshes what changed; this rebuilds every one of them on its next visit.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
  {
    tag: CACHE_TAGS.RTO_PAGE,
    label: 'Rent-To-Own Page',
    description:
      'The rent-to-own page’s sections, their order, content and colours (Admin → Rent-To-Own Page). Publishing there already refreshes it; the prices and reviews on the page have their own caches.',
    lifetime: 'days',
  },
  {
    tag: CACHE_TAGS.RENTAL_PAGE,
    label: 'Rental Page',
    description:
      'The rental page’s sections, their order, content and colours (Admin → Rental Page). Publishing there already refreshes it; the prices and reviews on the page have their own caches.',
    lifetime: 'days',
  },
  {
    tag: CACHE_TAGS.RENTAL_TOP_BAR,
    label: 'Rental Page top bar',
    description:
      'The yellow bar above the menu on the rental page. The site layout reads it, so this refreshes every page in the background. Publishing in Admin → Rental Page already does it when the bar changed.',
    lifetime: 'days',
  },
  {
    tag: CACHE_TAGS.FOR_SALE_PAGE,
    label: 'For-Sale Page',
    description:
      'The for-sale page’s sections, their order, content and colours (Admin → For-Sale Page). Publishing there already refreshes it; the prices and reviews on the page have their own caches.',
    lifetime: 'days',
  },
  {
    tag: CACHE_TAGS.FOR_SALE_TOP_BAR,
    label: 'For-Sale Page top bar',
    description:
      'The yellow bar above the menu on the for-sale page. The site layout reads it, so this refreshes every page in the background. Publishing in Admin → For-Sale Page already does it when the bar changed.',
    lifetime: 'days',
  },
  {
    tag: CACHE_TAGS.HOMEPAGE,
    label: 'Homepage',
    description: 'Homepage-specific blocks.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
  {
    tag: CACHE_TAGS.SETTINGS,
    label: 'Store Settings',
    description:
      'The switches set from the admin screens: cart notice, product panel, chat regions and live chat pages. Saving a switch already refreshes it.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
  {
    tag: CACHE_TAGS.PRICING,
    label: 'Delivery Rates & Order Totals',
    description:
      'Every delivery figure: the product page, the quote page, the cart and checkout. Purge after changing prices or delivery rates on the backend (it can also do this itself). Place Order always re-prices fresh.',
    lifetime: '15 minutes (delivery rates), 20 minutes (order totals)',
  },
  {
    tag: CACHE_TAGS.AGENT_TRAFFIC,
    label: 'Agent Traffic Report',
    description: 'The crawler and MCP counts on the Agent Traffic screen. Past days are kept; today refreshes every few minutes.',
    lifetime: 'today: 5 minutes — past days: kept a week',
  },
  {
    tag: CACHE_TAGS.HOME_AB,
    label: 'Homepage A/B Report',
    description: 'The views, clicks and heatmaps on the Homepage A/B screen. Past days are kept; today refreshes every few minutes.',
    lifetime: 'today: 5 minutes — past days: kept a week',
  },
  {
    tag: CACHE_TAGS.ZIP_STATS,
    label: 'Zip Insights Report',
    description: 'The zip codes, states and charts on the Zip Insights screen. Past days are kept; today refreshes every few minutes.',
    lifetime: 'today: 5 minutes — past days: kept a week',
  },
  {
    tag: CACHE_TAGS.DEPOTS,
    label: 'Depots',
    description: 'The depot (store) list and records served by /api/depots. Purge after changing a depot in the backend.',
    lifetime: 'hours',
  },
  {
    tag: CACHE_TAGS.DELIVERED,
    label: 'Delivered Containers',
    description:
      'Recently Delivered Containers on the homepage and location pages: read from the backend (/api/delivered-containers/, managed in the backend admin). Purge to show a backend change now.',
    lifetime: 'hours',
  },
  {
    tag: CACHE_TAGS.REVIEWS,
    label: 'Reviews',
    description: 'Product review lists and rating summaries.',
    lifetime: 'hours — refreshed hourly, kept a day',
  },
];

/**
 * The cache lifetime for a Redis-backed read that failed and fell back.
 *
 * Every cached Redis reader catches its own errors and returns a safe default
 * (no SEO override, the modal, strict chat regions). Caching that default for
 * the normal "hours" would keep serving it long after Redis came back, so a
 * failed read is cached only briefly instead: retried after a minute.
 *
 * The same holds for backend and Elasticsearch reads whose failure looks like
 * "not found" (WordPress pages, products, blog posts): cached for days or hours,
 * one blip would 404 a real page until the entry expired.
 *
 * Why not throw so the error is never cached: a cached function that throws
 * during a build fails that page's prerender even when the caller catches it,
 * so an outage would block every deploy. And `expire` stays at five minutes
 * because anything shorter turns the read into a dynamic hole, which would
 * change how the page prerenders.
 */
export const OUTAGE_CACHE_LIFE = { stale: 60, revalidate: 60, expire: 300 } as const;

/**
 * Outage lifetime for Redis reads rendered into pages — page metadata, page
 * copy, the product panel switch.
 *
 * A page's shell lives only as long as the shortest cache life inside it, so
 * OUTAGE_CACHE_LIFE there would regenerate every page shell each minute while
 * Redis is down, each regeneration waiting on Redis again. This retries every
 * 15 minutes instead. Saving a setting in the admin still busts its tag at once.
 */
export const SHELL_OUTAGE_CACHE_LIFE = { stale: 300, revalidate: 900, expire: 3600 } as const;
