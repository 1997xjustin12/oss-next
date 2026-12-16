import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, SHELL_OUTAGE_CACHE_LIFE } from '@/config/cache'
import { STORE_KEY } from '@/config/store'
import { getRedisClient } from '@/lib/redis'
import { FOR_SALE_PAGE_DEFAULT, FOR_SALE_TOP_BAR_DEFAULT } from '@/lib/data/forSalePageTemplate'
import { conformForSalePage } from '@/lib/forSalePageValidate'
import { sameTopBar } from '@/lib/rentalPageValidate'
import type { ForSalePageTemplate, ForSaleTopBarProps } from '@/types/forSalePage'

/**
 * The for-sale page's template (Admin → For-Sale Page), in Redis:
 *
 *   oss-next:<store>:for-sale-page        what visitors see (published)
 *   oss-next:<store>:for-sale-page:draft  what the admin is editing
 *
 * Records are envelopes `{ data, updatedAt, updatedBy }`, as the rent-to-own
 * page's are, and every read goes through lib/forSalePageValidate.ts. No
 * record: the code's template (lib/data/forSalePageTemplate.ts).
 * docs/reference/shipping-containers-for-sale-page.md §3.2–3.3.
 */

const KEY = `oss-next:${STORE_KEY}:for-sale-page`
const DRAFT_KEY = `${KEY}:draft`

type Envelope = { data: unknown; updatedAt: string; updatedBy: string }

function unwrap(raw: unknown): Envelope | null {
  if (!raw || typeof raw !== 'object' || !('data' in raw)) return null
  const r = raw as Partial<Envelope>
  return { data: r.data, updatedAt: String(r.updatedAt ?? ''), updatedBy: String(r.updatedBy ?? '') }
}

/**
 * What the page renders: the published template. Cached for days and shared;
 * Publish (or Admin → Cache, "For-Sale Page") refreshes it at once. While Redis
 * can't be read, the code's template renders, cached only briefly.
 */
export async function getForSalePage(): Promise<ForSalePageTemplate> {
  'use cache: remote'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.FOR_SALE_PAGE)
  try {
    const record = unwrap(await getRedisClient().get<unknown>(KEY))
    cacheLife('days')
    return conformForSalePage(record?.data)
  } catch (error) {
    console.error('[for-sale-page] failed reading the template', error)
    cacheLife(SHELL_OUTAGE_CACHE_LIFE)
    return FOR_SALE_PAGE_DEFAULT
  }
}

/**
 * The top bar alone, for the site layout (components/layout/TopBar.tsx).
 *
 * The layout is part of every page, so whatever tags this read carries, every
 * page carries. Hence its own tag, `for-sale-top-bar`, and not `for-sale-page`:
 * publishing the for-sale page refreshes every page's bar only when the bar
 * changed (publishForSalePageDraft). And on a Redis failure the default bar is
 * kept for an hour, not the shell-outage minutes, so a blip during a build
 * doesn't shorten every page's cache life.
 */
export async function getForSaleTopBar(): Promise<ForSaleTopBarProps> {
  'use cache: remote'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.FOR_SALE_TOP_BAR)
  try {
    const record = unwrap(await getRedisClient().get<unknown>(KEY))
    cacheLife('days')
    return conformForSalePage(record?.data).topBar
  } catch (error) {
    console.error('[for-sale-page] failed reading the top bar', error)
    cacheLife('hours')
    return FOR_SALE_TOP_BAR_DEFAULT
  }
}

// ─── Admin: draft and publishing (uncached, admin-only callers) ──────────────

export type ForSalePageState = {
  /** The draft if there is one, else the published copy (else the code's): what the editor shows. */
  value: ForSalePageTemplate
  /** What visitors see now: the editor marks what the draft changes. */
  published: ForSalePageTemplate
  hasDraft: boolean
  draftUpdatedAt?: string
  draftUpdatedBy?: string
  publishedAt?: string
  publishedBy?: string
}

export async function readForSalePageState(): Promise<ForSalePageState> {
  const redis = getRedisClient()
  const [draftRaw, publishedRaw] = await Promise.all([redis.get<unknown>(DRAFT_KEY), redis.get<unknown>(KEY)])
  const draft = unwrap(draftRaw)
  const published = unwrap(publishedRaw)
  const live = conformForSalePage(published?.data)
  return {
    value: draft ? conformForSalePage(draft.data, live) : live,
    published: live,
    hasDraft: !!draft,
    draftUpdatedAt: draft?.updatedAt || undefined,
    draftUpdatedBy: draft?.updatedBy || undefined,
    publishedAt: published?.updatedAt || undefined,
    publishedBy: published?.updatedBy || undefined,
  }
}

/** Saves a draft. The caller validates first. */
export async function saveForSalePageDraft(data: ForSalePageTemplate, by: string): Promise<void> {
  await getRedisClient().set(DRAFT_KEY, { data, updatedAt: new Date().toISOString(), updatedBy: by })
}

/**
 * Copies the draft over the published record and drops the draft. Null when
 * there was no draft; else whether the top bar changed (so the caller knows to
 * refresh every page's bar).
 */
export async function publishForSalePageDraft(by: string): Promise<{ topBarChanged: boolean } | null> {
  const redis = getRedisClient()
  const [draftRaw, publishedRaw] = await Promise.all([redis.get<unknown>(DRAFT_KEY), redis.get<unknown>(KEY)])
  const draft = unwrap(draftRaw)
  if (!draft) return null
  const next = conformForSalePage(draft.data)
  const before = conformForSalePage(unwrap(publishedRaw)?.data)
  await redis.set(KEY, { data: next, updatedAt: new Date().toISOString(), updatedBy: by })
  await redis.del(DRAFT_KEY)
  return { topBarChanged: !sameTopBar(before.topBar, next.topBar) }
}

export async function discardForSalePageDraft(): Promise<void> {
  await getRedisClient().del(DRAFT_KEY)
}
