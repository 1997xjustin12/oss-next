import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, OUTAGE_CACHE_LIFE } from '@/config/cache'
import { SITE_URL } from '@/config/site'
import { ROBOTS_DEFAULT, conformRobotsSettings, type RobotsSettings } from '@/lib/robots'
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
 * Admin → Robots.txt: the settings' draft, published copy and history in
 * Redis (lib/siteRecords.ts), and the published copy as /robots.txt reads it.
 */

const conform = (raw: unknown) => conformRobotsSettings(raw, SITE_URL)

export function readRobotsState(): Promise<SiteRecordState<RobotsSettings>> {
  return readSiteRecordState('robots', conform, ROBOTS_DEFAULT)
}

export function saveRobotsDraft(settings: RobotsSettings, by: string): Promise<void> {
  return saveSiteRecordDraft('robots', settings, by)
}

export function discardRobotsDraft(): Promise<void> {
  return discardSiteRecordDraft('robots')
}

export function publishRobotsDraft(by: string): Promise<boolean> {
  return publishSiteRecordDraft('robots', conform, by, ROBOTS_DEFAULT)
}

export function readRobotsHistory() {
  return readSiteRecordHistory('robots', conform)
}

export function readRobotsVersion(index: number): Promise<RobotsSettings | null> {
  return readSiteRecordVersion('robots', index, conform)
}

/**
 * The published settings, cached; a publish refreshes them (updateTag).
 *
 * While Redis is unreachable, or if the stored record no longer passes its
 * checks: the code's defaults, kept only briefly. The defaults are the safe
 * side: every search engine allowed, the private paths kept out.
 */
export async function getPublishedRobotsSettings(): Promise<RobotsSettings> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.ROBOTS)
  try {
    const raw = envelopeData(await getRedisClient().get<unknown>(siteRecordKey('robots')))
    const settings = raw === null ? ROBOTS_DEFAULT : conform(raw)
    if (settings === null) {
      console.error('[robots] the published settings no longer pass their checks; serving the defaults')
      cacheLife(OUTAGE_CACHE_LIFE)
      return ROBOTS_DEFAULT
    }
    cacheLife('hours')
    return settings
  } catch {
    cacheLife(OUTAGE_CACHE_LIFE)
    return ROBOTS_DEFAULT
  }
}
