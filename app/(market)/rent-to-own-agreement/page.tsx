import { JsonLd } from '@/components/shared/JsonLd'
import { PageHeadScripts } from '@/components/shared/PageHeadScripts'
import { ROUTES } from '@/config/routes'
import { RTO_AGREEMENT } from '@/lib/data/rtoAgreementContent'
import { breadcrumbNode, graph, siteNodes, webPageNode } from '@/lib/schema'
import { resolvePageMetadata } from '@/lib/seo'
import { RtoAgreementForm } from './_components/RtoAgreementForm'

export function generateMetadata() {
  return resolvePageMetadata(ROUTES.RTO_AGREEMENT)
}

const HEADING_ID = 'rto-agreement-heading'

/** The rent-to-own agreement, native since 2026-12-03 at WordPress's URL. Static; the form is the only client code. */
export default function RentToOwnAgreementPage() {
  const { heading } = RTO_AGREEMENT
  const jsonLd = graph([
    ...siteNodes(),
    // No description: WordPress's is the tax exemption page's (config/pageSeoDefaults.ts).
    webPageNode({ path: ROUTES.RTO_AGREEMENT, name: heading }),
    breadcrumbNode([{ name: 'Home', path: ROUTES.HOME }, { name: heading }]),
  ])

  // The (market) layout provides <main>.
  return (
    <div className="page-fill bg-theme-subtle dark:bg-neutral-900">
      <JsonLd data={jsonLd} />
      <PageHeadScripts path={ROUTES.RTO_AGREEMENT} />

      <section aria-labelledby={HEADING_ID} className="bg-theme-subtle px-[5%] py-10 sm:py-14 dark:bg-neutral-900">
        <h1 id={HEADING_ID} className="text-center text-3xl font-extrabold leading-tight text-theme-primary sm:text-5xl dark:text-red-400">
          {heading}
        </h1>
        <div className="mx-auto mt-8 max-w-4xl rounded-xl border border-theme-border bg-white p-5 shadow-sm sm:mt-10 sm:p-8 dark:border-neutral-800 dark:bg-neutral-950">
          <RtoAgreementForm labelledBy={HEADING_ID} />
        </div>
      </section>
    </div>
  )
}
