import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RentalPageBody } from '@/components/rental/RentalPageBody'
import { hasAdminAccess } from '@/lib/adminGuard'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { getConfiguratorProducts, getLowestCompareOffer } from '@/services/configurator.service'
import { readRentalPageState } from '@/services/rentalPage.service'
import { getReviews } from '@/services/review.service'

// Admin → Rental Page's draft preview: the real page's sections rendered from
// the draft, falling back to published. Admin-only: the proxy 404s
// /admin-preview for everyone else (ADMIN_PATHS), and this page checks again.
// Dynamic, never cached, never indexed; no JSON-LD and no page scripts.
//
// The draft's top bar is drawn under the menu: the bar above it is the site
// layout's, which shows the published bar.

export const metadata: Metadata = { title: 'Draft preview', robots: { index: false, follow: false } }

export default function RentalPreviewPage() {
  return (
    <Suspense fallback={null}>
      <Preview />
    </Suspense>
  )
}

async function Preview() {
  if (!(await hasAdminAccess())) notFound()
  const [state, reviews, initialProducts, lowestOffer] = await Promise.all([
    readRentalPageState(),
    getReviews(),
    getConfiguratorProducts(DEFAULT_LOCATION, 'rental').catch(() => null),
    getLowestCompareOffer(),
  ])

  return (
    <div className="page-fill bg-white dark:bg-neutral-950">
      <p className="sticky top-0 z-50 bg-amber-400 px-4 py-1.5 text-center text-xs font-bold text-black">
        Draft preview{state.hasDraft ? ' (includes unpublished changes)' : ' (no draft: this is what is published)'}. The top bar shows under the menu here; on the page it sits above it.
      </p>
      <RentalPageBody template={state.value} reviews={reviews} initialProducts={initialProducts} lowestOffer={lowestOffer} topBar="inline" />
    </div>
  )
}
