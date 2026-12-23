import { STORE_KEY } from '@/config/store'
import { ALL_CITY_OLD_URLS_DEFAULT } from '@/lib/data/allCityOldUrls'
import { conformAllCityOldUrls, normalizeOldUrl } from '@/lib/allCityOldUrls'
import { cachedRead } from '@/lib/cachedRead'
import { getRedisClient } from '@/lib/redis'

/**
 * The published old-URL redirects, for the proxy: is this path an old URL
 * that now lives at an /all-city/ page?
 *
 * The record is the admin's published list (`oss-next:<store>:allcity:redirects`,
 * the same `{ data, updatedAt, updatedBy }` envelope as the other /all-city/
 * records, written by services/allCity.service.ts). With no record, the
 * default list in lib/data/allCityOldUrls.ts applies.
 *
 * Kept in module scope for TTL_MS through lib/cachedRead.ts: at most one Redis
 * read a minute per proxy instance, answered from the last list while it runs,
 * never waited on past a short deadline (a stalled read must not hold page
 * requests). A publish reaches this instance at once (it drops the list) and
 * the others within the TTL. If Redis fails or is slow, the last list read
 * (else the default) stays.
 */
export const ALL_CITY_OLD_URLS_KEY = ['oss-next', STORE_KEY, 'allcity', 'redirects'].join(':')

const TTL_MS = 60_000

const toMap = (rows: readonly { from: string; to: string }[]) => new Map(rows.map((row) => [row.from, row.to]))
const DEFAULT_MAP = toMap(ALL_CITY_OLD_URLS_DEFAULT)

const list = cachedRead<Map<string, string>>({
  label: 'all-city old-URL redirects',
  ttlMs: TTL_MS,
  fallback: DEFAULT_MAP,
  read: async (previous) => {
    const raw = await getRedisClient().get<unknown>(ALL_CITY_OLD_URLS_KEY)
    if (raw === null || raw === undefined) return DEFAULT_MAP
    const data = typeof raw === 'object' && raw && 'data' in raw ? (raw as { data: unknown }).data : raw
    const rows = conformAllCityOldUrls(data)
    return rows ? toMap(rows) : previous
  },
})

/** The /all-city/ slug an old path redirects to, or null. Never throws. */
export async function allCityOldUrlTarget(
  pathname: string,
  now: number = Date.now(),
  waitUntil?: (promise: Promise<unknown>) => void,
): Promise<string | null> {
  const from = normalizeOldUrl(pathname)
  if (!from) return null
  return (await list.get(now, waitUntil)).get(from) ?? null
}

/** After a publish: this instance reads the list again on its next request. */
export function forgetAllCityOldUrls(): void {
  list.forget()
}
