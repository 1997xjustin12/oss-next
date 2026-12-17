import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { ExternalLink } from 'lucide-react'
import { ADMIN_ROUTES } from '@/config/admin'
import { ROUTES } from '@/config/routes'
import { STORE_KEY } from '@/config/store'
import { editorStatus } from '@/lib/adminStatus'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { getAccessoryOptions } from '@/services/accessoryCatalog.service'
import { readForSalePageState } from '@/services/forSalePage.service'
import { ForSalePageEditor } from './_components/ForSalePageEditor'

export const metadata: Metadata = { title: 'For-Sale Page', robots: { index: false, follow: false } }

/**
 * The for-sale page's template: its top bar, section order and visibility, and
 * the redesigned sections' content and colours. Its title, description and
 * scripts are on the Page Configurator. docs/reference/shipping-containers-for-sale-page.md §3.
 */
export default function ForSalePageAdmin() {
  return (
    <>
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">For-Sale Page</h1>
        <p className="mt-2 max-w-2xl text-sm text-theme-muted dark:text-neutral-400">
          Every change is a draft until you publish it; the preview shows the draft as visitors would see it. SEO fields and scripts are on the{' '}
          <Link href={ADMIN_ROUTES.PAGE_CONFIGURATOR} className="font-semibold text-theme-primary underline-offset-2 hover:underline">
            Page Configurator
          </Link>
          .{' '}
          <Link href={withTrailingSlash(ROUTES.FOR_SALE)} target="_blank" className="inline-flex items-center gap-1 font-semibold text-theme-primary underline-offset-2 hover:underline">
            Open the live page
            <ExternalLink aria-hidden className="h-3.5 w-3.5" />
          </Link>
          . Editing <span className="font-semibold text-theme-dark dark:text-neutral-200">{STORE_KEY}</span>.
        </p>
      </header>
      <Suspense fallback={<p className="text-sm text-theme-muted">Loading…</p>}>
        <Editor />
      </Suspense>
    </>
  )
}

async function Editor() {
  // At request time only: the accessory picker's options are a catalogue search,
  // and a slow search during `next build` would fail the whole build (16–17 Dec 2026).
  await connection()
  const [state, accessoryOptions] = await Promise.all([readForSalePageState(), getAccessoryOptions()])
  return (
    <ForSalePageEditor
      initialValue={state.value}
      published={state.published}
      hasDraft={state.hasDraft}
      status={editorStatus(state)}
      previewHref={ADMIN_ROUTES.FOR_SALE_PAGE_PREVIEW}
      accessoryOptions={accessoryOptions}
    />
  )
}
