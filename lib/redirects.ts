import { DISALLOWED_PATHS } from '@/config/crawlers'
import { withTrailingSlash, withoutTrailingSlash } from '@/lib/trailingSlash'

/**
 * The rules for Admin → Redirects: an old address on this site that answers
 * a redirect to another page here, or to another site. Pure: the editor, the
 * Server Actions, the proxy and the sitemap all use it, so what the editor
 * accepts is exactly what the proxy serves.
 *
 * Security notes, because a redirect list is an easy place to hide a bad URL:
 *
 * - A destination is either a path on this site or an absolute http(s) URL.
 *   Any other scheme (`javascript:`, `data:`), a protocol-relative `//host`, a
 *   backslash (browsers read `/\host` as `//host`), user:password@ and control
 *   characters (header injection) are refused.
 * - A path destination is resolved against the site's own origin and must stay
 *   on it, so a crafted path can never point the proxy at another host.
 * - The API, the admin, Next internals, files, the cart, checkout and account
 *   pages can be neither an old address nor a destination.
 */

export type RedirectStatus = 301 | 302

export type RedirectRule = {
  /** The old address: a lower-case path with no trailing slash, decoded ("/old-page"). */
  from: string
  /** A path on this site in its public form ("/new-page/", query allowed), or an absolute http(s) URL. */
  to: string
  status: RedirectStatus
  /** Why it exists, for the next person. Plain text. */
  note: string
}

/** More rows than this is not a list kept by hand; it also bounds the proxy's map and the Redis record. */
export const REDIRECTS_MAX = 3000
export const REDIRECT_NOTE_MAX = 200
const SOURCE_MAX = 500
const TARGET_MAX = 2000
/** How far a chain is followed before it is called a loop. */
const CHAIN_MAX = 20

export const REDIRECT_STATUSES: readonly RedirectStatus[] = [301, 302]

/** Whitespace, control characters and backslashes: never in an address this list holds. */
const UNSAFE = /[\s\x00-\x1f\x7f\\]/

