import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, SHELL_OUTAGE_CACHE_LIFE } from '@/config/cache'
import { GOOGLE_REVIEW_STATS } from '@/config/reviews'
import { getRedisClient } from '@/lib/redis'
import type { SchemaRatingFallback } from '@/lib/schema'

/**
 * Whether a container product with no reviews of its own carries the company's
 * Google rating as its schema `aggregateRating` (see `ratingFallbackNode` in
 * lib/schema.ts for what that is and the risk it carries).
 *
 * A runtime switch in Admin → Product Panel, the same arrangement as
 * lib/productPanel.ts, so it can be turned off the day Search Console reports a
 * manual action, without a deploy.
 *
 * **On unless switched off.** The client asked for it on (2026-12-28), so only
 * the "off" state is stored: no key means on, and switching back on deletes
 * the key.
 *
 * **Fails to off.** If Redis can't be read, the page leaves the fallback out
 * rather than risk emitting it after someone switched it off. The outage is
 * cached only briefly (SHELL_OUTAGE_CACHE_LIFE), so the real setting returns
 * within 15 minutes.
 */

const REDIS_KEY = 'oss-next:schema-rating-fallback'
const OFF_VALUE = 'off'

/** The fallback rating, or null when the switch is off. For product pages. */
export async function getSchemaRatingFallback(): Promise<SchemaRatingFallback | null> {
  'use cache: remote'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.SETTINGS)

  try {
    const off = (await getRedisClient().get(REDIS_KEY)) === OFF_VALUE
    cacheLife('hours')
    return off ? null : { value: GOOGLE_REVIEW_STATS.rating, count: GOOGLE_REVIEW_STATS.count }
  } catch (err) {
    console.error('[schema-rating] switch read failed, leaving the fallback out:', err)
    cacheLife(SHELL_OUTAGE_CACHE_LIFE)
    return null
  }
}

/**
 * The stored state, bypassing the cache, for the admin screen. Null when it
 * can't be read, so the screen can say so rather than show a guess.
 */
export async function readSchemaRatingFallbackFlag(): Promise<boolean | null> {
  try {
    return (await getRedisClient().get(REDIS_KEY)) !== OFF_VALUE
  } catch (err) {
    console.error('[schema-rating] switch read failed:', err)
    return null
  }
}

/** Flip the switch. Called by the admin Server Action. */
export async function setSchemaRatingFallback(on: boolean): Promise<void> {
  const redis = getRedisClient()
  if (on) await redis.del(REDIS_KEY)
  else await redis.set(REDIS_KEY, OFF_VALUE)
}
