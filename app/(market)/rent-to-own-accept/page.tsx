import { ConfirmationCard } from '@/components/shared/ConfirmationCard'
import { JsonLd } from '@/components/shared/JsonLd'
import { PageHeadScripts } from '@/components/shared/PageHeadScripts'
import { PAGE_SEO_DEFAULTS } from '@/config/pageSeoDefaults'
import { ROUTES } from '@/config/routes'
import { RTO_ACCEPT } from '@/lib/data/rtoAgreementContent'
import { breadcrumbNode, graph, siteNodes, webPageNode } from '@/lib/schema'
import { resolvePageMetadata } from '@/lib/seo'

export function generateMetadata() {
  return resolvePageMetadata(ROUTES.RTO_ACCEPT)
}

/** Where the rent-to-own agreement goes once Zoho has taken it, native since 2026-12-03 at WordPress's URL. Static. */
export default function RentToOwnAcceptPage() {
  const { heading, body, email, closing } = RTO_ACCEPT
  const jsonLd = graph([
    ...siteNodes(),
    webPageNode({ path: ROUTES.RTO_ACCEPT, name: heading, description: PAGE_SEO_DEFAULTS[ROUTES.RTO_ACCEPT]?.description }),
    breadcrumbNode([{ name: 'Home', path: ROUTES.HOME }, { name: 'Rent-to-Own Accept' }]),
  ])

  // The (market) layout provides <main>.
  return (
    <div className="page-fill bg-theme-subtle dark:bg-neutral-900">
      <JsonLd data={jsonLd} />
      <PageHeadScripts path={ROUTES.RTO_ACCEPT} />

      <ConfirmationCard heading={heading} headingId="rto-accept-heading">
        <p className="mt-6 text-lg leading-relaxed text-theme-dark dark:text-neutral-200">
          {body}
          <a href={`mailto:${email}`} className="font-bold text-theme-primary underline underline-offset-2 hover:no-underline dark:text-red-400">
            {email}
          </a>
        </p>
        <p className="mt-4 text-base leading-relaxed text-theme-mid dark:text-neutral-300">{closing}</p>
      </ConfirmationCard>
    </div>
  )
}
