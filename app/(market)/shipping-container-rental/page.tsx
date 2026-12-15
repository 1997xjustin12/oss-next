import { JsonLd } from '@/components/shared/JsonLd'
import { PageHeadScripts } from '@/components/shared/PageHeadScripts'
import { RentalPageBody } from '@/components/rental/RentalPageBody'
import { PAGE_SEO_DEFAULTS } from '@/config/pageSeoDefaults'
import { ROUTES } from '@/config/routes'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { landingFaqText } from '@/lib/data/containerLandingContent'
import { RENTAL_FAQS, RENTAL_FEATURED_SPECS, RENTAL_PRODUCT_NAME } from '@/lib/data/rentalContent'
import { aggregateOfferProductNode, breadcrumbNode, faqNode, graph, siteNodes, webPageNode } from '@/lib/schema'
import { resolvePageMetadata } from '@/lib/seo'
import { getConfiguratorProducts, getLowestCompareOffer } from '@/services/configurator.service'
import { getRentalPage } from '@/services/rentalPage.service'
import { getReviews } from '@/services/review.service'
import { getNationalFeaturedContainers } from '@/services/search.service'

const PAGE_NAME = 'Shipping Container Rental'

export function generateMetadata() {
  return resolvePageMetadata(ROUTES.RENTAL)
}

/**
 * Shipping container rental, native since 2026-11-06 at the URL WordPress
 * served it from; redesigned from 2026-12 (docs/reference/shipping-container-rental-page.md).
 *
 * The sections, their order, the top bar and the redesigned sections' content
 * come from Admin → Rental Page (getRentalPage, tag `rental-page`). The words of
 * the sections not yet redesigned stay in lib/data/rentalContent.ts.
 *
 * Static: the template, the reviews and the national rental prices (for the
 * Product structured data) are cached reads; the ZIP boxes, the featured row,
 * the review slider and the video are the client code.
 */
export default async function RentalPage() {
  const [template, reviews, rentals, initialProducts, lowestOffer] = await Promise.all([
    getRentalPage(),
    getReviews(),
    getNationalFeaturedContainers(RENTAL_FEATURED_SPECS, 'rental'),
    // Rental products only. A failed search renders the configurator empty; it fetches in the browser.
    getConfiguratorProducts(DEFAULT_LOCATION, 'rental').catch(() => null),
    // The comparison table before a ZIP: the cheapest depot's prices (null on a failed search).
    getLowestCompareOffer(),
  ])

  const faqShown = template.sections.some((s) => s.type === 'faq' && s.enabled)
  const jsonLd = graph([
    ...siteNodes(),
    webPageNode({ path: ROUTES.RENTAL, name: PAGE_NAME, description: PAGE_SEO_DEFAULTS[ROUTES.RENTAL]?.description }),
    breadcrumbNode([{ name: 'Home', path: ROUTES.HOME }, { name: PAGE_NAME }]),
    // WordPress declared this Product (a rental, with the rating and a price
    // range); its range now comes from the live national rental listings.
    aggregateOfferProductNode({ name: RENTAL_PRODUCT_NAME, products: rentals.map(({ product }) => product) }),
    // From the same list the FAQ renders, and only while it is shown.
    ...(faqShown ? [faqNode(RENTAL_FAQS.map((faq) => ({ question: faq.question, answer: landingFaqText(faq) })))] : []),
  ])

  // The (market) layout provides <main>. `page-fill` and the background: every
  // section paints its own, and this covers any gap above the footer.
  return (
    <div className="page-fill bg-white dark:bg-neutral-950">
      <JsonLd data={jsonLd} />
      <PageHeadScripts path={ROUTES.RENTAL} />
      <RentalPageBody template={template} reviews={reviews} initialProducts={initialProducts} lowestOffer={lowestOffer} topBar="layout" />
    </div>
  )
}
