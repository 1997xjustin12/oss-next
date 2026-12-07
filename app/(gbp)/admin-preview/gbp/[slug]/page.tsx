import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasAdminAccess } from '@/lib/adminGuard'
import { GBP_PAGES } from '@/lib/data/gbpPages'
import { GBP_TEMPLATE_IDS, gbpTemplatePreset } from '@/lib/data/gbpTemplate'
import { readGbpPageState, readGbpSharedState, readGbpTemplateState } from '@/services/gbp.service'
import { getReviews } from '@/services/review.service'
import { GbpTemplate } from '../../../_components/GbpTemplate'

// The GBP screens' draft preview: the real page (this route sits in the (gbp)
// group for its layout) rendered from the drafts, falling back to published.
// Admin-only: the proxy 404s /admin-preview for everyone else (ADMIN_PATHS),
// and this page checks again. Dynamic, never cached, never indexed.

type Props = {
  params: Promise<{ slug: string }>
  /** `?template=<id>`: show the page in that preset instead of its own (the template editor's preview). */
  searchParams: Promise<{ template?: string }>
}

export const metadata: Metadata = { title: 'Draft preview', robots: { index: false, follow: false } }

export function generateStaticParams() {
  return GBP_PAGES.map((page) => ({ slug: page.slug }))
}

export default function GbpPreviewPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={null}>
      <Preview params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Preview({ params, searchParams }: Props) {
  if (!(await hasAdminAccess())) notFound()
  const [{ slug }, query] = await Promise.all([params, searchParams])
  const [page, shared, reviews] = await Promise.all([readGbpPageState(slug), readGbpSharedState(), getReviews()])
  if (!page) notFound()
  // The asked-for preset when it is a real one, else the page's own (draft included).
  const templateId = query.template && GBP_TEMPLATE_IDS.includes(query.template) ? query.template : page.value.template
  const preset = gbpTemplatePreset(templateId)
  const template = await readGbpTemplateState(preset.id)
  return (
    <>
      <p className="sticky top-0 z-50 bg-amber-400 px-4 py-1.5 text-center text-xs font-bold text-black">
        Draft preview · {preset.name} template{page.hasDraft || shared.hasDraft || template.hasDraft ? ' (includes unpublished drafts)' : ' (no drafts: this is what is published)'}
      </p>
      <GbpTemplate page={page.value} shared={shared.value} template={template.value} reviews={reviews} />
    </>
  )
}
