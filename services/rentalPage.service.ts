import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, SHELL_OUTAGE_CACHE_LIFE } from '@/config/cache'
import { STORE_KEY } from '@/config/store'
import { getRedisClient } from '@/lib/redis'
import { RENTAL_PAGE_DEFAULT, RENTAL_TOP_BAR_DEFAULT } from '@/lib/data/rentalPageTemplate'
import { conformRentalPage, sameTopBar } from '@/lib/rentalPageValidate'
import type { RentalPageTemplate, RentalTopBarProps } from '@/types/rentalPage'

/**
 * The rental page's template (Admin → Rental Page), in Redis:
 *
 *   oss-next:<store>:rental-page          what visitors see (published)
 *   oss-next:<store>:rental-page:draft    what the admin is editing
 *
 * Records are envelopes `{ data, updatedAt, updatedBy }`, as the rent-to-own
 * page's are, and every read goes through lib/rentalPageValidate.ts. No
 * record: the code's template (lib/data/rentalPageTemplate.ts).
 * docs/reference/shipping-container-rental-page.md §3.2–3.3.
 */

const KEY = `oss-next:${STORE_KEY}:rental-page`
const DRAFT_KEY = `${KEY}:draft`

type Envelope = { data: unknown; updatedAt: string; updatedBy: string }

function unwrap(raw: unknown): Envelope | null {
  if (!raw || typeof raw !== 'object' || !('data' in raw)) return null
  const r = raw as Partial<Envelope>
  return { data: r.data, updatedAt: String(r.updatedAt ?? ''), updatedBy: String(r.updatedBy ?? '') }
}

/**
 * What the page renders: the published template. Cached for days and shared;
 * Publish (or Admin → Cache, "Rental Page") refreshes it at once. While Redis
 * can't be read, the code's template renders, cached only briefly.
 */
export async function getRentalPage(): Promise<RentalPageTemplate> {
  'use cache: remote'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.RENTAL_PAGE)
  try {
    const record = unwrap(await getRedisClient().get<unknown>(KEY))
    cacheLife('days')
    return conformRentalPage(record?.data)
  } catch (error) {
    console.error('[rental-page] failed reading the template', error)
    cacheLife(SHELL_OUTAGE_CACHE_LIFE)
    return RENTAL_PAGE_DEFAULT
  }
}

/**
 * The top bar alone, for the site layout (components/layout/TopBar.tsx).
 *
 * The layout is part of every page, so whatever tags this read carries, every
 * page carries. Hence its own tag, `rental-top-bar`, and not `rental-page`:
 * publishing the rental page refreshes every page's bar only when the bar
 * changed (publishRentalPageDraft). And on a Redis failure the default bar is
 * kept for an hour, not the shell-outage minutes, so a blip during a build
 * doesn't shorten every page's cache life.
 */
export async function getRentalTopBar(): Promise<RentalTopBarProps> {
  'use cache: remote'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.RENTAL_TOP_BAR)
  try {
    const record = unwrap(await getRedisClient().get<unknown>(KEY))
    cacheLife('days')
    return conformRentalPage(record?.data).topBar
  } catch (error) {
    console.error('[rental-page] failed reading the top bar', error)
    cacheLife('hours')
    return RENTAL_TOP_BAR_DEFAULT
  }
}

// ─── Admin: draft and publishing (uncached, admin-only callers) ──────────────

export type RentalPageState = {
  /** The draft if there is one, else the published copy (else the code's): what the editor shows. */
  value: RentalPageTemplate
  /** What visitors see now: the editor marks what the draft changes. */
  published: RentalPageTemplate
  hasDraft: boolean
  draftUpdatedAt?: string
  draftUpdatedBy?: string
  publishedAt?: string
  publishedBy?: string
}

export async function readRentalPageState(): Promise<RentalPageState> {
  const redis = getRedisClient()
  const [draftRaw, publishedRaw] = await Promise.all([redis.get<unknown>(DRAFT_KEY), redis.get<unknown>(KEY)])
  const draft = unwrap(draftRaw)
  const published = unwrap(publishedRaw)
  const live = conformRentalPage(published?.data)
  return {
    value: draft ? conformRentalPage(draft.data, live) : live,
    published: live,
    hasDraft: !!draft,
    draftUpdatedAt: draft?.updatedAt || undefined,
    draftUpdatedBy: draft?.updatedBy || undefined,
    publishedAt: published?.updatedAt || undefined,
    publishedBy: published?.updatedBy || undefined,
  }
}

/** Saves a draft. The caller validates first. */
export async function saveRentalPageDraft(data: RentalPageTemplate, by: string): Promise<void> {
  await getRedisClient().set(DRAFT_KEY, { data, updatedAt: new Date().toISOString(), updatedBy: by })
}

/**
 * Copies the draft over the published record and drops the draft. Null when
 * there was no draft; else whether the top bar changed (so the caller knows to
 * refresh every page's bar).
 */
export async function publishRentalPageDraft(by: string): Promise<{ topBarChanged: boolean } | null> {
  const redis = getRedisClient()
  const [draftRaw, publishedRaw] = await Promise.all([redis.get<unknown>(DRAFT_KEY), redis.get<unknown>(KEY)])
  const draft = unwrap(draftRaw)
  if (!draft) return null
  const next = conformRentalPage(draft.data)
  const before = conformRentalPage(unwrap(publishedRaw)?.data)
  await redis.set(KEY, { data: next, updatedAt: new Date().toISOString(), updatedBy: by })
  await redis.del(DRAFT_KEY)
  return { topBarChanged: !sameTopBar(before.topBar, next.topBar) }
}

export async function discardRentalPageDraft(): Promise<void> {
  await getRedisClient().del(DRAFT_KEY)
}
