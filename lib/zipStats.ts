/**
 * Zip insights: which zip codes visitors give the site, and where they are.
 * Pure (no I/O, no DOM at import), so the sender, the API route, the admin
 * page and the tests share it. Writing and reading: lib/zipStatsStore.ts.
 *
 * ## What is reported
 *
 * One small report each time a browser's zip is set (lib/zipStatsClient.ts):
 *
 * - **entered** (`k: 'e'`): the visitor typed or picked a zip — any zip box
 *   (useGeoapify's selectResult) or the delivery-quote form. Where they want
 *   containers delivered.
 * - **located** (`k: 'a'`): the browser's own location (ZipAutoDetect, only
 *   after the visitor allows it). Where they physically are.
 *
 * The server adds the visitor's **IP region** (US-GA, CA-ON) when Cloudflare
 * sends it (the "Add visitor location headers" managed transform): where every
 * visitor is browsing from, permission or not. Its "came from → wants delivery
 * in" pairs are the point of the page.
 *
 * ## Why counters, not events
 *
 * As with the homepage heatmap (lib/homeAb.ts), nothing per visit or per person
 * is kept: each report adds to a day's counters, unique visitors go into a
 * HyperLogLog, and the keys expire after RETENTION_DAYS. A zip code and a city
 * are the finest grain stored.
 */

import { RETENTION_DAYS } from '@/lib/homeAb'

export { RETENTION_DAYS }

export type ZipKind = 'e' | 'a'
export type ZipDevice = 'd' | 'm'

/** Where on the site a zip was entered. Fixed, so a forged report can't add field names. */
export const PAGE_GROUPS = {
  home: 'Homepage',
  listing: 'Container listings',
  product: 'Product pages',
  city: 'City pages',
  quote: 'Delivery quote',
  rto: 'Rent to own',
  cart: 'Cart & checkout',
  blog: 'Blog',
  other: 'Other pages',
} as const
export type PageGroup = keyof typeof PAGE_GROUPS

/** The page group of a pathname (the sender sends the group, never the URL). */
export function pageGroup(pathname: string): PageGroup {
  const p = pathname.toLowerCase()
  if (p === '/' || p === '') return 'home'
  if (p.startsWith('/product/')) return 'product'
  if (p.startsWith('/all-city')) return 'city'
  if (p.startsWith('/get-exact-delivery-quote') || p.startsWith('/shipping-container-quote') || p === '/get' || p === '/get/') return 'quote'
  if (p.includes('rent-to-own')) return 'rto'
  if (p.startsWith('/cart') || p.startsWith('/checkout')) return 'cart'
  if (p.startsWith('/blogs') || p.startsWith('/shipping-containers-blogs')) return 'blog'
  if (
    p.startsWith('/sale-shipping-containers') ||
    p.startsWith('/shipping-containers-for-sale') ||
    p.startsWith('/shipping-container-rental') ||
    p.startsWith('/shipping-container-accessory-products')
  )
    return 'listing'
  return 'other'
}

/** One report. Short keys: it rides a sendBeacon. */
export type ZipReport = {
  /** The zip: `30303`, or a Canadian `K1A0B1` (no space). */
  z: string
  k: ZipKind
  /** City and state/province code, when the sender knows them. */
  c?: string
  s?: string
  /** Country: US or CA. */
  cc?: 'US' | 'CA'
  /** Depot the zip was matched to, e.g. `Atlanta, GA`. */
  dep?: string
  pg: PageGroup
  d: ZipDevice
  /** This browser's random id (the homepage tracker's), for unique visitors. */
  id?: string
}

// ─── Checking ───────────────────────────────────────────────────────────────

/** A US zip (first five digits) or a Canadian postal code without its space; null if neither. */
export function cleanZip(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const s = raw.toUpperCase().replace(/\s+/g, '')
  const us = /^(\d{5})(-?\d{4})?$/.exec(s)
  if (us) return us[1]
  return /^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(s) ? s : null
}

const cleanText = (raw: unknown, max: number): string | undefined => {
  if (typeof raw !== 'string') return undefined
  const s = raw.replace(/\s+/g, ' ').trim()
  return s && s.length <= max && /^[\p{L} .,'()-]+$/u.test(s) ? s : undefined
}

/** A report, checked field by field; null if it is not one. Bad optional fields are dropped, not trusted. */
export function parseZipReport(raw: unknown): ZipReport | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const z = cleanZip(r.z)
  if (!z) return null
  if (r.k !== 'e' && r.k !== 'a') return null
  if (r.d !== 'd' && r.d !== 'm') return null
  if (typeof r.pg !== 'string' || !Object.hasOwn(PAGE_GROUPS, r.pg)) return null

  const out: ZipReport = { z, k: r.k, d: r.d, pg: r.pg as PageGroup }
  if (r.cc === 'US' || r.cc === 'CA') out.cc = r.cc
  const state = typeof r.s === 'string' ? stateCode(r.s) : null
  if (state) out.s = state
  const city = cleanText(r.c, 60)
  if (city) out.c = city
  const depot = cleanText(r.dep, 60)
  if (depot) out.dep = depot
  if (typeof r.id === 'string' && /^[A-Za-z0-9]{8,32}$/.test(r.id)) out.id = r.id
  return out
}

/** Cloudflare's visitor location headers → `US-GA`; null when absent or not US/CA. */
export function ipRegion(headers: Headers): string | null {
  const country = headers.get('cf-ipcountry')?.trim().toUpperCase() ?? ''
  const region = headers.get('cf-region-code')?.trim().toUpperCase() ?? ''
  if ((country !== 'US' && country !== 'CA') || !/^[A-Z]{2}$/.test(region)) return null
  return `${country}-${region}`
}

// ─── States and provinces ───────────────────────────────────────────────────

