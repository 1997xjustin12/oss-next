import { Check, Phone } from 'lucide-react'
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

      <section aria-labelledby="thank-you-heading" className="bg-theme-subtle px-[5%] py-12 sm:py-20 dark:bg-neutral-900">
        <div className="mx-auto max-w-3xl rounded-xl border border-t-4 border-theme-border border-t-theme-primary bg-white p-6 text-center shadow-sm sm:p-12 dark:border-neutral-800 dark:border-t-theme-primary dark:bg-neutral-950">
          <span aria-hidden className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-theme-primary text-white">
            <Check className="h-9 w-9" strokeWidth={3} />
          </span>
          <h1 id="thank-you-heading" className="mt-6 text-2xl font-extrabold leading-tight text-theme-dark sm:text-4xl dark:text-white">
            {heading}
          </h1>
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
        </div>
      </section>
    </div>
  )
}
