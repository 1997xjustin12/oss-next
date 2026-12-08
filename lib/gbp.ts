import { SCHEMA_ID, SITE } from '@/config/site'
import { getGbpPage } from '@/lib/data/gbpPages'
import { GBP_HEAD } from '@/lib/data/gbpShared'
import { breadcrumbNode, faqNode, graph, ref, siteNodes, webPageNode, type SchemaNode } from '@/lib/schema'
import type { PageSeoDefaults } from '@/types/seo'
import { GBP_LISTING_NAME, GBP_OPENING_HOURS } from '@/lib/gbpDefaults'
import type { GbpPage } from '@/types/gbp'

/**
 * Helpers for the GBP location pages (app/(gbp)). Reference:
 * docs/reference/gbp-subdomain-pages.md
 */

/** A page's data by slug; throws for a slug with no entry (a route without data is a build error). */
export function requireGbpPage(slug: string): GbpPage {
  const page = getGbpPage(slug)
  if (!page) throw new Error(`[gbp] no entry for "${slug}" in lib/data/gbpPages.ts`)
  return page
}

/** The national page's name wherever a city page shows its city (admin labels, breadcrumb). */
export const GBP_NATIONAL_LABEL = 'Nationwide'

/** How the admin and the breadcrumb name a page: `San Diego, CA`, or the national page's label. */
export function gbpPageLabel(page: Pick<GbpPage, 'location'>): string {
  return page.location ? `${page.location.city}, ${page.location.stateCode}` : GBP_NATIONAL_LABEL
}

/** The page's path: its key in the SEO registry and its route folder. */
export function gbpPath(page: GbpPage): string {
  return `/${page.slug}`
}

/** A phone number for `tel:` from its display form. */
/**
 * The terms page's "Refunds and Returns" paragraph gets `id="refund-policy"`,
 * which the policy links point at (`…/terms-and-conditions/#refund-policy`);
 * the converted WordPress markup has no anchor there. Unchanged when the
 * heading is missing or already has an id.
 */
export function withRefundAnchor(html: string): string {
  return html.replace(/<p(?![^>]*\bid=)([^>]*)>(?=(?:(?!<\/p>)[\s\S])*?Refunds and Returns:)/i, '<p id="refund-policy" style="scroll-margin-top:96px"$1>')
}

/** `tel:` for a number as typed, e.g. `(888) 977-9085`: 10 digits are a North American number. */
export function telHrefFor(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return `tel:+${digits.length === 10 ? `1${digits}` : digits}`
}

export function gbpTelHref(page: GbpPage): string {
  return `tel:${page.contact.phoneE164}`
}

/** The page's canonical URL as served: the recorded one without a trailing slash. */
export function gbpCanonical(page: GbpPage): string {
  return page.seo.canonical.replace(/\/+$/, '')
}

/**
 * The page's SEO as registry defaults, so the admin Page Configurator can
 * still override any of it (lib/seo.ts resolvePageMetadata).
 *
 * The canonical is the URL this app serves, without WordPress's trailing
 * slash: `…-ca/` redirects (308) to `…-ca`, and a canonical that redirects
 * is a mixed signal.
 */
export function gbpSeoDefaults(page: GbpPage): PageSeoDefaults {
  const { seo } = page
  const canonical = gbpCanonical(page)
  return {
    title: seo.title,
    description: seo.description,
    canonical,
    openGraph: {
      type: seo.ogType,
      url: canonical,
      ...(seo.ogImage ? { images: [seo.ogImage] } : {}),
    },
    twitter: { card: 'summary_large_image', site: GBP_HEAD.twitterSite },
    // The Page Configurator can still override it.
    ...(seo.noindex ? { robots: { index: false, follow: true } } : {}),
  }
}

/**
 * The GBP listing as one `SelfStorage` node, generated from the page's fields.
 *
 * Replaces the live page's blocks (kept verbatim in `page.jsonLd`): their logo
 * was the WordPress optimiser's cache URL, and the second block's "Store
 * Hours: 9am–6pm, Sat 10am–4pm" contradicted the 5am–5pm the page shows. The
 * `@id` is the live one, WordPress's slash and all, so the entity keeps its
 * identity across the move; `url` is the page as served.
 */
export function gbpLocalBusinessNode(page: GbpPage): SchemaNode | null {
  // The national page stands for no single listing.
  if (!page.location) return null
  const url = gbpCanonical(page)
  const { contact, geo, areaServed } = page
  return {
    '@type': 'SelfStorage',
    '@id': `${page.seo.canonical}#identity`,
    name: page.listing?.name ?? GBP_LISTING_NAME,
    url,
    image: SITE.logo,
    parentOrganization: ref(SCHEMA_ID.organization),
    telephone: contact.phoneE164,
    email: contact.email,
    address: { '@type': 'PostalAddress', ...contact.address },
    ...(geo ? { geo: { '@type': 'GeoCoordinates', latitude: geo.lat, longitude: geo.lng } } : {}),
    openingHoursSpecification: (page.listing?.openingHours?.length ? page.listing.openingHours : GBP_OPENING_HOURS).map((hours) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: hours.days,
      opens: hours.opens,
      closes: hours.closes,
    })),
    areaServed: areaServed.map((name) => ({ '@type': 'City', name })),
  }
}

/**
 * The page's whole JSON-LD graph: the site's Organization and WebSite, the
 * WebPage and breadcrumb (Yoast's graph on WordPress, generated here), the GBP
 * listing (none on the national page), and an FAQPage from the FAQ the page
 * shows (WordPress had none).
 */
export function gbpJsonLd(page: GbpPage): SchemaNode {
  const path = gbpPath(page)
  return graph([
    ...siteNodes(),
    webPageNode({ path, name: page.seo.title, description: page.seo.description }),
    breadcrumbNode([{ name: 'Home', path: '/' }, { name: page.location ? gbpPageLabel(page) : 'Shipping Containers For Sale' }]),
    gbpLocalBusinessNode(page),
    faqNode(page.faqs),
    // Extra nodes written in the GBP SEO screen, as entered (validated as JSON objects).
    ...(page.listing?.extraJsonLd ?? []),
  ])
}
