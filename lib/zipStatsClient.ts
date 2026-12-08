import { VISITOR_ID_KEY } from '@/config/homeAb'
import { pageGroup, type ZipKind } from '@/lib/zipStats'

/** Where reports go: app/api/zip-stats/route.ts. */
export const ZIP_STATS_PATH = '/api/zip-stats'

/** Below this width a report counts as mobile (the homepage tracker's breakpoint). */
const DESKTOP_MIN_WIDTH = 1024
/** This tab's already-sent `kind:zip` pairs, so re-picking the same zip isn't counted again. */
const SENT_KEY = 'oss-zipstats-sent'

export type ZipEntry = {
  postcode: string
  kind: ZipKind
  city?: string
  /** A code (GA) or a name (Georgia): the route accepts both. */
  state?: string
  country?: string
  depot?: string
}

/**
 * Report a zip given to the site, for Admin → Zip Insights (lib/zipStats.ts).
 * Browser only, fire and forget: one sendBeacon, once per zip and kind per
 * tab. It never throws and never delays the visitor. The server keeps only
 * counts; off the live site it drops the report.
 */
export function reportZipEntry(entry: ZipEntry): void {
  try {
    if (typeof window === 'undefined' || !entry.postcode) return
    const zip = entry.postcode.toUpperCase().replace(/\s+/g, '')
    const tag = `${entry.kind}:${zip}`
    let sent: string[] = []
    try {
      sent = JSON.parse(sessionStorage.getItem(SENT_KEY) ?? '[]') as string[]
      if (!Array.isArray(sent)) sent = []
    } catch {
      sent = []
    }
    if (sent.includes(tag)) return
    try {
      sessionStorage.setItem(SENT_KEY, JSON.stringify([...sent, tag].slice(-20)))
    } catch {
      // Storage blocked: report anyway.
    }

    let id: string | undefined
    try {
      id = localStorage.getItem(VISITOR_ID_KEY) ?? undefined
      if (!id) {
        id = crypto.randomUUID().replace(/-/g, '')
        localStorage.setItem(VISITOR_ID_KEY, id)
      }
    } catch {
      id = undefined
    }

    const country = entry.country?.toUpperCase()
    const body = JSON.stringify({
      z: zip,
      k: entry.kind,
      c: entry.city || undefined,
      s: entry.state || undefined,
      cc: country === 'US' || country === 'CA' ? country : undefined,
      dep: entry.depot || undefined,
      pg: pageGroup(window.location.pathname),
      d: window.innerWidth >= DESKTOP_MIN_WIDTH ? 'd' : 'm',
      id,
    })
    const queued = navigator.sendBeacon?.(ZIP_STATS_PATH, body) ?? false
    if (!queued) void fetch(ZIP_STATS_PATH, { method: 'POST', body, keepalive: true }).catch(() => {})
  } catch {
    // Analytics must never break a zip box.
  }
}
