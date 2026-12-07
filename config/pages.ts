import { GBP_ROUTE_SEGMENTS, ROUTES } from '@/config/routes';
import { gbpPageLabel, requireGbpPage } from '@/lib/gbp';
import { LOCATION_PAGES } from '@/lib/data/locationPages';
import { locationPath } from '@/lib/locationPage';

// The app's own statically-routed pages — the set the admin Page Configurator
// can edit. This is a hand-maintained registry rather than a filesystem scan
// because a scan can't distinguish "a page with editable SEO copy" from a route
// handler, a template, or a WordPress-owned catch-all slug.
//
// Deliberately excludes:
//   - /product/[slug] and /blogs/[slug] — templates, not pages; their metadata
//     is derived per-item from product/post data.
//   - /[...slug] — WordPress owns those slugs and their SEO, not this app.
//   - /maintenance, /maintenance-control — operational pages, never indexed.
//
// Adding a page here is the only step needed to expose it in the configurator;
// the page itself then opts in by calling resolvePageMetadata (see lib/seo.ts).

export type PageGroup = 'Storefront' | 'Locations' | 'Commerce' | 'Account';

export type NativePage = {
  /** URL-safe id — used as the configurator's route segment. */
  id: string;
  /** The live path this record configures. Also the Redis key suffix. */
  path: string;
  label: string;
  group: PageGroup;
  /** Shown in the admin list so it's obvious which pages search engines see. */
  indexable: boolean;
};