/** Addresses the site itself owns: never an old address, never a destination. */
const INTERNAL_PREFIXES = ['/api', '/admin', '/admin-preview', '/_next', '/.well-known', '/home-variant', '/maintenance', '/maintenance-control']
const INTERNAL_FILES = ['/robots.txt', '/sitemap.xml', '/llms.txt', '/llms-full.txt', '/favicon.ico']
/** The proxy never sees these (its matcher skips them), so a redirect from one would never fire. */
const SKIPPED_FILE = /\.(?:png|jpe?g|gif|svg|webp|ico|css|js|pdf|mp4|webm)$/i

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`)

/**
 * An old address as typed or pasted ("https://old.onsitestorage.com/Old-Page/?x=1",
 * "old-page", "/old%2Dpage") as the key the proxy compares: "/old-page".
 * The host, query and hash are dropped, so a link copied from anywhere works;
 * each segment is decoded and the whole is lower-cased. Null when it is not a
 * path this list can hold.
 *
 * The proxy runs the request's own path through this too, so the two always
 * agree on what "the same address" means.
 */
export function normalizeRedirectSource(input: unknown): string | null {
  if (typeof input !== 'string') return null
  let path = input.trim()
  if (!path || path.length > SOURCE_MAX) return null
  if (/^https?:\/\//i.test(path)) {
    try {
      path = new URL(path).pathname
    } catch {
      return null
    }
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(path)) {
    return null
  }
  path = path.replace(/[?#].*$/, '')
  if (UNSAFE.test(path)) return null
  if (path.startsWith('//')) return null
  if (!path.startsWith('/')) path = `/${path}`
  path = path.replace(/\/+$/, '')
  if (!path) return '/'

  const segments = path.slice(1).split('/')
  const decoded: string[] = []
  for (const segment of segments) {
    if (!segment) return null
    let text: string
    try {
      text = decodeURIComponent(segment)
    } catch {
      return null
    }
    if (!text || text === '.' || text === '..' || text.includes('/') || UNSAFE.test(text)) return null
    decoded.push(text)
  }
  return `/${decoded.join('/')}`.toLowerCase()
}

/** Why an old address cannot be redirected, or null when it can. */
export function redirectSourceProblem(from: string): string | null {
  if (from === '/') return 'is the homepage'
  if (INTERNAL_PREFIXES.some((prefix) => under(from, prefix)) || INTERNAL_FILES.includes(from)) return 'is one of the site’s internal addresses'
  if (DISALLOWED_PATHS.some((prefix) => under(from, prefix))) return 'is part of the cart, checkout or account pages'
  if (SKIPPED_FILE.test(from)) return 'is a file, and files never reach the redirect check'
  return null
}

function siteHost(siteOrigin: string): string {
  try {
    return new URL(siteOrigin).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return ''
  }
}

/**
 * A destination as typed ("/new-page", "new-page", "https://onsitestorage.com/new-page?x=1",
 * "https://partner.example/page") in the form it is stored and served:
 *
 * - a path on this site keeps its query and hash and gains its trailing slash
 *   (so the visitor gets one hop, not two): "/new-page/?x=1";
 * - a link to this site's own host is stored as its path, so loops and chains
 *   through it are caught;
 * - any other http(s) URL is kept as the URL parser writes it.
 *
 * Null for anything else.
 */
export function normalizeRedirectTarget(input: unknown, siteOrigin: string): string | null {
  if (typeof input !== 'string') return null
  const raw = input.trim()
  if (!raw || raw.length > TARGET_MAX || UNSAFE.test(raw)) return null

  let url: URL
  let internal: boolean
  try {
    if (/^https?:\/\//i.test(raw)) {
      url = new URL(raw)
      internal = siteHost(url.origin) === siteHost(siteOrigin)
    } else if (raw.startsWith('/')) {
      if (raw.startsWith('//')) return null
      url = new URL(raw, siteOrigin)
      internal = true
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      // A scheme other than http(s): javascript:, data:, mailto:, ftp: …
      return null
    } else {
      url = new URL(`/${raw}`, siteOrigin)
      internal = true
    }
  } catch {
    return null
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (url.username || url.password) return null
  if (!url.hostname) return null

  if (!internal) return url.href
  // Resolved against our own origin: it must still be there. And the path the
  // parser produced must not itself read as `//host` ("/..//evil.example"
  // resolves to the path "//evil.example", which a browser follows off-site).
  if (siteHost(url.origin) !== siteHost(siteOrigin)) return null
  if (url.pathname.startsWith('//')) return null
  return withTrailingSlash(`${url.pathname}${url.search}${url.hash}`)
}

/** Is this stored destination another site? */
export function isExternalTarget(to: string): boolean {
  return /^https?:\/\//i.test(to)
}

/** A stored path destination's key, as normalizeRedirectSource writes it (for loops and chains). Null for another site. */
export function targetKey(to: string): string | null {
  return isExternalTarget(to) ? null : normalizeRedirectSource(to)
}

