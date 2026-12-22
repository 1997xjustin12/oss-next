import { STORE_KEY } from '@/config/store'
import { isAdminOpenEnv } from '@/lib/admin'

/**
 * Redis keys of the site-wide records the admin edits with a draft, a
 * published copy and a short history (Admin → Redirects, Admin → Robots.txt):
 *
 *   oss-next:<store>:site:<name>           published, read by visitors' requests
 *   oss-next:<store>:site:<name>:draft     what the admin is editing
 *   oss-next:<store>:site:<name>:history   earlier published copies, newest first
 *
 * Every value is an envelope, `{ data, updatedAt, updatedBy }`. Pure, so the
 * proxy can name a key without pulling in the services.
 */
export type SiteRecordName = 'redirects' | 'robots'

export function siteRecordKey(name: SiteRecordName, part?: 'draft' | 'history'): string {
  return ['oss-next', STORE_KEY, 'site', name, ...(part ? [part] : [])].join(':')
}

export type SiteRecordEnvelope<T> = { data: T; updatedAt: string; updatedBy: string }

/**
 * A local dev box (where the admin needs no login) whose Redis is not on this
 * machine, which in practice means the live site's. Writes to the records
 * here are refused from such a box: `next dev` listens on the network, so
 * anyone on the same Wi-Fi could otherwise change the live redirects or
 * robots.txt through it without signing in. Pointing the box at a local Redis
 * (NEXT_UPSTASH_REDIS_REST_URL=http://127.0.0.1:…) lifts it.
 */
export function isOpenDevBoxOnLiveData(): boolean {
  if (!isAdminOpenEnv()) return false
  const url = process.env.NEXT_UPSTASH_REDIS_REST_URL?.trim() ?? ''
  try {
    const host = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname
    return !['localhost', '127.0.0.1', '[::1]'].includes(host)
  } catch {
    return true
  }
}

export const OPEN_DEV_BOX_REFUSAL =
  'Not changed: this is a local dev box, where the admin needs no sign-in, and its Redis is the live site’s. Make this change in the admin on the live site, or point this box at a local Redis.'

/** The envelope's data, or the raw value for a record written bare; null for nothing. */
export function envelopeData(raw: unknown): unknown {
  if (raw === null || raw === undefined) return null
  return typeof raw === 'object' && raw && 'data' in raw ? (raw as { data: unknown }).data : raw
}
