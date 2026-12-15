import { ROUTES } from '@/config/routes'
import { PAGE_SEO_DEFAULTS } from '@/config/pageSeoDefaults'
import { JsonLd } from '@/components/shared/JsonLd'
import { PageHeadScripts } from '@/components/shared/PageHeadScripts'
import { RtoPageBody } from '@/components/rentToOwn/RtoPageBody'
import { RTO_FAQS } from '@/lib/data/rentToOwnContent'
import { breadcrumbNode, faqNode, graph, siteNodes, webPageNode } from '@/lib/schema'
import { resolvePageMetadata } from '@/lib/seo'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { heroOf } from '@/lib/rtoPageValidate'
import { getConfiguratorProducts } from '@/services/configurator.service'
import { getReviews } from '@/services/review.service'
import { getRtoPage } from '@/services/rtoPage.service'

export function generateMetadata() {
  return resolvePageMetadata(ROUTES.RENT_TO_OWN)
}

/**
 * Rent-to-own, native since 2026-10-27 at the URL WordPress served it from;
 * redesigned from 2026-12 (docs/reference/rent-to-own-financing-page.md).
 *
 * The sections, their order and the redesigned ones' content come from
 * Admin → Rent-To-Own Page (getRtoPage, tag `rto-page`). The words of the
 * sections not yet redesigned stay in lib/data/rentToOwnContent.ts.
 *
 * Static: every read is cached, so the page is prerendered.
 */
export default async function RentToOwnPage() {
  const [template, reviews, initialProducts] = await Promise.all([
    getRtoPage(),
    getReviews(),
    // A failed search renders the configurator empty; it fetches in the browser.
    getConfiguratorProducts(DEFAULT_LOCATION, 'rto').catch(() => null),
  ])

  const faqShown = template.sections.some((s) => s.type === 'faq' && s.enabled)
  const jsonLd = graph([
    ...siteNodes(),
    webPageNode({
      path: ROUTES.RENT_TO_OWN,
      // Without the [[ ]] highlight marks.
      name: heroOf(template).heading.replace(/\[\[|\]\]/g, ''),
      description: PAGE_SEO_DEFAULTS[ROUTES.RENT_TO_OWN]?.description,
    }),
    breadcrumbNode([{ name: 'Home', path: ROUTES.HOME }, { name: 'Rent-To-Own Shipping Containers' }]),
    // From the same list the FAQ renders, and only while it is shown.
    ...(faqShown ? [faqNode(RTO_FAQS)] : []),
  ])

  // The (market) layout provides <main>. `page-fill` and the background: every
  // section paints its own, and this covers any gap above the footer.
  return (
    <div className="page-fill bg-white dark:bg-neutral-950">
      <JsonLd data={jsonLd} />
      <PageHeadScripts path={ROUTES.RENT_TO_OWN} />
      <RtoPageBody template={template} reviews={reviews} initialProducts={initialProducts} />
    </div>
  )
}
