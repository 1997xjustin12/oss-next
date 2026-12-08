import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS } from '@/config/cache'
import { RATE_LIMIT_BUCKETS } from '@/config/rateLimits'
import { STORE_KEY } from '@/config/store'
import { homeAbRecording } from '@/lib/homeAbStore'
import { getRedisClient } from '@/lib/redis'
import { RETENTION_DAYS, addZipDay, emptyZipTotals, parsePlace, zipIncrements, type ZipPlace, type ZipReport, type ZipTotals } from '@/lib/zipStats'

/**
 * Redis for the zip insights (lib/zipStats.ts). Keys, per store:
 *
 *   oss-next:<store>:zipstats:<yyyy-mm-dd>     hash         e:<zip>, a:<zip>, pg:…, dev:…, dep:…, ip:…, ipx:…, ipa:…
 *   oss-next:<store>:zipstats:uv:<yyyy-mm-dd>  HyperLogLog  ids of browsers that entered a zip
 *   oss-next:<store>:zipstats:places           hash         zip -> city|ST|CC
 *
 * The day keys expire RETENTION_DAYS after their first write; the places hash
 * is pushed back each time it is written (at most one field per zip code).
 * One report is one Redis request: a Lua script checks the sender's rate limit
 * and applies everything, and a rejected report writes nothing.
 */

const RETENTION_SECONDS = RETENTION_DAYS * 24 * 60 * 60
const prefix = `oss-next:${STORE_KEY}:zipstats`

export const zipStatsKeys = {
  day: (day: string) => `${prefix}:${day}`,
  visitors: (day: string) => `${prefix}:uv:${day}`,
  places: `${prefix}:places`,
}

const dayKey = (date: Date) => date.toISOString().slice(0, 10)

/** Same rule as the homepage tracker: only the live site's visitors count (HOME_AB_RECORD=1 records anyway). */
export const zipStatsRecording = homeAbRecording

// KEYS: rate-limit counter, day hash, visitors HLL, places hash.
// ARGV: limit, ttl, visitor id ('' for none), zip, place ('' for none), then the fields.
const RECORD = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], 120) end
if count > tonumber(ARGV[1]) then return 0 end
local ttl = ARGV[2]
for i = 6, #ARGV do redis.call('HINCRBY', KEYS[2], ARGV[i], 1) end
redis.call('EXPIRE', KEYS[2], ttl, 'NX')
if ARGV[3] ~= '' then
  redis.call('PFADD', KEYS[3], ARGV[3])
  redis.call('EXPIRE', KEYS[3], ttl, 'NX')
end
if ARGV[5] ~= '' then
  redis.call('HSET', KEYS[4], ARGV[4], ARGV[5])
  redis.call('EXPIRE', KEYS[4], ttl)
end
return 1
`

/** Store one report. 'limited' when the sender is over its budget; throws if Redis fails. */
export async function recordZipReport(report: ZipReport, ip: string | null, sender: string, now = new Date()): Promise<'ok' | 'limited'> {
  const day = dayKey(now)
  const { fields, place } = zipIncrements(report, ip)
  const minute = Math.floor(now.getTime() / 60_000)
  const keys = [
    `oss-next:${STORE_KEY}:ratelimit:zipstats:${sender}:${minute}`,
    zipStatsKeys.day(day),
    zipStatsKeys.visitors(day),
    zipStatsKeys.places,
  ]
  // Unique visitors are the ones who entered a zip, not the located ones.
  const visitor = report.k === 'e' && report.id ? report.id : ''
  const args = [String(RATE_LIMIT_BUCKETS.beacon), String(RETENTION_SECONDS), visitor, report.z, place ?? '', ...fields]
  const result = await getRedisClient().eval<string[], number>(RECORD, keys, args)
  return result === 1 ? 'ok' : 'limited'
}

// ─── Reading, for /admin/zip-insights ───────────────────────────────────────

/** A finished day never changes: cached a week. Today: a few minutes. Throws on a Redis failure, so an outage is never cached. */
async function readDay(day: string, final: boolean): Promise<Record<string, unknown> | null> {
  'use cache: remote'
  cacheLife(final ? { stale: 3600, revalidate: 7 * 86400, expire: 7 * 86400 } : { stale: 60, revalidate: 300, expire: 300 })
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.ZIP_STATS)
  return getRedisClient().hgetall<Record<string, unknown>>(zipStatsKeys.day(day))
}

async function readVisitors(days: string[]): Promise<number> {
  'use cache: remote'
  cacheLife({ stale: 60, revalidate: 300, expire: 300 })
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.ZIP_STATS)
  return getRedisClient().pfcount(...(days.map(zipStatsKeys.visitors) as [string, ...string[]]))
}

async function readPlaces(zips: string[]): Promise<(string | null)[]> {
  'use cache: remote'
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 })
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.ZIP_STATS)
  if (!zips.length) return []
  return getRedisClient().hmget<Record<string, string | null>>(zipStatsKeys.places, ...zips).then((found) => zips.map((z) => found?.[z] ?? null))
}

/** The last `count` days, today first. */
export function lastDays(count: number, now = new Date()): string[] {
  return Array.from({ length: count }, (_, i) => dayKey(new Date(now.getTime() - i * 86_400_000)))
}

export type ZipStatsData = {
  totals: ZipTotals
  visitors: number
  places: Map<string, ZipPlace>
  /** False when Redis could not be read in full: the numbers are partial. */
  complete: boolean
}

/** Everything over the days (today first). */
export async function readZipStats(days: string[]): Promise<ZipStatsData> {
  const totals = emptyZipTotals()
  let complete = true
  const results = await Promise.allSettled(days.map((day, i) => readDay(day, i > 0)))
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') addZipDay(totals, days[i], result.value)
    else {
      complete = false
      addZipDay(totals, days[i], null)
    }
  })

  let visitors = 0
  const places = new Map<string, ZipPlace>()
  const zips = [...totals.byZip.keys()].sort()
  const [uv, found] = await Promise.allSettled([readVisitors(days), readPlaces(zips)])
  if (uv.status === 'fulfilled') visitors = Number(uv.value) || 0
  else complete = false
  if (found.status === 'fulfilled') {
    found.value.forEach((raw, i) => {
      const place = parsePlace(raw)
      if (place) places.set(zips[i], place)
    })
  } else complete = false

  return { totals, visitors, places, complete }
}
