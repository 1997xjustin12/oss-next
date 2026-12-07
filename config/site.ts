// Canonical identity of the storefront — the single source of truth for who
// this site is, used by metadata, structured data, llms.txt and robots.txt.
//
// Deliberately separate from lib/helpers.ts's BASE_URL. The two answer
// different questions:
//
//   BASE_URL  "what origin is this process running on?"  -> localhost in dev
//   SITE_URL  "what origin does this site publish as?"   -> always the real one
//
// Structured-data `@id`s, canonical URLs and anything a crawler or agent will
// resolve later must use SITE_URL. A `@id` of "http://localhost:3000/#org"
// silently fragments the entity graph across environments, and a BreadcrumbList
// pointing at localhost is worse than emitting none at all.

import { withTrailingSlash } from '@/lib/trailingSlash';

/**
 * An env value as an https origin, whether it was set as a bare domain
 * (`onsitestorage.com`) or a whole URL (`http://onsitestorage.com/`).
 *
 * `NEXT_PUBLIC_STORE_DOMAIN` is the second form on staging, and prefixing it
 * blindly gave `https://http://onsitestorage.com` — which a URL parser reads as
 * the host `http`. Every canonical, og:url and JSON-LD `@id` on the site came
 * out as `https://http/onsitestorage.com/...`, and a share preview that follows
 * the canonical found nothing there and showed no description.
 *
 * Always https: the public site is served over it, and an `http://` canonical
 * would point crawlers at a redirect. Localhost keeps its own scheme.
 */
export function toOrigin(value: string | undefined): string {
  const raw = value?.trim()
  if (!raw) return ''
  const host = raw.replace(/^[a-z]+:\/\//i, '').replace(/\/.*$/, '')
  if (!host) return ''
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)
  return `${local ? 'http' : 'https'}://${host}`
}

/** Public origin this storefront publishes as, no trailing slash. */
export const SITE_URL: string =
  toOrigin(process.env.NEXT_PUBLIC_SITE_URL) ||
  toOrigin(process.env.NEXT_PUBLIC_STORE_DOMAIN) ||
  'https://onsitestorage.com';

/**
 * Resolve a site-relative path to an absolute, crawler-safe URL, in its public
 * form: a page gets its trailing slash (`/faqs` → `…/faqs/`), while files and
 * the API keep theirs (lib/trailingSlash.ts). To append to the result (`.md`),
 * build from SITE_URL instead.
 */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${withTrailingSlash(path.startsWith('/') ? path : `/${path}`)}`;
}

export const SITE = {
  name: 'On-Site Storage Solutions',
  /** Used in llms.txt and as the Organization description. */
  tagline: 'New and used shipping containers for sale and rent across the USA and Canada.',
  description:
    'On-Site Storage Solutions sells and rents new and used shipping containers — 10ft, 20ft, 40ft, high cube, and specialty units — with delivery from 130+ depots across the USA and Canada. In business since 2002.',
  url: SITE_URL,
  logo: absoluteUrl('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-site-oss-logo-fb40598c465a.webp'),
  telephone: '+18889779085',
  /** Display form, matches CONTACT_NUMBER in lib/helpers.ts. */
  telephoneDisplay: '(888) 977-9085',
  email: 'info@onsitestorage.com',
  address: {
    addressLocality: 'Wildomar',
    addressRegion: 'CA',
    postalCode: '92595',
    addressCountry: 'US',
  },
  foundingYear: '2002',
} as const;

/**
 * Stable `@id`s for the entities that appear on more than one page.
 *
 * Every page defines these entities at most once and references them by `@id`
 * elsewhere, so a consumer reading a product page can resolve "the seller" to
 * the same Organization it read about on the homepage. Restating the full
 * object on each page produces N unrelated organizations instead of one.
 */
export const SCHEMA_ID = {
  organization: `${SITE_URL}/#org`,
  website: `${SITE_URL}/#website`,
  /** Per-product node id — the product's own page fragment. */
  product: (handle: string) => `${SITE_URL}/product/${handle}#product`,
  /** Per-page WebPage node id. */
  webPage: (path: string) => `${absoluteUrl(path)}#webpage`,
} as const;
