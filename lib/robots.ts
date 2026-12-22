import { CRAWLERS, DISALLOWED_PATHS, type Crawler } from '@/config/crawlers'

/**
 * robots.txt as the admin edits it (Admin → Robots.txt). Pure: the editor's
 * live preview, the Server Actions and the /robots.txt route all build the
 * file through buildRobotsTxt, so the preview is exactly what is served.
 *
 * What the admin can change, and what stays fixed:
 *
 * - Each crawler in config/crawlers.ts can be switched between allowed and
 *   blocked. Only the switches that differ from the code are stored, so a
 *   crawler added to the code later still shows up with its default.
 * - Crawlers not in the code can be added, allowed or blocked.
 * - Extra paths can be kept from every crawler, on top of the private paths
 *   (cart, checkout, account, order links), which are always there: they also
 *   drive those pages' noindex (lib/seo.ts), and must not drift apart.
 * - Extra lines go after the catch-all group, checked line by line.
 *
 * The guard: a file that keeps Googlebot or Bingbot off the homepage or one of
 * the main sections can only be saved when the admin confirmed exactly those
 * blocks (confirmedBlocks), which the editor asks for in words. A later edit
 * that blocks more asks again. One wrong line otherwise takes the site out of
 * search. The guard reads the file the way Google's parser does
 * (github.com/google/robotstxt): a group's name is read up to its first
 * character outside letters, `_` and `-` ("Googlebot2" is Googlebot), and
 * wildcards are matched without regular expressions, so no pattern an admin
 * types can make the check slow.
 */

export type RobotsCustomAgent = { userAgent: string; allow: boolean; note: string }

export type RobotsSettings = {
  /** Crawlers from config/crawlers.ts switched away from their default: user agent → allowed. */
  overrides: Record<string, boolean>
  /** Crawlers the code does not name. */
  custom: RobotsCustomAgent[]
  /** Paths no crawler may fetch, on top of the private paths. */
  disallow: string[]
  /** Lines added after the catch-all group. */
  extra: string
  /**
   * The blocks the admin accepted, as "Agent /path" (blockKey): the file may
   * keep a search engine out of exactly these and no more.
   */
  confirmedBlocks: string[]
}

export const ROBOTS_DEFAULT: RobotsSettings = { overrides: {}, custom: [], disallow: [], extra: '', confirmedBlocks: [] }

export const ROBOTS_LIMITS = { custom: 50, disallow: 200, extraLines: 100, extraChars: 5000, note: 200, value: 500 } as const

/** The private paths every crawler is kept from, always. */
export const LOCKED_DISALLOW: readonly string[] = DISALLOWED_PATHS

/** The pages whose loss from search the guard watches. */
export const GUARDED_PATHS: readonly string[] = ['/', '/shipping-containers-for-sale/', '/product/any-product/', '/all-city/any-city/', '/shipping-containers-blogs/']
/** The crawlers whose loss the guard watches. */
export const GUARDED_AGENTS: readonly string[] = ['Googlebot', 'Bingbot']