/** Why a destination cannot be used, or null when it can. */
export function redirectTargetProblem(to: string): string | null {
  if (isExternalTarget(to)) return null
  const path = withoutTrailingSlash(to.replace(/[?#].*$/, '')).toLowerCase()
  if (INTERNAL_PREFIXES.some((prefix) => under(path, prefix))) return 'is one of the site’s internal addresses'
  return null
}

export type RedirectRowInput = { from?: unknown; to?: unknown; status?: unknown; note?: unknown }

function readStatus(value: unknown): RedirectStatus | null {
  if (value === undefined || value === null || value === '') return 301
  const n = typeof value === 'number' ? value : Number(String(value).trim())
  return n === 301 || n === 302 ? n : null
}

function readNote(value: unknown): string | null {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') return null
  // One line of plain text: control characters (newlines included) become spaces.
  const note = value.replace(/[\x00-\x1f\x7f]+/g, ' ').trim()
  return note.length > REDIRECT_NOTE_MAX ? null : note
}

type RowCheck = { rule: RedirectRule } | { error: string } | { blank: true }

/** One row on its own: its shape and its addresses, not how it sits with the others. */
export function checkRedirectRow(row: RedirectRowInput, siteOrigin: string): RowCheck {
  const blank = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && !v.trim())
  if (blank(row.from) && blank(row.to)) return { blank: true }
  const from = normalizeRedirectSource(row.from)
  if (!from) return { error: 'the old URL is not a path on this site' }
  const fromProblem = redirectSourceProblem(from)
  if (fromProblem) return { error: `${from} ${fromProblem}` }
  const to = normalizeRedirectTarget(row.to, siteOrigin)
  if (!to) return { error: 'the new URL must be a path on this site (/new-page) or a full http(s) link' }
  const toProblem = redirectTargetProblem(to)
  if (toProblem) return { error: `${to} ${toProblem}` }
  if (targetKey(to) === from) return { error: `${from} redirects to itself` }
  const status = readStatus(row.status)
  if (!status) return { error: 'the type must be 301 (permanent) or 302 (temporary)' }
  const note = readNote(row.note)
  if (note === null) return { error: `the note is longer than ${REDIRECT_NOTE_MAX} characters` }
  return { rule: { from, to, status, note } }
}

export type RedirectCheckOptions = {
  siteOrigin: string
  /** Old addresses another list already redirects (All City Pages → Old URL redirects), and where. */
  reserved?: ReadonlyMap<string, string>
  /** Pages that list sends visitors to (as keys, "/all-city/x"), and from where: redirecting one makes a chain. */
  reservedTargets?: ReadonlyMap<string, string>
}

/** A chain the editor can shorten: the row and where its destination finally lands. */
export type RedirectChain = { index: number; final: string }

/**
 * Where each row's destination finally lands when it is itself an old address
 * on the list, and which rows go round in a circle. Indexes are into `rules`.
 */
export function findRedirectChains(rules: readonly RedirectRule[]): { chains: RedirectChain[]; loops: number[][] } {
  const byFrom = new Map<string, number>()
  rules.forEach((rule, i) => byFrom.set(rule.from, i))
  const chains: RedirectChain[] = []
  const loops: number[][] = []
  const seenLoops = new Set<string>()

  rules.forEach((rule, i) => {
    let key = targetKey(rule.to)
    if (!key || !byFrom.has(key)) return
    const path = [i]
    let final = rule.to
    for (let step = 0; key && byFrom.has(key) && step < CHAIN_MAX; step++) {
      const next = byFrom.get(key)!
      if (path.includes(next)) {
        const loop = path.slice(path.indexOf(next))
        const id = [...loop].sort((a, b) => a - b).join(',')
        if (!seenLoops.has(id)) {
          seenLoops.add(id)
          loops.push(loop)
        }
        return
      }
      path.push(next)
      final = rules[next].to
      key = targetKey(final)
    }
    if (key && byFrom.has(key)) return // longer than CHAIN_MAX: reported as a loop by its members
    chains.push({ index: i, final })
  })
  return { chains, loops }
}

/**
 * A list as the editor sent it, checked: the clean rows, and every problem by
 * row number (1-based, as the editor shows them). Blank rows are dropped.
 * Chains (a destination that is itself redirected) and loops are refused: the
 * editor offers to shorten a chain in one click, and a loop needs a person.
 */
export function checkRedirects(input: readonly RedirectRowInput[], options: RedirectCheckOptions): { rows: RedirectRule[]; errors: string[] } {
  const rows: RedirectRule[] = []
  const rowNumbers: number[] = []
  const errors: string[] = []
  const seen = new Map<string, number>()

  input.forEach((row, i) => {
    const n = i + 1
    if (!row || typeof row !== 'object') return void errors.push(`Row ${n}: not a redirect.`)
    const checked = checkRedirectRow(row, options.siteOrigin)
    if ('blank' in checked) return
    if ('error' in checked) return void errors.push(`Row ${n}: ${checked.error}.`)
    const { rule } = checked
    const first = seen.get(rule.from)
    if (first) return void errors.push(`Row ${n}: ${rule.from} is already on row ${first}.`)
    const elsewhere = options.reserved?.get(rule.from)
    if (elsewhere) return void errors.push(`Row ${n}: ${rule.from} already redirects to ${elsewhere} in All City Pages → Old URL redirects.`)
    const landing = options.reservedTargets?.get(rule.from)
    if (landing) return void errors.push(`Row ${n}: All City Pages → Old URL redirects sends ${landing} to ${rule.from}; redirecting it as well makes a chain. Change that list first.`)
    const toKey = targetKey(rule.to)
    const reservedTarget = toKey ? options.reserved?.get(toKey) : undefined
    if (reservedTarget) return void errors.push(`Row ${n}: ${rule.to} itself redirects to ${reservedTarget}; point straight there.`)
    seen.set(rule.from, n)
    rows.push(rule)
    rowNumbers.push(n)
  })

  const { chains, loops } = findRedirectChains(rows)
  for (const loop of loops) {
    errors.push(`Rows ${loop.map((i) => rowNumbers[i]).join(', ')} redirect in a circle (${loop.map((i) => rows[i].from).join(' → ')} → ${rows[loop[0]].from}).`)
  }
  for (const chain of chains) {
    errors.push(`Row ${rowNumbers[chain.index]}: ${rows[chain.index].to} is itself redirected; point it straight at ${chain.final} (Shorten chains does this).`)
  }
  if (rows.length > REDIRECTS_MAX) errors.push(`At most ${REDIRECTS_MAX} redirects.`)
  return { rows, errors }
}

/**
 * A stored list, read back (Redis): the rows that still pass on their own,
 * the rest dropped, the first of any duplicate kept. Not an array (a corrupt
 * record) gives null, so the caller keeps its fallback. Never throws.
 */
export function conformRedirects(raw: unknown, siteOrigin: string): RedirectRule[] | null {
  if (!Array.isArray(raw)) return null
  const rules: RedirectRule[] = []
  const seen = new Set<string>()
  for (const row of raw) {
    if (rules.length >= REDIRECTS_MAX) break
    if (!row || typeof row !== 'object') continue
    const checked = checkRedirectRow(row as RedirectRowInput, siteOrigin)
    if (!('rule' in checked) || seen.has(checked.rule.from)) continue
    seen.add(checked.rule.from)
    rules.push(checked.rule)
  }
  return rules
}

/**
 * Where the proxy sends this request: the rule's destination, with the
 * request's query string carried over (ad and email tags) unless the
 * destination sets the same parameter itself. A path destination stays on the
 * request's own origin; null if, against every check above, it would not.
 */
export function redirectLocation(rule: RedirectRule, requestUrl: URL): URL | null {
  let target: URL
  try {
    target = new URL(rule.to, requestUrl)
  } catch {
    return null
  }
  if (!isExternalTarget(rule.to) && target.origin !== requestUrl.origin) return null
  const own = new Set(target.searchParams.keys())
  requestUrl.searchParams.forEach((value, key) => {
    if (!own.has(key)) target.searchParams.append(key, value)
  })
  return target
}

// ─── CSV (the editor's import and export) ────────────────────────────────────

/** Cells a spreadsheet would run as a formula start with one of these. */
const FORMULA = /^[=+\-@\t\r]/

function csvCell(value: string): string {
  // A leading quote makes Excel and Sheets show a formula-looking cell as text.
  const safe = FORMULA.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export const REDIRECTS_CSV_HEADER = ['old_url', 'new_url', 'type', 'note'] as const

export function redirectsToCsv(rules: readonly { from: string; to: string; status: number | string; note: string }[]): string {
  const lines = [REDIRECTS_CSV_HEADER.join(',')]
  for (const rule of rules) lines.push([rule.from, rule.to, String(rule.status), rule.note].map(csvCell).join(','))
  return `${lines.join('\r\n')}\r\n`
}

/** RFC 4180 rows: quoted cells, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && !cell) quoted = true
    else if (c === ',' || c === '\t') {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((value) => value.trim()))
}

/**
 * Rows from an imported CSV: old URL, new URL, then optionally the type (301
 * or 302) and a note. A header row is skipped. A leading quote added by our
 * own export (against spreadsheet formulas) is taken off again.
 */
export function redirectRowsFromCsv(text: string): { from: string; to: string; status: string; note: string }[] {
  const unquote = (value: string | undefined) => (value ?? '').trim().replace(/^'(?=[=+\-@])/, '')
  const rows = parseCsv(text)
  const first = rows[0]?.map((cell) => cell.trim().toLowerCase()) ?? []
  const hasHeader = ['old_url', 'old url', 'from', 'source', 'old'].includes(first[0] ?? '')
  return rows.slice(hasHeader ? 1 : 0).map((cells) => ({
    from: unquote(cells[0]),
    to: unquote(cells[1]),
    status: unquote(cells[2]) || '301',
    note: unquote(cells[3]),
  }))
}
