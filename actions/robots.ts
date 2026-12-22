'use server'

import { updateTag } from 'next/cache'
import { notFound } from 'next/navigation'
import { CACHE_TAGS } from '@/config/cache'
import { SITE_URL } from '@/config/site'
import { currentAdminUser } from '@/lib/adminGuard'
import { checkRobotsSettings } from '@/lib/robots'
import { OPEN_DEV_BOX_REFUSAL, isOpenDevBoxOnLiveData } from '@/lib/siteRecords'
import { discardRobotsDraft, publishRobotsDraft, readRobotsVersion, saveRobotsDraft } from '@/services/robots.service'
import type { AdminActionResult } from '@/components/admin/EditorShell'

// Mutations behind Admin → Robots.txt (app/admin/robots). Every action checks
// for an admin itself (a Server Action is its own endpoint), and the settings
// are checked here with the rules the editor shows (lib/robots.ts), the guard
// against keeping search engines out included.

async function admin(): Promise<string> {
  const user = await currentAdminUser()
  if (!user) notFound()
  return user
}

const ok = (): AdminActionResult => ({ ok: true, at: new Date().toISOString() })
const fail = (error: string): AdminActionResult => ({ ok: false, error })

/** An admin who may change the record from here: null, or why not (lib/siteRecords.ts). */
async function writer(): Promise<{ by: string; refusal: AdminActionResult | null }> {
  const by = await admin()
  return { by, refusal: isOpenDevBoxOnLiveData() ? fail(OPEN_DEV_BOX_REFUSAL) : null }
}

export async function saveRobotsDraftAction(input: unknown): Promise<AdminActionResult> {
  const { by, refusal } = await writer()
  if (refusal) return refusal
  const { value, errors } = checkRobotsSettings(input, SITE_URL)
  if (!value) return fail(`Not saved. ${errors.slice(0, 6).join(' ')}${errors.length > 6 ? ` …and ${errors.length - 6} more.` : ''}`)
  await saveRobotsDraft(value, by)
  return ok()
}

export async function publishRobotsAction(): Promise<AdminActionResult> {
  const { by, refusal } = await writer()
  if (refusal) return refusal
  if (!(await publishRobotsDraft(by))) return fail('Nothing to publish: there is no draft, or it no longer passes its checks.')
  updateTag(CACHE_TAGS.ROBOTS)
  return ok()
}

export async function discardRobotsDraftAction(): Promise<AdminActionResult> {
  const { refusal } = await writer()
  if (refusal) return refusal
  await discardRobotsDraft()
  return ok()
}

/** An earlier published version becomes the draft, to check and publish again. */
export async function restoreRobotsVersionAction(index: number): Promise<AdminActionResult> {
  const { by, refusal } = await writer()
  if (refusal) return refusal
  const version = await readRobotsVersion(Number(index))
  if (!version) return fail('That version is no longer in the history.')
  await saveRobotsDraft(version, by)
  return ok()
}