const AGENT = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/
const UNSAFE = /[\x00-\x1f\x7f]/
const PATH = /^\/[^\s\x00-\x1f\x7f#]{0,299}$/

/**
 * The name a crawler matches a group by, as Google's parser reads a
 * User-agent value: up to the first character that is not a letter, `_` or
 * `-`, case ignored. `*` stays `*`.
 */
export function agentToken(value: string): string {
  const trimmed = value.trim()
  if (trimmed.startsWith('*')) return '*'
  return (/^[A-Za-z_-]*/.exec(trimmed)?.[0] ?? '').toLowerCase()
}

const builtInTokens = new Set(CRAWLERS.map((crawler) => agentToken(crawler.userAgent)))

/** "Googlebot /" — one blocked crawler and page, as the guard reports it and the admin confirms it. */
export function blockKey(block: { agent: string; path: string }): string {
  return `${block.agent} ${block.path}`
}

/** The code's crawlers with the admin's switches applied, in the code's order. */
export function effectiveCrawlers(settings: RobotsSettings): (Crawler & { overridden: boolean })[] {
  return CRAWLERS.map((crawler) => {
    const override = settings.overrides[crawler.userAgent]
    return typeof override === 'boolean' && override !== crawler.allow
      ? { ...crawler, allow: override, overridden: true }
      : { ...crawler, overridden: false }
  })
}

/**
 * The file, in the shape Next's robots.ts wrote it: one group per named
 * crawler, the catch-all group last (so a named crawler's own group wins),
 * then the extra lines, then Host and Sitemap.
 */
export function buildRobotsTxt(settings: RobotsSettings, siteUrl: string): string {
  const disallow = [...LOCKED_DISALLOW, ...settings.disallow.filter((path) => !LOCKED_DISALLOW.includes(path))]
  const group = (agent: string, allow: boolean) =>
    allow ? [`User-Agent: ${agent}`, 'Allow: /', ...disallow.map((path) => `Disallow: ${path}`)] : [`User-Agent: ${agent}`, 'Disallow: /']

  const groups = [
    ...effectiveCrawlers(settings).map((crawler) => group(crawler.userAgent, crawler.allow)),
    ...settings.custom.map((agent) => group(agent.userAgent, agent.allow)),
  ]
  const catchAll = group('*', true)
  const extra = extraLines(settings.extra)
  const blocks = [...groups.map((lines) => lines.join('\n')), [...catchAll, ...extra].join('\n'), [`Host: ${siteUrl}`, `Sitemap: ${siteUrl}/sitemap.xml`].join('\n')]
  return `${blocks.join('\n\n')}\n`
}

function extraLines(extra: string): string[] {
  return extra
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** Why one extra line is refused, or null. */
function extraLineProblem(line: string): string | null {
  if (UNSAFE.test(line)) return 'has a control character'
  if (line.length > ROBOTS_LIMITS.value) return `is longer than ${ROBOTS_LIMITS.value} characters`
  if (line.startsWith('#')) return null
  const match = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line)
  if (!match) return 'is not "Field: value"'
  const field = match[1].toLowerCase()
  const value = match[2].replace(/\s+#.*$/, '').trim()
  switch (field) {
    case 'user-agent':
      return value === '*' || AGENT.test(value) ? null : 'needs a crawler name (letters, digits, . _ -) or *'
    case 'allow':
    case 'disallow':
      return value === '' || value.startsWith('/') || value.startsWith('*') ? null : 'needs a path starting with / or *'
    case 'crawl-delay':
      return /^\d{1,3}(?:\.\d+)?$/.test(value) ? null : 'needs a number of seconds'
    case 'sitemap':
      return /^https?:\/\/[^\s]+$/i.test(value) ? null : 'needs a full http(s) link'
    default:
      return 'uses a field crawlers do not read here (User-agent, Allow, Disallow, Crawl-delay, Sitemap)'
  }
}

/**
 * The admin's input checked: clean settings, or every problem. Built-in
 * switches that match the code's default are dropped (nothing to store).
 * The guard runs last, on the file these settings would produce.
 */
export function checkRobotsSettings(input: unknown, siteUrl: string): { value: RobotsSettings | null; errors: string[] } {
  const errors: string[] = []
  if (!input || typeof input !== 'object') return { value: null, errors: ['Not a robots.txt setting.'] }
  const raw = input as Record<string, unknown>

  const overrides: Record<string, boolean> = {}
  if (raw.overrides !== undefined) {
    if (!raw.overrides || typeof raw.overrides !== 'object' || Array.isArray(raw.overrides)) errors.push('The crawler switches are not valid.')
    else
      for (const [agent, allow] of Object.entries(raw.overrides as Record<string, unknown>)) {
        const crawler = CRAWLERS.find((c) => c.userAgent === agent)
        if (!crawler) errors.push(`${agent.slice(0, 80)} is not one of the listed crawlers.`)
        else if (typeof allow !== 'boolean') errors.push(`${agent}: the switch is not on or off.`)
        else if (allow !== crawler.allow) overrides[agent] = allow
      }
  }

  const custom: RobotsCustomAgent[] = []
  const customRaw = raw.custom ?? []
  if (!Array.isArray(customRaw)) errors.push('The added crawlers are not a list.')
  else {
    if (customRaw.length > ROBOTS_LIMITS.custom) errors.push(`At most ${ROBOTS_LIMITS.custom} added crawlers.`)
    const seen = new Set<string>()
    customRaw.slice(0, ROBOTS_LIMITS.custom).forEach((row, i) => {
      const n = i + 1
      const r = (row ?? {}) as Record<string, unknown>
      const agent = typeof r.userAgent === 'string' ? r.userAgent.trim() : ''
      if (!agent && !(typeof r.note === 'string' && r.note.trim())) return
      if (!AGENT.test(agent)) return void errors.push(`Added crawler ${n}: the name may use letters, digits, dots, hyphens and underscores (up to 80).`)
      // Compared as crawlers read the name: "Googlebot2" would be read as Googlebot.
      const key = agentToken(agent)
      if (!key) return void errors.push(`Added crawler ${n}: the name must start with a letter.`)
      if (builtInTokens.has(key)) return void errors.push(`Added crawler ${n}: crawlers read ${agent} as ${CRAWLERS.find((c) => agentToken(c.userAgent) === key)?.userAgent}, which is already in the list above.`)
      if (seen.has(key)) return void errors.push(`Added crawler ${n}: ${agent} is the same crawler as another one added here.`)
      const note = typeof r.note === 'string' ? r.note.replace(/[\x00-\x1f\x7f]+/g, ' ').trim() : ''
      if (note.length > ROBOTS_LIMITS.note) return void errors.push(`Added crawler ${n}: the note is longer than ${ROBOTS_LIMITS.note} characters.`)
      seen.add(key)
      custom.push({ userAgent: agent, allow: r.allow === true, note })
    })
  }

  const disallow: string[] = []
  const disallowRaw = raw.disallow ?? []
  if (!Array.isArray(disallowRaw)) errors.push('The extra paths are not a list.')
  else {
    if (disallowRaw.length > ROBOTS_LIMITS.disallow) errors.push(`At most ${ROBOTS_LIMITS.disallow} extra paths.`)
    for (const value of disallowRaw.slice(0, ROBOTS_LIMITS.disallow)) {
      const path = typeof value === 'string' ? value.trim() : ''
      if (!path) continue
      if (!PATH.test(path)) {
        errors.push(`Extra path "${path.slice(0, 80)}" must start with / and have no spaces (up to 300 characters).`)
        continue
      }
      if (!disallow.includes(path) && !LOCKED_DISALLOW.includes(path)) disallow.push(path)
    }
  }

  const extraRaw = raw.extra ?? ''
  let extra = ''
  if (typeof extraRaw !== 'string') errors.push('The extra lines are not text.')
  else if (extraRaw.length > ROBOTS_LIMITS.extraChars) errors.push(`The extra lines are longer than ${ROBOTS_LIMITS.extraChars} characters.`)
  else {
    const lines = extraLines(extraRaw)
    if (lines.length > ROBOTS_LIMITS.extraLines) errors.push(`At most ${ROBOTS_LIMITS.extraLines} extra lines.`)
    lines.forEach((line, i) => {
      const problem = extraLineProblem(line)
      if (problem) errors.push(`Extra line ${i + 1} (${line.slice(0, 60)}) ${problem}.`)
    })
    extra = lines.join('\n')
  }

  const confirmed = Array.isArray(raw.confirmedBlocks) ? raw.confirmedBlocks.filter((key): key is string => typeof key === 'string').slice(0, 50) : []
  const value: RobotsSettings = { overrides, custom, disallow, extra, confirmedBlocks: [] }
  if (errors.length) return { value: null, errors }

  const blocked = blockedForSearch(buildRobotsTxt(value, siteUrl))
  const unconfirmed = blocked.filter((block) => !confirmed.includes(blockKey(block)))
  if (unconfirmed.length) {
    errors.push(`This robots.txt keeps ${unconfirmed.map((b) => `${b.agent} out of ${b.path}`).join(', ')}. Tick the confirmation to save it anyway.`)
    return { value: null, errors }
  }
  // Only what is blocked now stays confirmed: a later edit that blocks more asks again.
  value.confirmedBlocks = blocked.map(blockKey)
  return { value, errors }
}

/**
 * A stored record read back: the settings if they still pass, else null (the
 * caller falls back to the defaults). Lenient about what the code changed
 * since it was saved: a switch for a crawler the code no longer names, or an
 * added crawler the code now names itself, is dropped rather than losing the
 * whole record. Everything else, the guard included, is checked as on save.
 */
export function conformRobotsSettings(raw: unknown, siteUrl: string): RobotsSettings | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const overrides =
    record.overrides && typeof record.overrides === 'object' && !Array.isArray(record.overrides)
      ? Object.fromEntries(Object.entries(record.overrides as Record<string, unknown>).filter(([agent, allow]) => typeof allow === 'boolean' && CRAWLERS.some((c) => c.userAgent === agent)))
      : record.overrides
  const custom = Array.isArray(record.custom)
    ? record.custom.filter((row) => {
        const agent = row && typeof row === 'object' ? (row as Record<string, unknown>).userAgent : undefined
        return typeof agent !== 'string' || !builtInTokens.has(agentToken(agent))
      })
    : record.custom
  return checkRobotsSettings({ ...record, overrides, custom }, siteUrl).value
}

// ─── Reading a robots.txt the way Google does (for the guard) ─────────────────

type Rule = { allow: boolean; path: string }
type Group = { agents: string[]; rules: Rule[] }

/** Groups as Google reads them: consecutive User-agent lines share the rules that follow. */
export function parseRobotsTxt(text: string): Group[] {
  const groups: Group[] = []
  let current: Group | null = null
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim()
    const match = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line)
    if (!match) continue
    const field = match[1].toLowerCase()
    const value = match[2].trim()
    if (field === 'user-agent') {
      if (!current || current.rules.length) {
        current = { agents: [], rules: [] }
        groups.push(current)
      }
      current.agents.push(agentToken(value))
    } else if ((field === 'allow' || field === 'disallow') && current) {
      // An empty Disallow allows everything: no rule.
      if (value) current.rules.push({ allow: field === 'allow', path: value })
    }
  }
  return groups
}

