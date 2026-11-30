import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, SHELL_OUTAGE_CACHE_LIFE } from '@/config/cache'
import { STORE_KEY } from '@/config/store'
import { conformPdpMediaRecord, isEmptyStemMedia, toPdpMediaOverrides } from '@/lib/pdpMedia'
import { getRedisClient } from '@/lib/redis'
import type { PdpMediaOverrides, PdpMediaRecord, PdpStemMedia } from '@/types/pdpMedia'

/**
 * Admin → Container Media, stored: one Redis record holding every stem's
 * settings (lib/pdpMedia.ts).
 *
 * The storefront reads it through `use cache: remote` under its own tag, as
 * lib/plpOrderSettings.ts does, and the admin save busts the tag, so a change
 * shows on the next request.
 *
 * **Fails to today's files.** If Redis cannot be read, there are no overrides:
 * every stem shows what it showed before this existed (public/resources/, else
 * the product's photos), cached briefly so the settings return soon after.
 */

const KEY = `oss-next:${STORE_KEY}:pdp-media`

/** What the storefront renders from: URLs per stem. Every page under (market) reads this once. */
export async function getPdpMediaOverrides(): Promise<PdpMediaOverrides> {
  'use cache: remote'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.PDP_MEDIA)
  try {
    const raw = await getRedisClient().get<unknown>(KEY)
    cacheLife('hours')
    return toPdpMediaOverrides(conformPdpMediaRecord(raw))
  } catch (err) {
    console.error('[pdp-media] read failed, using the site files:', err)
    cacheLife(SHELL_OUTAGE_CACHE_LIFE)
    return {}
  }
}

/**
 * The stored record, bypassing the cache, for the admin screens (which must
 * show what is stored) and the Media page's "in use" warning. `error` when
 * Redis could not be read.
 */
export async function readPdpMediaRecord(): Promise<{ record: PdpMediaRecord; error?: string }> {
  try {
    return { record: conformPdpMediaRecord(await getRedisClient().get<unknown>(KEY)) }
  } catch (err) {
    console.error('[pdp-media] admin read failed:', err)
    return { record: {}, error: err instanceof Error ? err.message : String(err) }
  }
}

/**
 * Set one stem's media, or clear it (`null`, or nothing set). Throws on a Redis
 * failure; the caller says so rather than pretending it saved.
 *
 * Read, change, write: two admins saving different stems in the same second
 * could lose one save. Acceptable for a screen a handful of people use.
 */
export async function savePdpStemMedia(stem: string, media: PdpStemMedia | null): Promise<void> {
  const redis = getRedisClient()
  const record = conformPdpMediaRecord(await redis.get<unknown>(KEY))
  if (!media || isEmptyStemMedia(media)) delete record[stem]
  else record[stem] = media
  if (Object.keys(record).length) await redis.set(KEY, record)
  else await redis.del(KEY)
}
