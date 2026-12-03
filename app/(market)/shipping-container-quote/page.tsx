import { JsonLd } from '@/components/shared/JsonLd'
import { HoverPrefetchLink as Link } from '@/components/shared/HoverPrefetchLink'
import { PageHeadScripts } from '@/components/shared/PageHeadScripts'
import { ZohoQuoteRequestForm } from '@/components/shared/ZohoQuoteRequestForm'
import { PAGE_SEO_DEFAULTS } from '@/config/pageSeoDefaults'
import { ROUTES } from '@/config/routes'
import { QUOTE_REQUEST_HERO } from '@/lib/data/quoteRequestContent'
import { breadcrumbNode, graph, siteNodes, webPageNode } from '@/lib/schema'
import { resolvePageMetadata } from '@/lib/seo'

export function generateMetadata() {
  return resolvePageMetadata(ROUTES.QUOTE_REQUEST)
}

const HEADING_ID = 'quote-request-heading'

/**
 * The quote request page, native since 2026-12-03 at the URL WordPress served
 * it from. Static; the form (shared with the FAQ page) is the only client code.
 */
export default function QuoteRequestPage() {
  const { heading, intro } = QUOTE_REQUEST_HERO
  const jsonLd = graph([
    ...siteNodes(),
    webPageNode({
      path: ROUTES.QUOTE_REQUEST,
      name: heading,
      description: PAGE_SEO_DEFAULTS[ROUTES.QUOTE_REQUEST]?.description,
    }),
    breadcrumbNode([{ name: 'Home', path: ROUTES.HOME }, { name: heading }]),
  ])

  // The (market) layout provides <main>.
  return (
    <div className="page-fill bg-theme-subtle dark:bg-neutral-900">
      <JsonLd data={jsonLd} />
      <PageHeadScripts path={ROUTES.QUOTE_REQUEST} />

      <section aria-labelledby={HEADING_ID} className="bg-theme-subtle px-[5%] py-10 sm:py-14 dark:bg-neutral-900">
        <div className="mx-auto max-w-3xl text-center">
          <h1 id={HEADING_ID} className="text-3xl font-extrabold leading-tight text-theme-primary sm:text-5xl dark:text-red-400">
            {heading}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-theme-dark sm:text-lg dark:text-neutral-200">
            {intro.before}
            <Link href={ROUTES.HOME} className="font-bold underline underline-offset-2 hover:text-theme-primary dark:hover:text-red-400">
              {intro.link}
            </Link>
            {intro.after}
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-4xl rounded-xl border border-theme-border bg-white p-5 shadow-sm sm:mt-10 sm:p-8 dark:border-neutral-800 dark:bg-neutral-950">
          <ZohoQuoteRequestForm labelledBy={HEADING_ID} />
        </div>
      </section>
    </div>
  )
}
