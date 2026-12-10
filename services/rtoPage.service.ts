import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, SHELL_OUTAGE_CACHE_LIFE } from '@/config/cache'
import { STORE_KEY } from '@/config/store'
import { getRedisClient } from '@/lib/redis'
import { RTO_PAGE_DEFAULT } from '@/lib/data/rtoPageTemplate'
import { conformRtoPage } from '@/lib/rtoPageValidate'
import type { RtoPageTemplate } from '@/types/rtoPage'

/**
 * The rent-to-own page's template (Admin → Rent-To-Own Page), in Redis:
 *
 *   oss-next:<store>:rto-page          what visitors see (published)
 *   oss-next:<store>:rto-page:draft    what the admin is editing
 *
 * Records are envelopes `{ data, updatedAt, updatedBy }`, as the all-city and
 * GBP records are, and every read goes through lib/rtoPageValidate.ts. No
 * record: the code's template (lib/data/rtoPageTemplate.ts).
 * docs/reference/rent-to-own-financing-page.md §3.2–3.3.
 */

const KEY = `oss-next:${STORE_KEY}:rto-page`
const DRAFT_KEY = `${KEY}:draft`

type Envelope = { data: unknown; updatedAt: string; updatedBy: string }

function unwrap(raw: unknown): Envelope | null {
  if (!raw || typeof raw !== 'object' || !('data' in raw)) return null
  const r = raw as Partial<Envelope>
  return { data: r.data, updatedAt: String(r.updatedAt ?? ''), updatedBy: String(r.updatedBy ?? '') }
}

/**
 * What the page renders: the published template. Cached for days and shared;
 * Publish (or Admin → Cache, "Rent-To-Own Page") refreshes it at once. While
 * Redis can't be read, the code's template renders, cached only briefly.
 */
export async function getRtoPage(): Promise<RtoPageTemplate> {
  'use cache: remote'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.RTO_PAGE)
  try {
    const record = unwrap(await getRedisClient().get<unknown>(KEY))
    cacheLife('days')
    return conformRtoPage(record?.data)
  } catch (error) {
    console.error('[rto-page] failed reading the template', error)
    cacheLife(SHELL_OUTAGE_CACHE_LIFE)
    return RTO_PAGE_DEFAULT
  }
}

// ─── Admin: draft and publishing (uncached, admin-only callers) ──────────────

export type RtoPageState = {
  /** The draft if there is one, else the published copy (else the code's): what the editor shows. */
  value: RtoPageTemplate
  /** What visitors see now: the editor marks what the draft changes. */
  published: RtoPageTemplate
  hasDraft: boolean
  draftUpdatedAt?: string
  draftUpdatedBy?: string
  publishedAt?: string
  publishedBy?: string
}

export async function readRtoPageState(): Promise<RtoPageState> {
  const redis = getRedisClient()
  const [draftRaw, publishedRaw] = await Promise.all([redis.get<unknown>(DRAFT_KEY), redis.get<unknown>(KEY)])
  const draft = unwrap(draftRaw)
  const published = unwrap(publishedRaw)
  const live = conformRtoPage(published?.data)
  return {
    value: draft ? conformRtoPage(draft.data, live) : live,
    published: live,
    hasDraft: !!draft,
    draftUpdatedAt: draft?.updatedAt || undefined,
    draftUpdatedBy: draft?.updatedBy || undefined,
    publishedAt: published?.updatedAt || undefined,
    publishedBy: published?.updatedBy || undefined,
  }
}

/** Saves a draft. The caller validates first. */
export async function saveRtoPageDraft(data: RtoPageTemplate, by: string): Promise<void> {
  await getRedisClient().set(DRAFT_KEY, { data, updatedAt: new Date().toISOString(), updatedBy: by })
}

/** Copies the draft over the published record and drops the draft. False when there was no draft. */
export async function publishRtoPageDraft(by: string): Promise<boolean> {
  const redis = getRedisClient()
  const draft = unwrap(await redis.get<unknown>(DRAFT_KEY))
  if (!draft) return false
  await redis.set(KEY, { data: conformRtoPage(draft.data), updatedAt: new Date().toISOString(), updatedBy: by })
  await redis.del(DRAFT_KEY)
  return true
}

export async function discardRtoPageDraft(): Promise<void> {
  await getRedisClient().del(DRAFT_KEY)
}
