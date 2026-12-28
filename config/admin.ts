// Sidenav for the admin section. Add a section to its group in ADMIN_NAV and the
// nav picks it up — nothing else needs touching.
//
// `icon` is a key rather than a component so this stays a plain data module
// importable from both Server and Client Components.
//
// Everything sits under a real `/admin` segment rather than a `(admin)` route
// group. A route group would keep these URLs at the site root (/page-configurator),
// which reads like a storefront page and would force the production gate in
// lib/admin.ts to track one path per section instead of a single prefix.

export const ADMIN_ROUTES = {
  ROOT: '/admin',
  PAGE_CONFIGURATOR: '/admin/page-configurator',
  PAGE_CONFIGURATOR_EDIT: (id: string) => `/admin/page-configurator/${id}`,
  CONTENT_EDITOR: '/admin/content-editor',
  /** Old addresses and where they go now (lib/redirects.ts), answered by the proxy. */
  REDIRECTS: '/admin/redirects',
  /** Which crawlers may fetch what (lib/robots.ts), served at /robots.txt. */
  ROBOTS: '/admin/robots',
  CONTENT_EDITOR_EDIT: (id: string) => `/admin/content-editor/${id}`,
  AGENT_TRAFFIC: '/admin/agent-traffic',
  HOME_AB: '/admin/home-ab',
  ZIP_INSIGHTS: '/admin/zip-insights',
  DEPOTS: '/admin/depots',
  QUOTE_REQUESTS: '/admin/quote-requests',
  CACHE: '/admin/cache',
  /** What /api/health?checks reports, as a page. */
  HEALTH: '/admin/health',
  /** Who may use the admin: owners edit it (lib/adminAccess.ts). */
  ACCESS: '/admin/access',
  // The backend's file store (services/media.service.ts).
  MEDIA: '/admin/media',
  MEDIA_FILE: (id: string) => `/admin/media/${id}`,
  /** Route Handlers: the browser never holds the file API key, so both go through here. */
  MEDIA_UPLOAD: '/admin/media/upload',
  MEDIA_DOWNLOAD: (id: string) => `/admin/media/${id}/download`,
  /** JSON for the media picker (components/admin/MediaPicker.tsx): list and upload. */
  MEDIA_LIBRARY: '/admin/media/library',
  // Shipping-container media per spec stem (lib/pdpMedia.ts).
  PDP_MEDIA: '/admin/container-media',
  PDP_MEDIA_STEM: (stem: string) => `/admin/container-media/${stem}`,
  CHAT: '/admin/chat',
  LIVE_CHAT: '/admin/live-chat',
  PRODUCT_PANEL: '/admin/product-panel',
  CART_NOTICE: '/admin/cart-notice',
  CHECKOUT: '/admin/checkout',
  LISTING_ORDER: '/admin/listing-order',
  PRODUCT_FEEDS: '/admin/product-feeds',
  /** The ChatGPT feed download (a Route Handler, gated in itself as well as by the proxy). */
  PRODUCT_FEED_CHATGPT_DOWNLOAD: '/admin/product-feeds/chatgpt.parquet',
  // GBP location pages (docs/reference/gbp-subdomain-pages.md, "Admin configurators").
  GBP: '/admin/gbp',
  GBP_CONTENT: (slug: string) => `/admin/gbp/${slug}`,
  GBP_SEO: (slug: string) => `/admin/gbp/${slug}/seo`,
  GBP_SHARED: '/admin/gbp/shared',
  /** The template presets (lib/data/gbpTemplate.ts), and each one's editor. */
  GBP_TEMPLATE: '/admin/gbp/template',
  GBP_TEMPLATE_EDIT: (id: string) => `/admin/gbp/template/${id}`,
  /**
   * The draft preview: the real GBP layout, so outside /admin (gated via
   * ADMIN_PATHS). With `template`, the page is shown in that preset instead of
   * its own (the template editor's preview).
   */
  GBP_PREVIEW: (slug: string, template?: string) => `/admin-preview/gbp/${slug}${template ? `?template=${encodeURIComponent(template)}` : ''}`,
  // /where-to-buy-shipping-containers/[location] (docs/reference/location-pages.md, "The configurator").
  LOCATION_PAGES: '/admin/location-pages',
  LOCATION_PAGE: (slug: string) => `/admin/location-pages/${slug}`,
  LOCATION_TEMPLATE: '/admin/location-pages/template',
  /** The draft preview: the real page layout, so outside /admin (gated via ADMIN_PATHS). */
  LOCATION_PREVIEW: (slug: string) => `/admin-preview/location/${slug}`,
  // /all-city/[slug] (docs/reference/all-city-pages.md §3.7).
  ALL_CITY: '/admin/all-city-pages',
  ALL_CITY_PAGE: (slug: string) => `/admin/all-city-pages/page/${slug}`,
  ALL_CITY_NEW: '/admin/all-city-pages/new',
  ALL_CITY_TEMPLATE: '/admin/all-city-pages/template',
  ALL_CITY_DEPOTS: '/admin/all-city-pages/depots',
  ALL_CITY_OLD_URLS: '/admin/all-city-pages/old-urls',
  ALL_CITY_DEPOT: (key: string) => `/admin/all-city-pages/depots/${key}`,
  /** The draft preview: the real page layout, so outside /admin (gated via ADMIN_PATHS). */
  ALL_CITY_PREVIEW: (slug: string) => `/admin-preview/all-city/${slug}`,
  /** The rent-to-own page's content, look and section order (2026 redesign). */
  RTO_PAGE: '/admin/rto-page',
  /** Its draft preview: the real page layout, so outside /admin (gated via ADMIN_PATHS). */
  RTO_PAGE_PREVIEW: '/admin-preview/rent-to-own',
  /** The rental page's content, look, section order and top bar (2026 redesign). */
  RENTAL_PAGE: '/admin/rental-page',
  /** Its draft preview: the real page layout, so outside /admin (gated via ADMIN_PATHS). */
  RENTAL_PAGE_PREVIEW: '/admin-preview/rental',
  /** The for-sale page's content, look, section order and top bar (2026 redesign). */
  FOR_SALE_PAGE: '/admin/for-sale-page',
  /** Its draft preview: the real page layout, so outside /admin (gated via ADMIN_PATHS). */
  FOR_SALE_PAGE_PREVIEW: '/admin-preview/for-sale',
} as const;

