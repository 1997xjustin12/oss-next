import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ChevronRight, LayoutTemplate } from 'lucide-react'
import { ADMIN_ROUTES } from '@/config/admin'
import { GBP_PAGES } from '@/lib/data/gbpPages'
import { GBP_TEMPLATES, gbpTemplatePreset } from '@/lib/data/gbpTemplate'
import { gbpPageLabel } from '@/lib/gbp'
import { readGbpPageState, readGbpTemplateState } from '@/services/gbp.service'

export const metadata: Metadata = { title: 'GBP templates', robots: { index: false, follow: false } }

const BADGE = 'rounded-full px-2 py-0.5 text-[11px] font-bold'

/**
 * The template presets (lib/data/gbpTemplate.ts) and which GBP pages use each.
 * A page picks its preset on its Content screen ("Template").
 */
export default function GbpTemplatesPage() {
  return (
    <>
      <Link href={ADMIN_ROUTES.GBP} className="inline-flex items-center gap-1 text-sm text-theme-muted hover:text-theme-dark dark:text-neutral-400">
        <ArrowLeft className="h-4 w-4" />
        GBP Pages
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Templates</h1>
      <p className="mt-1 mb-5 max-w-2xl text-sm text-theme-muted dark:text-neutral-400">
        Each GBP page uses one template, picked on the page&rsquo;s Content screen. Editing a template changes every page that uses it.
      </p>
      <Suspense fallback={<p className="text-sm text-theme-muted">Loading…</p>}>
        <Presets />
      </Suspense>
    </>
  )
}

async function Presets() {
  const [states, pages] = await Promise.all([
    Promise.all(GBP_TEMPLATES.map((preset) => readGbpTemplateState(preset.id))),
    Promise.all(GBP_PAGES.map(async (seed) => (await readGbpPageState(seed.slug))?.value ?? seed)),
  ])

  return (
    <ul className="space-y-3">
      {GBP_TEMPLATES.map((preset, i) => {
        // A page's published choice; its draft's shows once published.
        const users = pages.filter((page) => gbpTemplatePreset(page.template).id === preset.id)
        return (
          <li key={preset.id}>
            <Link
              href={ADMIN_ROUTES.GBP_TEMPLATE_EDIT(preset.id)}
              className="flex items-center gap-3 rounded-lg border border-theme-border bg-theme-bg p-4 hover:border-theme-primary dark:border-neutral-800 dark:bg-neutral-900"
            >
              <LayoutTemplate className="h-6 w-6 shrink-0 text-theme-primary" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-bold">
                  {preset.name}
                  {states[i].hasDraft && <span className={`${BADGE} bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300`}>Draft</span>}
                  {!states[i].publishedAt && <span className={`${BADGE} bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300`}>From code</span>}
                </span>
                <span className="block text-sm text-theme-muted dark:text-neutral-400">{preset.description}</span>
                <span className="mt-1 block text-xs text-theme-muted dark:text-neutral-500">
                  {users.length === 0 ? 'No page uses it yet.' : `Used by ${users.length}: ${users.map((page) => gbpPageLabel(page)).join(', ')}`}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-theme-muted" aria-hidden />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
