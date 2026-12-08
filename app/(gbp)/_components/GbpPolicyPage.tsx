import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { WordPressPageView } from '@/components/wp/WordPressPage'
import { GET_POLICY_PAGES, GET_POLICY_PATH, type GetPolicyKey } from '@/config/routes'
import { absoluteUrl } from '@/config/site'
import { gbpPath, withRefundAnchor } from '@/lib/gbp'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { wordPressPageMetadata } from '@/lib/wpPageMetadata'
import { getGbpPage, getGbpShared, getGbpTemplate } from '@/services/gbp.service'
import { fetchWpPage } from '@/services/wp-pages.service'
import { GbpShell } from './GbpTemplate'
import type { Metadata } from 'next'

/** The national page, whose header and footer the policy pages keep. */
const FRAME_SLUG = 'get'

/**
 * A policy page under /get (config/routes.ts, GET_POLICY_PAGES): the
 * storefront's policy content, from the pages API like /privacy-policy, inside
 * the /get page's own header and footer (the Landing template's), so a visitor
 * from an ad stays in that frame. Every read is cached, so the page is static.
 */
export async function GbpPolicyPage({ policy }: { policy: GetPolicyKey }) {
  const { source } = GET_POLICY_PAGES[policy]
  const [frame, shared, content] = await Promise.all([getGbpPage(FRAME_SLUG), getGbpShared(), fetchWpPage([source])])
  if (!frame || !content) notFound()
  const template = await getGbpTemplate(frame.template)

  return (
    <GbpShell page={frame} shared={shared} template={template}>
      {/* Back to the ad page (get.onsitestorage.com/ through the subdomain worker). A plain <a>, so the worker can rewrite it. */}
      <nav aria-label="Back" className="px-[5%] pt-6">
        <a
          href={withTrailingSlash(gbpPath(frame))}
          className="inline-flex items-center gap-2 rounded-md bg-[var(--gbp-brand,#C60C29)] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gbp-brand,#C60C29)]"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Back to Home
        </a>
      </nav>
      <WordPressPageView
        page={policy === 'terms' ? { ...content, content: withRefundAnchor(content.content) } : content}
        slug={[source]}
        path={GET_POLICY_PATH(policy)}
      />
    </GbpShell>
  )
}

/**
 * The storefront page's title, description and image, at its /get address.
 * Kept out of search (`noindex, follow`): the content is the storefront
 * page's, which is the one to rank, and /get itself is an ad page.
 */
export async function gbpPolicyMetadata(policy: GetPolicyKey): Promise<Metadata> {
  const base = await wordPressPageMetadata([GET_POLICY_PAGES[policy].source])
  return {
    ...base,
    alternates: { canonical: absoluteUrl(GET_POLICY_PATH(policy)) },
    robots: { index: false, follow: true },
  }
}
