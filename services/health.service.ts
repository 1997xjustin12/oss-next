import { HEALTH_CHECKS_TTL_MS, HEALTH_CHECK_TIMEOUT_MS, timedCheck, type DependencyCheck } from '@/lib/health'
import { getRedisClient } from '@/lib/redis'
import { pingSearchIndex } from '@/services/search.service'

export type DependencyChecks = {
  redis: DependencyCheck
  elasticsearch: DependencyCheck
}

/**
 * The storefront's dependencies, checked for /api/health?checks.
 *
 * Not 'use cache': a health answer must not come from a shared cache, so a
 * container reports its own view. Instead one round is kept in this process
 * for HEALTH_CHECKS_TTL_MS, and requests that arrive while it runs share it.
 *
 * The backend API is left out on purpose: it rate-limits per visitor, and a
 * probe every few seconds from every container would count against that.
 */
let last: { at: number; result: Promise<DependencyChecks> } | null = null

export function checkDependencies(now: number = Date.now()): Promise<DependencyChecks> {
  if (last && now - last.at < HEALTH_CHECKS_TTL_MS) return last.result
  const result = Promise.all([
    timedCheck('redis', () => getRedisClient().ping()),
    timedCheck('elasticsearch', () => pingSearchIndex(HEALTH_CHECK_TIMEOUT_MS)),
  ]).then(([redis, elasticsearch]) => ({ redis, elasticsearch }))
  last = { at: now, result }
  return result
}
