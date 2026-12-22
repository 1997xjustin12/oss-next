import { getRedisClient } from '@/lib/redis'
import { envelopeData, siteRecordKey, type SiteRecordEnvelope, type SiteRecordName } from '@/lib/siteRecords'

/**
 * Draft → publish → history for the site-wide records (lib/siteRecords.ts):
 * Admin → Redirects and Admin → Robots.txt. Admin-only callers, uncached.
 * Callers validate before they save; every read is conformed again, so a
 * record changed in Redis by hand is checked like one saved here.
 */

/** Earlier published copies kept per record, newest first. */
export const SITE_RECORD_HISTORY_MAX = 10

export type SiteRecordState<T> = {
  /** The draft if there is one, else the published copy, else the default: what the editor shows. */
  value: T
  /** What visitors get now (else the default). */
  published: T
  hasDraft: boolean
  hasPublished: boolean
  draftUpdatedAt?: string
  draftUpdatedBy?: string
  publishedAt?: string
  publishedBy?: string
}

export type SiteRecordVersion<T> = { data: T; updatedAt: string; updatedBy: string }

function stamps(raw: unknown): { updatedAt?: string; updatedBy?: string } {
  if (!raw || typeof raw !== 'object') return {}
  const { updatedAt, updatedBy } = raw as Record<string, unknown>
  return { updatedAt: typeof updatedAt === 'string' ? updatedAt : undefined, updatedBy: typeof updatedBy === 'string' ? updatedBy : undefined }
}

function envelope<T>(data: T, by: string): SiteRecordEnvelope<T> {
  return { data, updatedAt: new Date().toISOString(), updatedBy: by }
}

export async function readSiteRecordState<T>(name: SiteRecordName, conform: (raw: unknown) => T | null, fallback: T): Promise<SiteRecordState<T>> {
  const redis = getRedisClient()
  const [draftRaw, publishedRaw] = await Promise.all([redis.get<unknown>(siteRecordKey(name, 'draft')), redis.get<unknown>(siteRecordKey(name))])
  const published = publishedRaw === null ? null : conform(envelopeData(publishedRaw))
  const draft = draftRaw === null ? null : conform(envelopeData(draftRaw))
  return {
    value: draft ?? published ?? fallback,
    published: published ?? fallback,
    hasDraft: draft !== null,
    hasPublished: published !== null,
    draftUpdatedAt: draft !== null ? stamps(draftRaw).updatedAt : undefined,
    draftUpdatedBy: draft !== null ? stamps(draftRaw).updatedBy : undefined,
    publishedAt: published !== null ? stamps(publishedRaw).updatedAt : undefined,
    publishedBy: published !== null ? stamps(publishedRaw).updatedBy : undefined,
  }
}

export async function saveSiteRecordDraft<T>(name: SiteRecordName, data: T, by: string): Promise<void> {
  await getRedisClient().set(siteRecordKey(name, 'draft'), envelope(data, by))
}

export async function discardSiteRecordDraft(name: SiteRecordName): Promise<void> {
  await getRedisClient().del(siteRecordKey(name, 'draft'))
}

/**
 * Puts the draft live: the copy visitors had is pushed onto the history (so
 * it can be put back), the draft becomes the published copy and is dropped.
 * Before the first publish visitors had the built-in default, so that is what
 * goes onto the history then (with no date or author: see isBuiltInVersion).
 * The draft is checked again first. False when there is no draft or it no
 * longer passes.
 */
export async function publishSiteRecordDraft<T>(name: SiteRecordName, conform: (raw: unknown) => T | null, by: string, fallback: T): Promise<boolean> {
  const redis = getRedisClient()
  const [draftRaw, publishedRaw] = await Promise.all([redis.get<unknown>(siteRecordKey(name, 'draft')), redis.get<unknown>(siteRecordKey(name))])
  if (draftRaw === null) return false
  const data = conform(envelopeData(draftRaw))
  if (data === null) return false
  const replaced: SiteRecordEnvelope<unknown> = publishedRaw !== null ? (publishedRaw as SiteRecordEnvelope<unknown>) : { data: fallback, updatedAt: '', updatedBy: '' }
  await redis.lpush(siteRecordKey(name, 'history'), replaced)
  await redis.ltrim(siteRecordKey(name, 'history'), 0, SITE_RECORD_HISTORY_MAX - 1)
  await redis.set(siteRecordKey(name), envelope(data, by))
  await redis.del(siteRecordKey(name, 'draft'))
  return true
}

/** The history entry for the built-in default that the first publish replaced. */
export function isBuiltInVersion(version: { updatedAt: string; updatedBy: string }): boolean {
  return !version.updatedAt && !version.updatedBy
}

/** Earlier published copies, newest first; ones that no longer pass are left out. */
export async function readSiteRecordHistory<T>(name: SiteRecordName, conform: (raw: unknown) => T | null): Promise<(SiteRecordVersion<T> & { index: number })[]> {
  const raw = await getRedisClient().lrange<unknown>(siteRecordKey(name, 'history'), 0, SITE_RECORD_HISTORY_MAX - 1)
  return raw.flatMap((entry, index) => {
    const data = conform(envelopeData(entry))
    const { updatedAt, updatedBy } = stamps(entry)
    return data === null ? [] : [{ data, updatedAt: updatedAt ?? '', updatedBy: updatedBy ?? '', index }]
  })
}

/** One earlier copy (by its place in the history), or null. */
export async function readSiteRecordVersion<T>(name: SiteRecordName, index: number, conform: (raw: unknown) => T | null): Promise<T | null> {
  if (!Number.isInteger(index) || index < 0 || index >= SITE_RECORD_HISTORY_MAX) return null
  const entry = await getRedisClient().lindex(siteRecordKey(name, 'history'), index)
  return entry === null ? null : conform(envelopeData(entry))
}
