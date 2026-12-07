import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, OUTAGE_CACHE_LIFE } from '@/config/cache'
import { getRedisClient } from '@/lib/redis'

/**
 * Is the AI assistant switched on at all? (Admin → AI Assistant, 2026-12-07.)
 *
 * The master switch for the whole app: off, the widget shows on no page and
 * POST /api/chat refuses every message, whatever the country switch says
 * (lib/chatCountries.ts, which only matters while this is on).
 *
 * **Off by default, and fails off.** Only the ON state is stored: no key means
 * "never switched on", so a fresh environment, a deleted key and a Redis
 * outage all mean the same safe thing — no model calls are spent. That is the
 * opposite of the country switch, which fails to its strict list: this switch
 * exists to stop the spend, so an unreadable switch must not start it.
 *
 * Redis is shared by every environment, so this one key switches the
 * assistant for production, previews and local boxes alike.
 */

const REDIS_KEY = 'oss-next:chat-enabled'

/** The only value stored. Switching off deletes the key. */
const ON_VALUE = 'on'

/**
 * Through the platform's shared cache, like the country switch; the admin
 * action busts CACHE_TAGS.SETTINGS, so a flip applies at once. A Redis failure
 * reads as off and is cached only briefly.
 */
export async function isChatEnabled(): Promise<boolean> {
  'use cache: remote'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.SETTINGS)

  try {
    const enabled = (await getRedisClient().get(REDIS_KEY)) === ON_VALUE
    cacheLife('hours')
    return enabled
  } catch (err) {
    // Fail off — see the module comment.
    console.error('[chat] on/off switch read failed, treating as off:', err)
    cacheLife(OUTAGE_CACHE_LIFE)
    return false
  }
}

/** Flip the switch. Called by the admin Server Action, which busts CACHE_TAGS.SETTINGS. */
export async function setChatEnabled(enabled: boolean): Promise<void> {
  const redis = getRedisClient()
  if (enabled) await redis.set(REDIS_KEY, ON_VALUE)
  else await redis.del(REDIS_KEY)
}

/**
 * The stored value, bypassing the cache, for the admin screen (it must show
 * what is stored, not a cached copy). Unreadable reads as off.
 */
export async function readChatEnabledFlag(): Promise<boolean> {
  try {
    return (await getRedisClient().get(REDIS_KEY)) === ON_VALUE
  } catch {
    return false
  }
}
