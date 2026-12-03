import { Phone } from 'lucide-react'
import { ConfirmationCard } from '@/components/shared/ConfirmationCard'
import { JsonLd } from '@/components/shared/JsonLd'
import { PageHeadScripts } from '@/components/shared/PageHeadScripts'
import { PlpLink } from '@/components/shared/PlpLink'
import { PAGE_SEO_DEFAULTS } from '@/config/pageSeoDefaults'
import { ROUTES } from '@/config/routes'
import { THANK_YOU } from '@/lib/data/quoteRequestContent'
import { CONTACT_NUMBER, telHref } from '@/lib/helpers'
import { breadcrumbNode, graph, siteNodes, webPageNode } from '@/lib/schema'
import { resolvePageMetadata } from '@/lib/seo'

export function generateMetadata() {
  return resolvePageMetadata(ROUTES.THANK_YOU)
}

/**
 * Where the quote request form goes once Zoho has taken it, native since
 * 2026-12-03 at WordPress's URL. Static, with nothing that needs the browser.
 */
export default function ThankYouPage() {
  const { heading, callBefore, callAfter, note, cta } = THANK_YOU
  const jsonLd = graph([
    ...siteNodes(),
    webPageNode({ path: ROUTES.THANK_YOU, name: heading, description: PAGE_SEO_DEFAULTS[ROUTES.THANK_YOU]?.description }),
    breadcrumbNode([{ name: 'Home', path: ROUTES.HOME }, { name: 'Thank you' }]),
  ])

  // The (market) layout provides <main>.
  return (
    <div className="page-fill bg-theme-subtle dark:bg-neutral-900">
      <JsonLd data={jsonLd} />
      <PageHeadScripts path={ROUTES.THANK_YOU} />

      <ConfirmationCard heading={heading} headingId="thank-you-heading">
        <p className="mt-6 text-lg leading-relaxed text-theme-dark dark:text-neutral-200">
          {callBefore}
          <a
            href={telHref(CONTACT_NUMBER)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap font-bold text-theme-primary underline underline-offset-2 hover:no-underline dark:text-red-400"
          >
            <Phone aria-hidden className="h-4 w-4" />
            {CONTACT_NUMBER}
          </a>
          {callAfter}
        </p>
        <p className="mt-4 text-base leading-relaxed text-theme-mid dark:text-neutral-300">{note}</p>
        <PlpLink
          href={ROUTES.PLP}
          className="mt-8 inline-flex min-h-12 items-center justify-center rounded-md bg-theme-primary px-8 text-base font-bold text-white shadow-sm transition-colors hover:bg-theme-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary"
        >
          {cta}
        </PlpLink>
      </ConfirmationCard>
    </div>
  )
}
