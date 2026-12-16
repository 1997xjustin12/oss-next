'use server'

import { revalidateTag, updateTag } from 'next/cache'
import { notFound } from 'next/navigation'
import { CACHE_TAGS } from '@/config/cache'
import { currentAdminUser } from '@/lib/adminGuard'
import { conformForSalePage } from '@/lib/forSalePageValidate'
import { discardForSalePageDraft, publishForSalePageDraft, readForSalePageState, saveForSalePageDraft } from '@/services/forSalePage.service'
import type { AdminActionResult } from '@/components/admin/EditorShell'

// Admin → For-Sale Page (app/admin/for-sale-page). Every action checks for an
// admin itself: the admin layout's gate doesn't cover a Server Action, which
// is its own endpoint. Drafts are saved validated (lib/forSalePageValidate.ts);
// Publish copies the draft over the live record and refreshes the page
// (updateTag, so the admin sees it on the next load). The top bar is on every
// page, so it is refreshed only when it changed, and in the background
// (stale-while-revalidate): expiring it at once would make the next visit to
// each of the site's thousands of pages wait for a full render.

async function admin(): Promise<string> {
  const user = await currentAdminUser()
  if (!user) notFound()
  return user
}

const ok = (): AdminActionResult => ({ ok: true, at: new Date().toISOString() })

export async function saveForSalePageDraftAction(data: Record<string, unknown>): Promise<AdminActionResult> {
  const by = await admin()
  const state = await readForSalePageState()
  await saveForSalePageDraft(conformForSalePage(data, state.value), by)
  return ok()
}

export async function publishForSalePageAction(): Promise<AdminActionResult> {
  const by = await admin()
  const result = await publishForSalePageDraft(by)
  if (!result) return { ok: false, error: 'Nothing to publish: there is no draft.' }
  updateTag(CACHE_TAGS.FOR_SALE_PAGE)
  if (result.topBarChanged) revalidateTag(CACHE_TAGS.FOR_SALE_TOP_BAR, 'max')
  return ok()
}

export async function discardForSalePageAction(): Promise<AdminActionResult> {
  await admin()
  await discardForSalePageDraft()
  return ok()
}
