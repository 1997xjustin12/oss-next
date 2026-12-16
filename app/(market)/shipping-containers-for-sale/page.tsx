import { ForSalePageBody } from '@/components/forSale/ForSalePageBody'
import { JsonLd } from '@/components/shared/JsonLd'
import { PageHeadScripts } from '@/components/shared/PageHeadScripts'
import { PAGE_SEO_DEFAULTS } from '@/config/pageSeoDefaults'
import { ROUTES } from '@/config/routes'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { landingFaqText } from '@/lib/data/containerLandingContent'
import { FOR_SALE_FAQS } from '@/lib/data/forSaleContent'
import { breadcrumbNode, faqNode, graph, siteNodes, webPageNode } from '@/lib/schema'
import { resolvePageMetadata } from '@/lib/seo'
import { getConfiguratorProducts, getSizeCompareOffer } from '@/services/configurator.service'
import { getForSalePage } from '@/services/forSalePage.service'
import { getReviews } from '@/services/review.service'

const PAGE_NAME = 'Shipping Containers for Sale'

export function generateMetadata() {
  return resolvePageMetadata(ROUTES.FOR_SALE)
}

/**
 * Shipping containers for sale, native since 2026-11-06 at the URL WordPress
 * served it from; redesigned from 2026-12 (docs/reference/shipping-containers-for-sale-page.md).
 *
 * The sections, their order, the top bar and the redesigned sections' content
 * come from Admin → For-Sale Page (getForSalePage, tag `for-sale-page`). The
 * words of the sections not yet redesigned stay in lib/data/forSaleContent.ts,
 * the parts shared with other pages in containerLandingContent.ts.
 *
 * Static: the template, the reviews and the configurator's national purchase
 * prices are cached reads; the ZIP boxes, the
 * featured row, the review slider and the video are the client code.
 */
export default async function ForSalePage() {
  const [template, reviews, initialProducts, sizeOffer] = await Promise.all([
    getForSalePage(),
    getReviews(),
    // Purchase products only. A failed search renders the configurator empty; it fetches in the browser.
    getConfiguratorProducts(DEFAULT_LOCATION, 'buy').catch(() => null),
    // The size table before a ZIP: the default depot's buy prices (null on a failed search).
    getSizeCompareOffer(),
  ])

  const faqShown = template.sections.some((s) => s.type === 'faq' && s.enabled)
  const jsonLd = graph([
    ...siteNodes(),
    webPageNode({ path: ROUTES.FOR_SALE, name: PAGE_NAME, description: PAGE_SEO_DEFAULTS[ROUTES.FOR_SALE]?.description }),
    breadcrumbNode([{ name: 'Home', path: ROUTES.HOME }, { name: PAGE_NAME }]),
    // WordPress declared FAQPage too; from the same list the FAQ renders, and only while it is shown.
    ...(faqShown ? [faqNode(FOR_SALE_FAQS.map((faq) => ({ question: faq.question, answer: landingFaqText(faq) })))] : []),
  ])

  // The (market) layout provides <main>. `page-fill` and the background: every
  // section paints its own, and this covers any gap above the footer.
  return (
    <div className="page-fill bg-white dark:bg-neutral-950">
      <JsonLd data={jsonLd} />
      <PageHeadScripts path={ROUTES.FOR_SALE} />
      <ForSalePageBody template={template} reviews={reviews} initialProducts={initialProducts} sizeOffer={sizeOffer} topBar="layout" />
    </div>
  )
}
