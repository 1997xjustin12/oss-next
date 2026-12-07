import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { ADMIN_ROUTES } from '@/config/admin'
import { GBP_TEMPLATES, gbpTemplatePreset } from '@/lib/data/gbpTemplate'
import { editorStatus } from '@/lib/adminStatus'
import { readGbpTemplateState } from '@/services/gbp.service'
import { GbpTemplateEditor } from '../../_components/GbpTemplateEditor'
import { gbpPreviewLocations } from '../../_components/gbpPreviewLocations'

type Props = { params: Promise<{ id: string }> }

export const metadata: Metadata = { title: 'GBP template', robots: { index: false, follow: false } }

export function generateStaticParams() {
  return GBP_TEMPLATES.map((preset) => ({ id: preset.id }))
}

/** One template preset's editor: its sections, styles, theme, header and footer. */
export default function GbpTemplatePage({ params }: Props) {
  return (
    <>
      <Link href={ADMIN_ROUTES.GBP_TEMPLATE} className="inline-flex items-center gap-1 text-sm text-theme-muted hover:text-theme-dark dark:text-neutral-400">
        <ArrowLeft className="h-4 w-4" />
        Templates
      </Link>
      <Suspense fallback={<p className="text-sm text-theme-muted">Loading…</p>}>
        <Editor params={params} />
      </Suspense>
    </>
  )
}

async function Editor({ params }: Props) {
  const { id } = await params
  if (!GBP_TEMPLATES.some((preset) => preset.id === id)) notFound()
  const preset = gbpTemplatePreset(id)
  const state = await readGbpTemplateState(id)
  const locations = gbpPreviewLocations()
  return (
    <>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Template: {preset.name}</h1>
      <p className="mt-1 mb-5 max-w-2xl text-sm text-theme-muted dark:text-neutral-400">
        {preset.description} Publishing changes every GBP page that uses this template. The preview shows any page in this template, whichever it uses.
      </p>
      <GbpTemplateEditor
        templateId={preset.id}
        seed={preset.seed}
        initialValue={state.value}
        published={state.published}
        hasDraft={state.hasDraft}
        status={editorStatus(state)}
        previewHref={ADMIN_ROUTES.GBP_PREVIEW(locations[0].slug, preset.id)}
        locations={locations}
      />
    </>
  )
}