export type AdminNavIcon =
  | 'FileCog' | 'Type' | 'Bot' | 'Flame' | 'Warehouse' | 'Inbox' | 'DatabaseZap' | 'MessagesSquare'
  | 'LayoutPanelTop' | 'BellRing' | 'MapPinned' | 'ShoppingBag' | 'ListOrdered' | 'Headset' | 'FileDown'
  | 'Store' | 'Building2' | 'Images' | 'Clapperboard' | 'HeartPulse' | 'UserCog' | 'LocateFixed'
  | 'Route' | 'ScrollText';

export type AdminNavItem = {
  href: string;
  label: string;
  icon: AdminNavIcon;
  /** One line in the sidenav clarifying what this edits. */
  hint: string;
};

/** A heading in the sidenav and the sections under it. */
export type AdminNavGroup = {
  label: string;
  items: readonly AdminNavItem[];
};

// Grouped by what an admin came to do, not by when each section was built.
// A new section goes into the group it belongs to; a new group only when none
// fits.
//
// Inside "Content & SEO" the split between the first two is worth keeping sharp,
// because "title" means something different in each: Page Configurator edits
// what crawlers and social cards read, Content Editor edits what a visitor
// reads on the page.
export const ADMIN_NAV: readonly AdminNavGroup[] = [
  {
    label: 'Content & SEO',
    items: [
      { href: ADMIN_ROUTES.PAGE_CONFIGURATOR, label: 'Page Configurator', icon: 'FileCog', hint: 'Meta tags & scripts' },
      { href: ADMIN_ROUTES.CONTENT_EDITOR, label: 'Content Editor', icon: 'Type', hint: 'On-page headings' },
      { href: ADMIN_ROUTES.MEDIA, label: 'Media', icon: 'Images', hint: 'Images & files on the backend' },
      { href: ADMIN_ROUTES.REDIRECTS, label: 'Redirects', icon: 'Route', hint: 'Old addresses & where they go' },
      { href: ADMIN_ROUTES.ROBOTS, label: 'Robots.txt', icon: 'ScrollText', hint: 'Which crawlers may fetch what' },
    ],
  },
  {
    label: 'Location pages',
    items: [
      { href: ADMIN_ROUTES.GBP, label: 'GBP Pages', icon: 'Store', hint: 'Google Business pages: content, SEO, template' },
      { href: ADMIN_ROUTES.LOCATION_PAGES, label: 'Location Pages', icon: 'MapPinned', hint: 'Where-to-buy depot pages & template' },
      { href: ADMIN_ROUTES.ALL_CITY, label: 'All City Pages', icon: 'Building2', hint: '/all-city/ pages, depots & template' },
      { href: ADMIN_ROUTES.RTO_PAGE, label: 'Rent-To-Own Page', icon: 'LayoutPanelTop', hint: 'Rent-to-own page: sections, content & colours' },
      { href: ADMIN_ROUTES.RENTAL_PAGE, label: 'Rental Page', icon: 'LayoutPanelTop', hint: 'Rental page: top bar, sections, content & colours' },
      { href: ADMIN_ROUTES.FOR_SALE_PAGE, label: 'For-Sale Page', icon: 'LayoutPanelTop', hint: 'For-sale page: top bar, sections, content & colours' },
    ],
  },
  {
    label: 'Depots & delivery',
    items: [
      { href: ADMIN_ROUTES.DEPOTS, label: 'Depots', icon: 'Warehouse', hint: 'Which depots a ZIP can resolve to' },
    ],
  },
  {
    label: 'Shop',
    items: [
      { href: ADMIN_ROUTES.PDP_MEDIA, label: 'Container Media', icon: 'Clapperboard', hint: 'Container photos, video images & spec sheets' },
      { href: ADMIN_ROUTES.PRODUCT_PANEL, label: 'Product Panel', icon: 'LayoutPanelTop', hint: 'Summary rows, schema rating' },
      { href: ADMIN_ROUTES.LISTING_ORDER, label: 'Listing Order', icon: 'ListOrdered', hint: 'Default container sort' },
      { href: ADMIN_ROUTES.CART_NOTICE, label: 'Cart Notice', icon: 'BellRing', hint: 'Modal or toast on add' },
      { href: ADMIN_ROUTES.CHECKOUT, label: 'Checkout', icon: 'ShoppingBag', hint: 'Payment page after ordering, per domain' },
      { href: ADMIN_ROUTES.PRODUCT_FEEDS, label: 'Product Feeds', icon: 'FileDown', hint: 'Catalog file for ChatGPT shopping' },
    ],
  },
  {
    label: 'Leads & chat',
    items: [
      { href: ADMIN_ROUTES.QUOTE_REQUESTS, label: 'Quote Requests', icon: 'Inbox', hint: 'Leads submitted by agents' },
      { href: ADMIN_ROUTES.CHAT, label: 'AI Assistant', icon: 'MessagesSquare', hint: 'Where the chat is offered' },
      { href: ADMIN_ROUTES.LIVE_CHAT, label: 'Live Chat', icon: 'Headset', hint: 'Pages without the Zoho chat' },
    ],
  },
  {
    label: 'Insights & tools',
    items: [
      { href: ADMIN_ROUTES.HOME_AB, label: 'Homepage A/B', icon: 'Flame', hint: 'Views, clicks & heatmaps per version' },
      { href: ADMIN_ROUTES.ZIP_INSIGHTS, label: 'Zip Insights', icon: 'LocateFixed', hint: 'Zip codes visitors enter, and where they are' },
      { href: ADMIN_ROUTES.AGENT_TRAFFIC, label: 'Agent Traffic', icon: 'Bot', hint: 'Which AI crawlers visit' },
      { href: ADMIN_ROUTES.CACHE, label: 'Cache', icon: 'DatabaseZap', hint: 'Purge cached pages' },
      { href: ADMIN_ROUTES.HEALTH, label: 'Site Health', icon: 'HeartPulse', hint: 'Is the app, Redis & search up' },
      { href: ADMIN_ROUTES.ACCESS, label: 'Admin Access', icon: 'UserCog', hint: 'Who can use this admin' },
    ],
  },
];

/**
 * Upper bound on script rows per page. The form renders one blank row past the
 * saved ones, and the save action scans up to this many indexes — they must
 * agree, or a row past the action's limit would be silently dropped on save.
 */
export const MAX_PAGE_SCRIPTS = 24;

// Who may reach /admin is NOT here: this file is imported by the admin nav, a
// Client Component, so anything in it ships in the site's JavaScript. The
// owners are in config/adminAccess.ts (server only); everyone else is on the
// live list owners edit in Admin → Admin Access (lib/adminAccess.ts).

/**
 * How long an admin session lasts before the user has to log in again.
 *
 * Matched to the `isLoggedIn` cookie the storefront login already sets, so both
 * expire together — an admin whose storefront session is alive but whose admin
 * cookie quietly expired would just get 404s with no explanation.
 */
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
