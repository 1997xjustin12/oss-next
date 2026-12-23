import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, OUTAGE_CACHE_LIFE } from '@/config/cache'
import { SITE_URL } from '@/config/site'
import { REDIRECTS_DEFAULT } from '@/lib/data/redirectsDefault'
import { conformRedirects, type RedirectRule } from '@/lib/redirects'
import { getRedisClient } from '@/lib/redis'
import { envelopeData, siteRecordKey } from '@/lib/siteRecords'
import {
  discardSiteRecordDraft,
  publishSiteRecordDraft,
  readSiteRecordHistory,
  readSiteRecordState,
  readSiteRecordVersion,
  saveSiteRecordDraft,
  type SiteRecordState,
} from '@/services/siteRecords.service'

/**
 * Admin → Redirects: the list's draft, published copy and history in Redis
 * (lib/siteRecords.ts). The proxy reads the published list itself
 * (lib/redirectRules.ts); the sitemap reads it through getPublishedRedirects.
 */

const conform = (raw: unknown) => conformRedirects(raw, SITE_URL)

export function readRedirectsState(): Promise<SiteRecordState<RedirectRule[]>> {
  return readSiteRecordState('redirects', conform, [...REDIRECTS_DEFAULT])
}

export function saveRedirectsDraft(rules: RedirectRule[], by: string): Promise<void> {
  return saveSiteRecordDraft('redirects', rules, by)
}

export function discardRedirectsDraft(): Promise<void> {
  return discardSiteRecordDraft('redirects')
}

export function publishRedirectsDraft(by: string): Promise<boolean> {
  return publishSiteRecordDraft('redirects', conform, by, [...REDIRECTS_DEFAULT])
}

export function readRedirectsHistory() {
  return readSiteRecordHistory('redirects', conform)
}

export function readRedirectsVersion(index: number): Promise<RedirectRule[] | null> {
  return readSiteRecordVersion('redirects', index, conform)
}

/**
 * The published list, cached for rendering (the sitemap). Refreshed by a
 * publish (updateTag). While Redis is unreachable: the default list, kept only
 * briefly, so a blip does not stick.
 */
export async function getPublishedRedirects(): Promise<RedirectRule[]> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.REDIRECTS)
  try {
    const raw = envelopeData(await getRedisClient().get<unknown>(siteRecordKey('redirects')))
    const rules = raw === null ? [...REDIRECTS_DEFAULT] : (conform(raw) ?? [...REDIRECTS_DEFAULT])
    cacheLife('hours')
    return rules
  } catch {
    cacheLife(OUTAGE_CACHE_LIFE)
    return [...REDIRECTS_DEFAULT]
  }
}
