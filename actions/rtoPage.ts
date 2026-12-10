'use server'

import { updateTag } from 'next/cache'
import { notFound } from 'next/navigation'
import { CACHE_TAGS } from '@/config/cache'
import { currentAdminUser } from '@/lib/adminGuard'
import { conformRtoPage } from '@/lib/rtoPageValidate'
import { discardRtoPageDraft, publishRtoPageDraft, readRtoPageState, saveRtoPageDraft } from '@/services/rtoPage.service'
import type { AdminActionResult } from '@/components/admin/EditorShell'

// Admin → Rent-To-Own Page (app/admin/rto-page). Every action checks for an
// admin itself: the admin layout's gate doesn't cover a Server Action, which
// is its own endpoint. Drafts are saved validated (lib/rtoPageValidate.ts);
// Publish copies the draft over the live record and refreshes the page
// (updateTag, so the admin sees it on the next load).

async function admin(): Promise<string> {
  const user = await currentAdminUser()
  if (!user) notFound()
  return user
}

const ok = (): AdminActionResult => ({ ok: true, at: new Date().toISOString() })

export async function saveRtoPageDraftAction(data: Record<string, unknown>): Promise<AdminActionResult> {
  const by = await admin()
  const state = await readRtoPageState()
  await saveRtoPageDraft(conformRtoPage(data, state.value), by)
  return ok()
}

export async function publishRtoPageAction(): Promise<AdminActionResult> {
  const by = await admin()
  if (!(await publishRtoPageDraft(by))) return { ok: false, error: 'Nothing to publish: there is no draft.' }
  updateTag(CACHE_TAGS.RTO_PAGE)
  return ok()
}

export async function discardRtoPageAction(): Promise<AdminActionResult> {
  await admin()
  await discardRtoPageDraft()
  return ok()
}
