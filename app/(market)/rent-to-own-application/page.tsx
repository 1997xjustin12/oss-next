import { HoverPrefetchLink as Link } from '@/components/shared/HoverPrefetchLink'
import { JsonLd } from '@/components/shared/JsonLd'
import { PageHeadScripts } from '@/components/shared/PageHeadScripts'
import { PAGE_SEO_DEFAULTS } from '@/config/pageSeoDefaults'
import { ROUTES } from '@/config/routes'
import { RTO_APPLICATION } from '@/lib/data/rtoApplicationContent'
import { breadcrumbNode, graph, siteNodes, webPageNode } from '@/lib/schema'
import { resolvePageMetadata } from '@/lib/seo'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { RtoApplicationForm } from './_components/RtoApplicationForm'

export function generateMetadata() {
  return resolvePageMetadata(ROUTES.RTO_APPLICATION)
}

const HEADING_ID = 'rto-application-heading'
const CRUMB_LINK = 'underline underline-offset-2 hover:text-theme-primary dark:hover:text-red-400'

/** The rent-to-own application, new 2026-12-03 (WordPress had none). Static; only the form is client code (it sends to Zoho). */
export default function RentToOwnApplicationPage() {
  const { heading, crumb, panel } = RTO_APPLICATION
  const jsonLd = graph([
    ...siteNodes(),
    webPageNode({ path: ROUTES.RTO_APPLICATION, name: heading, description: PAGE_SEO_DEFAULTS[ROUTES.RTO_APPLICATION]?.description }),
    breadcrumbNode([
      { name: 'Home', path: ROUTES.HOME },
      { name: crumb, path: ROUTES.RENT_TO_OWN },
    ]),
  ])

  // The (market) layout provides <main>.
  return (
    <div className="page-fill bg-white dark:bg-neutral-950">
      <JsonLd data={jsonLd} />
      <PageHeadScripts path={ROUTES.RTO_APPLICATION} />

      <nav aria-label="Breadcrumb" className="bg-theme-subtle px-[5%] py-3 text-sm text-theme-mid dark:bg-neutral-900 dark:text-neutral-300">
        <ol className="flex items-center gap-2">
          <li>
            <Link href={ROUTES.HOME} className={CRUMB_LINK}>Home</Link>
          </li>
          <li aria-hidden>›</li>
          <li>
            <Link href={withTrailingSlash(ROUTES.RENT_TO_OWN)} className={CRUMB_LINK}>{crumb}</Link>
          </li>
        </ol>
      </nav>

      <section aria-labelledby={HEADING_ID} className="bg-white px-[5%] py-8 sm:py-11 dark:bg-neutral-950">
        <h1 id={HEADING_ID} className="mx-auto max-w-xl bg-theme-primary px-5 py-4 text-center text-2xl font-bold text-white sm:text-[28px]">
          {heading}
        </h1>

        <div className="mt-8 grid items-center gap-8 bg-theme-dark-2 p-5 sm:p-9 lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:px-12">
          {/* First on phones, beside the form from lg. */}
          <div className="text-white lg:order-2">
            <h2 className="text-xl font-bold sm:text-2xl">{panel.heading}</h2>
            <p className="mt-4 text-base leading-relaxed sm:text-lg">{panel.body}</p>
            <ul className="mt-6 list-disc space-y-1 pl-6 text-base sm:mt-8 sm:text-lg">
              {panel.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
          <div className="bg-white p-5 sm:p-7 lg:order-1 dark:bg-gray-800">
            <RtoApplicationForm labelledBy={HEADING_ID} />
          </div>
        </div>
      </section>
    </div>
  )
}
