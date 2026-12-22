'use server'

import { updateTag } from 'next/cache'
import { notFound } from 'next/navigation'
import { CACHE_TAGS } from '@/config/cache'
import { ROUTES } from '@/config/routes'
import { SITE_URL } from '@/config/site'
import { currentAdminUser } from '@/lib/adminGuard'
import { forgetRedirects } from '@/lib/redirectRules'
import { REDIRECTS_MAX, checkRedirects, normalizeRedirectSource, normalizeRedirectTarget, isExternalTarget, type RedirectRowInput } from '@/lib/redirects'
import { OPEN_DEV_BOX_REFUSAL, isOpenDevBoxOnLiveData } from '@/lib/siteRecords'
import { readAllCityOldUrlsState } from '@/services/allCity.service'
import { discardRedirectsDraft, publishRedirectsDraft, readRedirectsState, readRedirectsVersion, saveRedirectsDraft } from '@/services/redirects.service'
import type { AdminActionResult } from '@/components/admin/EditorShell'

// Mutations behind Admin → Redirects (app/admin/redirects). Every action checks
// for an admin itself: the admin layout's gate doesn't cover a Server Action,
// which is its own endpoint. Input is checked here with the same rules the
// editor shows (lib/redirects.ts); the editor's own checks are only a help.

async function admin(): Promise<string> {
  const user = await currentAdminUser()
  if (!user) notFound()
  return user
}

/** An admin who may change the record from here: null, or why not (lib/siteRecords.ts). */
async function writer(): Promise<{ by: string; refusal: AdminActionResult | null }> {
  const by = await admin()
  return { by, refusal: isOpenDevBoxOnLiveData() ? fail(OPEN_DEV_BOX_REFUSAL) : null }
}

const ok = (): AdminActionResult => ({ ok: true, at: new Date().toISOString() })
const fail = (error: string): AdminActionResult => ({ ok: false, error })

function failList(verb: string, errors: string[]): AdminActionResult {
  const shown = errors.slice(0, 8).join(' ')
  return fail(`${verb} ${shown}${errors.length > 8 ? ` …and ${errors.length - 8} more.` : ''}`)
}

/**
 * The other redirect list, All City Pages → Old URL redirects (draft or live):
 * the old addresses it already sends somewhere, and the /all-city/ pages it
 * sends them to. That list checks against this one the same way
 * (actions/allCityPages.ts), so neither can make a loop or hide the other.
 */
async function cityLists(): Promise<{ reserved: Map<string, string>; reservedTargets: Map<string, string> }> {
  const state = await readAllCityOldUrlsState()
  const rows = [...state.published, ...state.value]
  return {
    reserved: new Map(rows.map((row) => [row.from, ROUTES.ALL_CITY(row.to)])),
    reservedTargets: new Map(rows.flatMap((row) => {
      const key = normalizeRedirectSource(ROUTES.ALL_CITY(row.to))
      return key ? [[key, row.from] as [string, string]] : []
    })),
  }
}

export async function saveRedirectsDraftAction(input: RedirectRowInput[]): Promise<AdminActionResult> {
  const { by, refusal } = await writer()
  if (refusal) return refusal
  if (!Array.isArray(input)) return fail('Not saved: the list is not valid.')
  // Checked before anything else touches it: a list this long was not typed.
  if (input.length > REDIRECTS_MAX + 500) return fail(`Not saved: at most ${REDIRECTS_MAX} redirects.`)
  const { rows, errors } = checkRedirects(input, { siteOrigin: SITE_URL, ...(await cityLists()) })
  if (errors.length) return failList('Not saved.', errors)
  await saveRedirectsDraft(rows, by)
  return ok()
}

export async function publishRedirectsAction(): Promise<AdminActionResult> {
  const { by, refusal } = await writer()
  if (refusal) return refusal
  // Checked again as a whole: the other list may have changed since the draft
  // was saved, and a draft loaded from the history was only checked row by row.
  const state = await readRedirectsState()
  if (!state.hasDraft) return fail('Nothing to publish: there is no draft.')
  const { errors } = checkRedirects(state.value, { siteOrigin: SITE_URL, ...(await cityLists()) })
  if (errors.length) return failList('Not published.', errors)
  if (!(await publishRedirectsDraft(by))) return fail('Nothing to publish: there is no draft.')
  // Server-side readers here (currentPath) read the list again at once; the proxy, bundled
  // apart, within its one-minute cache (lib/redirectRules.ts).
  forgetRedirects()
  updateTag(CACHE_TAGS.REDIRECTS)
  return ok()
}

export async function discardRedirectsDraftAction(): Promise<AdminActionResult> {
  const { refusal } = await writer()
  if (refusal) return refusal
  await discardRedirectsDraft()
  return ok()
}

/** An earlier published list becomes the draft, to check and publish again. */
export async function restoreRedirectsVersionAction(index: number): Promise<AdminActionResult> {
  const { by, refusal } = await writer()
  if (refusal) return refusal
  const version = await readRedirectsVersion(Number(index))
  if (!version) return fail('That version is no longer in the history.')
  await saveRedirectsDraft(version, by)
  return ok()
}

export type TargetCheck = number | 'error' | 'external'

/** How many destinations one click checks, and how many at once. */
const CHECK_MAX = 300
const CHECK_PARALLEL = 6
const CHECK_TIMEOUT_MS = 8_000

/**
 * Do these destinations answer? Each path is fetched from this site's own
 * public origin (SITE_URL) and its status reported: 200, a redirect, 404.
 *
 * Only paths on this site are fetched, and the URL is built here from
 * SITE_URL, never from the input's host, so this cannot be used to make the
 * server request anything else (SSRF). Another site's address is reported as
 * `external`, unchecked. Redirects are not followed.
 */
export async function checkRedirectTargetsAction(targets: unknown): Promise<{ ok: true; results: Record<string, TargetCheck> } | { ok: false; error: string }> {
  await admin()
  if (!Array.isArray(targets)) return { ok: false, error: 'Nothing to check.' }
  const unique = [...new Set(targets.filter((t): t is string => typeof t === 'string'))]
  if (unique.length > CHECK_MAX) return { ok: false, error: `At most ${CHECK_MAX} destinations at a time; search to narrow the list first.` }

  const origin = new URL(SITE_URL).origin
  const results: Record<string, TargetCheck> = {}
  const queue = [...unique]

  async function worker() {
    for (let target = queue.shift(); target !== undefined; target = queue.shift()) {
      const normalized = normalizeRedirectTarget(target, SITE_URL)
      if (!normalized) {
        results[target] = 'error'
        continue
      }
      if (isExternalTarget(normalized)) {
        results[target] = 'external'
        continue
      }
      const url = new URL(normalized, origin)
      if (url.origin !== origin) {
        results[target] = 'error'
        continue
      }
      try {
        const response = await fetch(url, {
          method: 'GET',
          redirect: 'manual',
          cache: 'no-store',
          signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
          headers: { 'User-Agent': 'OnsiteAdmin-RedirectCheck/1.0' },
        })
        results[target] = response.status
        await response.body?.cancel()
      } catch {
        results[target] = 'error'
      }
    }
  }

  await Promise.all(Array.from({ length: CHECK_PARALLEL }, worker))
  return { ok: true, results }
}