export const REGION_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas',
  KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts',
  MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico',
  NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
  OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', PR: 'Puerto Rico',
  AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick',
  NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', NT: 'Northwest Territories', NU: 'Nunavut',
  ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec', SK: 'Saskatchewan', YT: 'Yukon',
}

const CODE_BY_NAME = new Map(Object.entries(REGION_NAMES).map(([code, name]) => [name.toLowerCase(), code]))

/** `GA`, `Georgia` or `georgia` → `GA`; null if it is neither. (The browser's locator gives names, Geoapify codes.) */
export function stateCode(raw: string): string | null {
  const s = raw.trim()
  if (/^[A-Za-z]{2}$/.test(s) && REGION_NAMES[s.toUpperCase()]) return s.toUpperCase()
  return CODE_BY_NAME.get(s.toLowerCase()) ?? null
}

// ─── Counters ───────────────────────────────────────────────────────────────

/**
 * The day hash's increments for one report, and the zip's place (city|ST|CC)
 * when the report knows it. Fields:
 *
 *   e:<zip>  entries        a:<zip>  located
 *   pg:<group>, dev:<d>, dep:<depot>                    entries only
 *   ip:<CC-RR>  entries by IP region;  ipx:<CC-RR>><ST>  IP region → entered state
 *   ipa:<CC-RR> located reports by IP region
 */
export function zipIncrements(report: ZipReport, ip: string | null): { fields: string[]; place: string | null } {
  const fields: string[] = []
  if (report.k === 'e') {
    fields.push(`e:${report.z}`, `pg:${report.pg}`, `dev:${report.d}`)
    if (report.dep) fields.push(`dep:${report.dep}`)
    if (ip) {
      fields.push(`ip:${ip}`)
      if (report.s) fields.push(`ipx:${ip}>${report.s}`)
    }
  } else {
    fields.push(`a:${report.z}`)
    if (ip) fields.push(`ipa:${ip}`)
  }
  const place = report.s ? `${report.c ?? ''}|${report.s}|${report.cc ?? (/^\d/.test(report.z) ? 'US' : 'CA')}` : null
  return { fields, place }
}

/** A zip's known place. */
export type ZipPlace = { city: string; state: string; country: string }

export function parsePlace(raw: unknown): ZipPlace | null {
  if (typeof raw !== 'string') return null
  const [city = '', state = '', country = ''] = raw.split('|')
  return state ? { city, state, country } : null
}

/** Everything the admin page shows, over a range of days. */
export type ZipTotals = {
  entries: number
  located: number
  byZip: Map<string, { entered: number; located: number }>
  byPage: Map<string, number>
  byDevice: Map<string, number>
  byDepot: Map<string, number>
  byIp: Map<string, number>
  byIpLocated: Map<string, number>
  /** `US-GA>FL` → entries. */
  ipToState: Map<string, number>
  /** Entries per day, oldest first. */
  daily: { day: string; entries: number; located: number }[]
}

export function emptyZipTotals(): ZipTotals {
  return {
    entries: 0,
    located: 0,
    byZip: new Map(),
    byPage: new Map(),
    byDevice: new Map(),
    byDepot: new Map(),
    byIp: new Map(),
    byIpLocated: new Map(),
    ipToState: new Map(),
    daily: [],
  }
}

const bump = (map: Map<string, number>, key: string, n: number) => map.set(key, (map.get(key) ?? 0) + n)

/** Add one day's hash to the totals. Days are added newest first; `daily` ends oldest first. */
export function addZipDay(totals: ZipTotals, day: string, hash: Record<string, unknown> | null): void {
  let entries = 0
  let located = 0
  for (const [field, raw] of Object.entries(hash ?? {})) {
    const n = Number(raw)
    if (!Number.isFinite(n) || n <= 0) continue
    const at = field.indexOf(':')
    const kind = field.slice(0, at)
    const key = field.slice(at + 1)
    if (kind === 'e' || kind === 'a') {
      const row = totals.byZip.get(key) ?? { entered: 0, located: 0 }
      if (kind === 'e') {
        row.entered += n
        entries += n
      } else {
        row.located += n
        located += n
      }
      totals.byZip.set(key, row)
    } else if (kind === 'pg') bump(totals.byPage, key, n)
    else if (kind === 'dev') bump(totals.byDevice, key, n)
    else if (kind === 'dep') bump(totals.byDepot, key, n)
    else if (kind === 'ip') bump(totals.byIp, key, n)
    else if (kind === 'ipa') bump(totals.byIpLocated, key, n)
    else if (kind === 'ipx') bump(totals.ipToState, key, n)
  }
  totals.entries += entries
  totals.located += located
  totals.daily.unshift({ day, entries, located })
}

/** Entered and located counts by state (from the zips' places), and by city. Unplaced zips count as 'unknown'. */
export function byPlace(totals: ZipTotals, places: Map<string, ZipPlace>) {
  const entered = new Map<string, number>()
  const located = new Map<string, number>()
  const cities = new Map<string, number>()
  for (const [zip, row] of totals.byZip) {
    const place = places.get(zip)
    const state = place?.state ?? 'unknown'
    if (row.entered) bump(entered, state, row.entered)
    if (row.located) bump(located, state, row.located)
    if (row.entered && place?.city) bump(cities, `${place.city}, ${place.state}`, row.entered)
  }
  return { entered, located, cities }
}

/** Largest first, then by name; the rest folded into one row when there are more than `limit`. */
export function topRows(map: Map<string, number>, limit: number, otherLabel = 'Other'): [string, number][] {
  const rows = [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  if (rows.length <= limit) return rows
  const rest = rows.slice(limit - 1).reduce((sum, [, n]) => sum + n, 0)
  return [...rows.slice(0, limit - 1), [otherLabel, rest]]
}