function rulesFor(groups: Group[], agent: string): Rule[] {
  const name = agentToken(agent)
  const own = groups.filter((g) => g.agents.includes(name))
  return (own.length ? own : groups.filter((g) => g.agents.includes('*'))).flatMap((g) => g.rules)
}

/**
 * Does a robots.txt path pattern match this path? `*` matches any run of
 * characters, a final `$` anchors the end; otherwise a prefix match. Google's
 * own algorithm (robots.cc Matches): the set of positions the pattern so far
 * can end at, one pattern character at a time. Time is pattern length × path
 * length at worst, whatever the pattern, unlike a regular expression.
 */
function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith('$')
  const body = anchored ? pattern.slice(0, -1) : pattern
  let positions = [0]
  for (const c of body) {
    if (c === '*') {
      const from = positions[0]
      positions = []
      for (let p = from; p <= path.length; p++) positions.push(p)
      continue
    }
    const next: number[] = []
    for (const p of positions) if (p < path.length && path[p] === c) next.push(p + 1)
    if (!next.length) return false
    positions = next
  }
  return anchored ? positions[positions.length - 1] === path.length : true
}

/** May this crawler fetch this path? The longest matching rule wins; on a tie, Allow does. */
export function robotsAllows(text: string, agent: string, path: string): boolean {
  let best: Rule | null = null
  for (const rule of rulesFor(parseRobotsTxt(text), agent)) {
    if (!matches(rule.path, path)) continue
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow)) best = rule
  }
  return !best || best.allow
}

/** Which watched search crawlers this file keeps from which watched pages. */
export function blockedForSearch(text: string): { agent: string; path: string }[] {
  const blocked: { agent: string; path: string }[] = []
  for (const agent of GUARDED_AGENTS) for (const path of GUARDED_PATHS) if (!robotsAllows(text, agent, path)) blocked.push({ agent, path })
  return blocked
}
