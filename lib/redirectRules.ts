import { SITE_URL } from '@/config/site'
import { REDIRECTS_DEFAULT } from '@/lib/data/redirectsDefault'
import { conformRedirects, normalizeRedirectSource, type RedirectRule } from '@/lib/redirects'
import { getRedisClient } from '@/lib/redis'
import { envelopeData, siteRecordKey } from '@/lib/siteRecords'

/**
 * The published redirects (Admin → Redirects), for the proxy and for anything
 * that lists the site's pages (the sitemap, llms.txt): is this path an old
 * address, and where does it go now?
 *
 * Read as lib/allCityOldUrlRedirects.ts reads its list: cached in module scope
 * for TTL_MS, so at most one Redis read a minute per instance. A publish drops
 * the cache of the server instance it ran in (llms.txt and the sitemap JSON
 * read through it); the proxy is bundled apart from the Server Actions, keeps
 * its own copy, and so picks a publish up within the TTL, which is what the
 * editor promises ("live within a minute"). With no published record, the
 * default list applies; if Redis fails, the last list read (else the default)
 * stays.
 *
 * Every row is checked again on the way in (lib/redirects.ts), so a record
 * written to Redis by hand cannot slip an unsafe destination past the editor.
 */
export const REDIRECTS_KEY = siteRecordKey('redirects')

const TTL_MS = 60_000

type Table = { map: Map<string, RedirectRule>; at: number }
let cache: Table | null = null
let inflight: Promise<Table> | null = null

const toMap = (rules: readonly RedirectRule[]) => new Map(rules.map((rule) => [rule.from, rule]))
const DEFAULT_MAP = toMap(REDIRECTS_DEFAULT)

async function load(now: number): Promise<Table> {
  try {
    const raw = envelopeData(await getRedisClient().get<unknown>(REDIRECTS_KEY))
    if (raw === null) return { map: DEFAULT_MAP, at: now }
    const rules = conformRedirects(raw, SITE_URL)
    return { map: rules ? toMap(rules) : (cache?.map ?? DEFAULT_MAP), at: now }
  } catch (error) {
    console.error('[redirects] read failed, keeping the last list', error)
    return { map: cache?.map ?? DEFAULT_MAP, at: now }
  }
}

async function table(now: number): Promise<Table> {
  if (!cache || now - cache.at >= TTL_MS) {
    inflight ??= load(now).finally(() => {
      inflight = null
    })
    cache = await inflight
  }
  return cache
}

/** The rule for this path (as the request has it, encoded or not), or null. Never throws. */
export async function redirectFor(pathname: string, now: number = Date.now()): Promise<RedirectRule | null> {
  const from = normalizeRedirectSource(pathname)
  if (!from) return null
  return (await table(now)).map.get(from) ?? null
}

/** Every published rule (the sitemap leaves their old addresses out). Never throws. */
export async function publishedRedirects(now: number = Date.now()): Promise<RedirectRule[]> {
  return [...(await table(now)).map.values()]
}

/** After a publish: this instance reads the list again on its next request. */
export function forgetRedirects(): void {
  cache = null
}
