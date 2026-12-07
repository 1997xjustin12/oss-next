import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { discardGbpLocationAction, publishGbpLocationAction, saveGbpContentDraftAction } from '@/actions/gbp'
import { ADMIN_ROUTES } from '@/config/admin'
import { GBP_ROUTE_SEGMENTS } from '@/config/routes'
import { GBP_PAGES } from '@/lib/data/gbpPages'
import { GBP_DEFAULT_TEMPLATE_ID } from '@/lib/data/gbpTemplate'
import { gbpPageLabel } from '@/lib/gbp'
import { gbpContentKeys, pickKeys } from '@/lib/gbpAdmin'
import { readGbpPageState } from '@/services/gbp.service'
import { GbpContentEditor } from '../_components/GbpContentEditor'
import { GbpLocationNav } from '../_components/GbpLocationNav'
import { editorStatus } from '@/lib/adminStatus'

type Props = { params: Promise<{ slug: string }> }

export const metadata: Metadata = { title: 'GBP page content', robots: { index: false, follow: false } }

export function generateStaticParams() {
  return GBP_PAGES.map((page) => ({ slug: page.slug }))
}

export default function GbpContentPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-sm text-theme-muted">Loading…</p>}>
      <Editor params={params} />
    </Suspense>
  )
}

async function Editor({ params }: Props) {
  const { slug } = await params
  const state = await readGbpPageState(slug)
  if (!state) notFound()
  const label = gbpPageLabel(state.value)

  return (
    <>
      <GbpLocationNav slug={slug} label={label} current="content" live={(GBP_ROUTE_SEGMENTS as readonly string[]).includes(slug)} />
      <GbpContentEditor
        label={label}
        // A page without a template uses Classic; show it, so the picker has a value.
        initialValue={pickKeys({ ...state.value, template: state.value.template ?? GBP_DEFAULT_TEMPLATE_ID }, gbpContentKeys(state.value))}
        hasDraft={state.hasDraft}
        status={editorStatus(state)}
        previewHref={ADMIN_ROUTES.GBP_PREVIEW(slug)}
        save={saveGbpContentDraftAction.bind(null, slug)}
        publish={publishGbpLocationAction.bind(null, slug)}
        discard={discardGbpLocationAction.bind(null, slug)}
      />
    </>
  )
}
