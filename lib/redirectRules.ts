import { SITE_URL } from '@/config/site'
import { cachedRead } from '@/lib/cachedRead'
import { REDIRECTS_DEFAULT } from '@/lib/data/redirectsDefault'
import { conformRedirects, normalizeRedirectSource, type RedirectRule } from '@/lib/redirects'
import { getRedisClient } from '@/lib/redis'
import { envelopeData, siteRecordKey } from '@/lib/siteRecords'

/**
 * The published redirects (Admin → Redirects), for the proxy and for anything
 * that lists the site's pages (the sitemap, llms.txt): is this path an old
 * address, and where does it go now?
 *
 * Kept in module scope for TTL_MS through lib/cachedRead.ts, so at most one
 * Redis read a minute per instance, answered from the last list while it runs,
 * and never waited on past a short deadline: the proxy asks on every GET, so
 * a read that stalls must not hold the site (it did, 2026-12-23). A publish
 * drops the list of the server instance it ran in (llms.txt and the sitemap
 * JSON read through it); the proxy is bundled apart from the Server Actions,
 * keeps its own copy, and so picks a publish up within the TTL, which is what
 * the editor promises ("live within a minute"). With no published record, the
 * default list applies; if Redis fails or is slow, the last list read (else
 * the default) stays.
 *
 * Every row is checked again on the way in (lib/redirects.ts), so a record
 * written to Redis by hand cannot slip an unsafe destination past the editor.
 */
export const REDIRECTS_KEY = siteRecordKey('redirects')

const TTL_MS = 60_000

type WaitUntil = (promise: Promise<unknown>) => void

const toMap = (rules: readonly RedirectRule[]) => new Map(rules.map((rule) => [rule.from, rule]))
const DEFAULT_MAP = toMap(REDIRECTS_DEFAULT)

const list = cachedRead<Map<string, RedirectRule>>({
  label: 'redirects',
  ttlMs: TTL_MS,
  fallback: DEFAULT_MAP,
  read: async (previous) => {
    const raw = envelopeData(await getRedisClient().get<unknown>(REDIRECTS_KEY))
    if (raw === null) return DEFAULT_MAP
    const rules = conformRedirects(raw, SITE_URL)
    return rules ? toMap(rules) : previous
  },
})

/** The rule for this path (as the request has it, encoded or not), or null. Never throws. */
export async function redirectFor(
  pathname: string,
  now: number = Date.now(),
  waitUntil?: WaitUntil,
): Promise<RedirectRule | null> {
  const from = normalizeRedirectSource(pathname)
  if (!from) return null
  return (await list.get(now, waitUntil)).get(from) ?? null
}

/** Every published rule (the sitemap leaves their old addresses out). Never throws. */
export async function publishedRedirects(now: number = Date.now(), waitUntil?: WaitUntil): Promise<RedirectRule[]> {
  return [...(await list.get(now, waitUntil)).values()]
}

/** After a publish: this instance reads the list again on its next request. */
export function forgetRedirects(): void {
  list.forget()
}
