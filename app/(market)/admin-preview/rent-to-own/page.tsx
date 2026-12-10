import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RtoPageBody } from '@/components/rentToOwn/RtoPageBody'
import { hasAdminAccess } from '@/lib/adminGuard'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { getConfiguratorProducts } from '@/services/configurator.service'
import { getReviews } from '@/services/review.service'
import { readRtoPageState } from '@/services/rtoPage.service'

// Admin → Rent-To-Own Page's draft preview: the real page's sections rendered
// from the draft, falling back to published. Admin-only: the proxy 404s
// /admin-preview for everyone else (ADMIN_PATHS), and this page checks again.
// Dynamic, never cached, never indexed; no JSON-LD and no page scripts.

export const metadata: Metadata = { title: 'Draft preview', robots: { index: false, follow: false } }

export default function RtoPreviewPage() {
  return (
    <Suspense fallback={null}>
      <Preview />
    </Suspense>
  )
}

async function Preview() {
  if (!(await hasAdminAccess())) notFound()
  const [state, reviews, initialProducts] = await Promise.all([
    readRtoPageState(),
    getReviews(),
    getConfiguratorProducts(DEFAULT_LOCATION, 'rto').catch(() => null),
  ])

  return (
    <div className="page-fill bg-white dark:bg-neutral-950">
      <p className="sticky top-0 z-50 bg-amber-400 px-4 py-1.5 text-center text-xs font-bold text-black">
        Draft preview{state.hasDraft ? ' (includes unpublished changes)' : ' (no draft: this is what is published)'}
      </p>
      <RtoPageBody template={state.value} reviews={reviews} initialProducts={initialProducts} />
    </div>
  )
}