export const NATIVE_PAGES: readonly NativePage[] = [
  { id: 'home', path: ROUTES.HOME, label: 'Homepage', group: 'Storefront', indexable: true },
  { id: 'plp', path: ROUTES.PLP, label: 'Shop / Product Listing', group: 'Storefront', indexable: true },
  // Every post, old and new (docs/reference/blog-list-merge.md). Page 1's head; numbered pages add "– Page N of M".
  { id: 'blog-list', path: ROUTES.WP_BLOG_LIST, label: 'Shipping Container Blogs (all posts)', group: 'Storefront', indexable: true },
  // The listing's search and filters: noindex (one URL per query).
  { id: 'blog-search', path: ROUTES.BLOG_SEARCH, label: 'Shipping Container Blogs: search', group: 'Storefront', indexable: false },
  { id: 'agents', path: ROUTES.AGENTS, label: 'AI Agent Policy', group: 'Storefront', indexable: true },
  { id: 'where-to-buy', path: ROUTES.WHERE_TO_BUY, label: 'Where to Buy / Locations', group: 'Storefront', indexable: true },
  { id: 'accessory-products', path: ROUTES.ACCESSORY_PRODUCTS, label: 'Container Accessories', group: 'Storefront', indexable: true },
  // Not indexable while its form sends nothing (config/pageSeoDefaults.ts).
  { id: 'rto-application', path: ROUTES.RTO_APPLICATION, label: 'Rent-To-Own Application', group: 'Storefront', indexable: false },
  { id: 'rto-agreement', path: ROUTES.RTO_AGREEMENT, label: 'Rent-To-Own Agreement', group: 'Storefront', indexable: true },
  { id: 'rto-accept', path: ROUTES.RTO_ACCEPT, label: 'Rent-To-Own Agreement — Thank You', group: 'Storefront', indexable: false },
  { id: 'rent-to-own', path: ROUTES.RENT_TO_OWN, label: 'Rent-To-Own Financing', group: 'Storefront', indexable: true },
  { id: 'reefer', path: ROUTES.REEFER, label: 'Reefer Refrigerated Containers', group: 'Storefront', indexable: true },
  { id: 'container-types', path: ROUTES.CONTAINER_TYPES, label: 'Types of Shipping Containers', group: 'Storefront', indexable: true },
  { id: 'container-conditions', path: ROUTES.CONTAINER_CONDITIONS, label: 'Shipping Container Conditions', group: 'Storefront', indexable: true },
  { id: 'special-promotions', path: ROUTES.SPECIAL_PROMOTIONS, label: 'Special Promotions', group: 'Storefront', indexable: true },
  { id: 'why-onsite', path: ROUTES.WHY_ONSITE, label: 'Why On-Site Storage', group: 'Storefront', indexable: true },
  { id: 'all-city-index', path: ROUTES.ALL_CITY_INDEX, label: 'All Cities (index of the city pages)', group: 'Storefront', indexable: true },
  { id: 'refurbished-containers', path: ROUTES.REFURBISHED_CONTAINERS, label: 'Refurbished Shipping Containers', group: 'Storefront', indexable: true },
  { id: 'cargo-worthy-containers', path: ROUTES.CARGO_WORTHY_CONTAINERS, label: 'Cargo Worthy Shipping Containers', group: 'Storefront', indexable: true },
  { id: 'container-dimensions', path: ROUTES.CONTAINER_DIMENSIONS, label: 'Shipping Container Dimensions (article)', group: 'Storefront', indexable: true },
  { id: 'container-office', path: ROUTES.CONTAINER_OFFICE, label: 'Shipping Container Offices (article)', group: 'Storefront', indexable: true },
  { id: 'container-restaurant', path: ROUTES.CONTAINER_RESTAURANT, label: 'Shipping Container Restaurants (article)', group: 'Storefront', indexable: true },
  { id: 'faqs', path: ROUTES.FAQS, label: 'Shipping Container FAQs', group: 'Storefront', indexable: true },
  { id: 'quote-request', path: ROUTES.QUOTE_REQUEST, label: 'Shipping Container Quote Requests', group: 'Storefront', indexable: true },
  { id: 'thank-you', path: ROUTES.THANK_YOU, label: 'Quote Request — Thank You', group: 'Storefront', indexable: false },
  { id: 'for-sale', path: ROUTES.FOR_SALE, label: 'Shipping Containers for Sale', group: 'Storefront', indexable: true },
  { id: 'rental', path: ROUTES.RENTAL, label: 'Shipping Container Rental', group: 'Storefront', indexable: true },
  { id: 'tax-exemption', path: ROUTES.TAX_EXEMPTION, label: 'Sales Tax Exemption Request', group: 'Storefront', indexable: true },
  { id: 'tax-exemption-thank-you', path: ROUTES.TAX_EXEMPTION_THANK_YOU, label: 'Sales Tax Exemption — Thank You', group: 'Storefront', indexable: false },

  // GBP location pages (app/(gbp)): one per Google Business Profile listing,
  // plus the national page (/get).
  ...GBP_ROUTE_SEGMENTS.map((slug): NativePage => {
    const page = requireGbpPage(slug);
    const label = page.location ? gbpPageLabel(page) : `GBP — ${gbpPageLabel(page)}`;
    return { id: slug, path: `/${slug}`, label, group: 'Locations', indexable: !page.seo.noindex };
  }),

  // Location pages (/where-to-buy-shipping-containers/[location]), native ones only.
  ...LOCATION_PAGES.map((page): NativePage => ({
    id: `location-${page.slug}`,
    path: locationPath(page.slug),
    label: `Where to Buy — ${page.place.label}`,
    group: 'Locations',
    indexable: true,
  })),

  { id: 'cart', path: ROUTES.CART, label: 'Cart', group: 'Commerce', indexable: false },
  { id: 'checkout', path: ROUTES.CHECKOUT, label: 'Checkout', group: 'Commerce', indexable: false },
  { id: 'wishlist', path: ROUTES.WISHLIST, label: 'Wishlist', group: 'Commerce', indexable: false },
  { id: 'saved-quotes', path: ROUTES.SAVED_QUOTES, label: 'Saved Quotes', group: 'Commerce', indexable: false },
  { id: 'delivery-quote', path: ROUTES.DELIVERY_QUOTE, label: 'Delivery Quote', group: 'Commerce', indexable: true },
  { id: 'delivery-quote-review', path: ROUTES.DELIVERY_QUOTE_REVIEW, label: 'Delivery Quote — Review', group: 'Commerce', indexable: false },

  { id: 'account', path: ROUTES.ACCOUNT.ROOT, label: 'My Account', group: 'Account', indexable: false },
  { id: 'account-orders', path: ROUTES.ACCOUNT.ORDERS, label: 'Orders', group: 'Account', indexable: false },
  { id: 'account-newsletter', path: ROUTES.ACCOUNT.NEWSLETTER, label: 'Newsletter', group: 'Account', indexable: false },
  { id: 'account-edit-account', path: ROUTES.ACCOUNT.EDIT_ACCOUNT, label: 'Account Details', group: 'Account', indexable: false },
  { id: 'account-edit-address', path: ROUTES.ACCOUNT.EDIT_ADDRESS, label: 'Addresses', group: 'Account', indexable: false },
  { id: 'account-downloads', path: ROUTES.ACCOUNT.DOWNLOADS, label: 'Downloads', group: 'Account', indexable: false },
  { id: 'account-payment-methods', path: ROUTES.ACCOUNT.PAYMENT_METHODS, label: 'Payment Methods', group: 'Account', indexable: false },
  { id: 'account-logout', path: ROUTES.ACCOUNT.LOGOUT, label: 'Logout', group: 'Account', indexable: false },
  { id: 'account-lost-password', path: ROUTES.ACCOUNT.LOST_PASSWORD, label: 'Lost Password', group: 'Account', indexable: false },
  { id: 'account-reset-password', path: ROUTES.ACCOUNT.RESET_PASSWORD, label: 'Reset Password', group: 'Account', indexable: false },
] as const;

export const PAGE_GROUPS: readonly PageGroup[] = ['Storefront', 'Locations', 'Commerce', 'Account'];

export function findNativePageById(id: string): NativePage | undefined {
  return NATIVE_PAGES.find((page) => page.id === id);
}

export function findNativePageByPath(path: string): NativePage | undefined {
  return NATIVE_PAGES.find((page) => page.path === path);
}
