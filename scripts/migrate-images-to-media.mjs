#!/usr/bin/env node
/**
 * Moves the admin settings' images into Media (docs/reference/image-migration.md, part C).
 *
 * Run it with the same loader as the unit tests, so it can read the TypeScript defaults:
 *
 *   node --experimental-strip-types --disable-warning=ExperimentalWarning \
 *     --import ./tests/unit/register.mjs scripts/migrate-images-to-media.mjs <step>
 *
 * Steps, in order. Each one only does what it says:
 *
 *   report    (default) List every image link, fetch each file to check it exists,
 *             and say what would be uploaded. Uploads nothing, writes nothing
 *             except the report.
 *   upload    Upload each file not yet in Media, once. Saves old link → Media file
 *             in the map file after every upload, so a rerun skips what's done.
 *   redis     Swap old links for Media links in the saved settings in Redis.
 *             Backs up every record it changes first.
 *   code      Swap old links for Media links in the built-in defaults (lib/data, config).
 *   restore <backup.json>   Put backed-up Redis records back.
 *
 * Delivered Containers is never touched (decision D4).
 * Files live in docs/reference/image-migration/ (not in git).
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = process.cwd()
const WORK = path.join(ROOT, 'docs/reference/image-migration')
const MAP_FILE = path.join(WORK, 'map.json')
const REPORT_FILE = path.join(WORK, 'report.md')
/** Files fetched at once. Uploads also wait out the backend's limit (about 30 at a time, then a pause). */
const CONCURRENCY = 1

// ---- Settings -------------------------------------------------------------

/** The built-in defaults of each admin screen: module, export, and the screen's short name (used in file names). */
const DEFAULTS = [
  ['config/pageSeoDefaults.ts', 'PAGE_SEO_DEFAULTS', 'seo'],
  ['lib/data/allCityTemplate.ts', 'ALL_CITY_TEMPLATE_DEFAULT', 'allcity'],
  ['lib/data/allCityDepots.ts', 'ALL_CITY_DEPOTS', 'allcity'],
  ['lib/data/locationTemplate.ts', 'LOCATION_TEMPLATE_DEFAULT', 'location'],
  ['lib/data/locationPages.ts', 'LOCATION_PAGES', 'location'],
  ['lib/data/gbpShared.ts', 'GBP_SHARED_DEFAULTS', 'gbp'],
  ['lib/data/gbpPages.ts', 'GBP_PAGES', 'gbp'],
  ['lib/data/gbpTemplate.ts', 'GBP_TEMPLATE_DEFAULT', 'gbp'],
]

/** Saved settings in Redis that hold images (A3: only GBP has any today; the others are checked anyway). */
const REDIS_PATTERNS = [
  ['oss-next:onsite:seo:*', 'seo'],
  ['oss-next:onsite:allcity:*', 'allcity'],
  ['oss-next:onsite:location*', 'location'],
  ['oss-next:onsite:gbp:*', 'gbp'],
]

/** Files the `code` step may edit. Tests and the Delivered Containers archive are left alone. */
const CODE_DIRS = ['lib/data', 'config']
const CODE_SKIP = /deliveredContainers|\.test\./

/** Constants the data files build links from: `${CDN}/2022/...`. */
const BASES = {
  CDN: 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads',
  LOCATION_MEDIA: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana',
}

const IMAGE_LINK = /^(\/images\/\S+|https?:\/\/\S+\.(?:webp|jpe?g|png|gif|svg|avif))$/i
const UPLOADABLE = /\.(webp|jpe?g|png|gif)$/i // what Media accepts (MediaLibraryDialog ACCEPT)

// ---- Helpers ----------------------------------------------------------------

function loadEnv() {
  const env = {}
  for (const line of fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line)
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return env
}

/** Every image link inside a value, with the path to it (`hero.badges.0.src`). */
function findLinks(value, at = '', out = []) {
  if (typeof value === 'string') {
    if (IMAGE_LINK.test(value.trim())) out.push({ link: value.trim(), at })
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => findLinks(v, at ? `${at}.${i}` : String(i), out))
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) findLinks(v, at ? `${at}.${k}` : k, out)
  }
  return out
}

/** Image objects (`{ src, width, height }`), to compare their stored size with Media's. */
function findSizes(value, out = new Map()) {
  if (Array.isArray(value)) value.forEach((v) => findSizes(v, out))
  else if (value && typeof value === 'object') {
    const src = value.src ?? value.url
    if (typeof src === 'string' && typeof value.width === 'number' && typeof value.height === 'number') {
      out.set(src, [...(out.get(src) ?? []), [value.width, value.height]])
    }
    for (const v of Object.values(value)) findSizes(v, out)
  }
  return out
}

const sha256 = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex')

function mediaName(link, screen) {
  const base = decodeURIComponent(link.split('/').pop() ?? 'image').replace(/[^\w.-]+/g, '-')
  return `migrated-${screen}-${base}`
}

function readMap() {
  try {
    return JSON.parse(fs.readFileSync(MAP_FILE, 'utf8'))
  } catch {
    return {}
  }
}

function writeMap(map) {
  fs.mkdirSync(WORK, { recursive: true })
  fs.writeFileSync(MAP_FILE, JSON.stringify(map, null, 1))
}

async function pool(items, size, task) {
  let next = 0
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) await task(items[next++])
  }))
}

// ---- Backend ------------------------------------------------------------------

function backend(env) {
  const base = env.NEXT_OSS_BACKEND_URL.replace(/\/+$/, '')
  const headers = { Authorization: `Bearer ${env.BACKEND_FILES_API_KEY}` }
  return {
    /** Every file in Media, by the fingerprint of the file as uploaded. */
    async filesByOriginalHash() {
      const byHash = new Map()
      for (let offset = 0; ; offset += 100) {
        const res = await fetch(`${base}/api/files/?limit=100&offset=${offset}`, { headers })
        if (!res.ok) throw new Error(`Media list: HTTP ${res.status}`)
        const body = await res.json()
        for (const f of body.results ?? []) byHash.set(f.original?.sha256 ?? f.sha256, f)
        if (!body.results?.length || offset + 100 >= body.count) break
      }
      return byHash
    },
    async upload(bytes, name, type) {
      const form = new FormData()
      form.append('file', new Blob([bytes], { type }), name)
      for (let attempt = 1; ; attempt++) {
        const res = await fetch(`${base}/api/files/`, { method: 'POST', headers, body: form })
        if (res.ok) return res.json()
        const text = await res.text()
        // Throttled: wait as long as the backend says ("Expected available in 36 seconds"), then try again.
        if (res.status === 429 && attempt <= 20) {
          const seconds = Number(res.headers.get('retry-after')) || Number(/available in (\d+)/.exec(text)?.[1]) || 30
          console.log(`  throttled: waiting ${seconds + 1}s`)
          await new Promise((r) => setTimeout(r, (seconds + 1) * 1000))
          continue
        }
        if (attempt >= 3 || res.status < 500) throw new Error(`upload ${name}: HTTP ${res.status} ${text.slice(0, 200)}`)
        await new Promise((r) => setTimeout(r, 2000 * attempt))
      }
    },
  }
}

async function redisClient(env) {
  const { Redis } = await import('@upstash/redis')
  let url = env.NEXT_UPSTASH_REDIS_REST_URL
  if (!/^https?:/.test(url)) url = `https://${url}`
  return new Redis({ url, token: env.NEXT_UPSTASH_REDIS_REST_TOKEN, automaticDeserialization: false })
}

async function redisRecords(redis) {
  const records = []
  for (const [pattern, screen] of REDIS_PATTERNS) {
    let cursor = '0'
    do {
      const [c, keys] = await redis.scan(cursor, { match: pattern, count: 500 })
      cursor = String(c)
      for (const key of keys) {
        if ((await redis.type(key)) !== 'string') continue
        const raw = await redis.get(key)
        let value
        try {
          value = JSON.parse(raw)
        } catch {
          continue
        }
        records.push({ key, screen, raw, value })
      }
    } while (cursor !== '0')
  }
  return records
}

// ---- Collect ------------------------------------------------------------------

/** Every image link in the defaults and in Redis: link → { screens, places, sizes }. */
async function collect(redis) {
  const links = new Map()
  const sizes = new Map()
  const add = (link, screen, place) => {
    const entry = links.get(link) ?? { screens: new Set(), places: [] }
    entry.screens.add(screen)
    entry.places.push(place)
    links.set(link, entry)
  }
  for (const [file, name, screen] of DEFAULTS) {
    const mod = await import(pathToFileURL(path.join(ROOT, file)).href)
    const value = mod[name]
    for (const { link, at } of findLinks(value)) add(link, screen, `${file} ${name}.${at}`)
    for (const [src, list] of findSizes(value)) sizes.set(src, [...(sizes.get(src) ?? []), ...list])
  }
  const records = redis ? await redisRecords(redis) : []
  for (const r of records) {
    for (const { link, at } of findLinks(r.value)) add(link, r.screen, `redis ${r.key} ${at}`)
    for (const [src, list] of findSizes(r.value)) sizes.set(src, [...(sizes.get(src) ?? []), ...list])
  }
  return { links, sizes, records }
}

async function fetchBytes(link) {
  if (link.startsWith('/')) {
    const file = path.join(ROOT, 'public', decodeURIComponent(link))
    return fs.existsSync(file) ? { bytes: fs.readFileSync(file) } : { error: 'not in public/' }
  }
  try {
    const res = await fetch(link)
    if (!res.ok) return { error: `HTTP ${res.status}` }
    return { bytes: Buffer.from(await res.arrayBuffer()), type: res.headers.get('content-type') ?? undefined }
  } catch (e) {
    return { error: e.message }
  }
}

function contentType(link, fallback) {
  const ext = link.split('.').pop().toLowerCase()
  return { webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif' }[ext] ?? fallback ?? 'application/octet-stream'
}

// ---- Steps --------------------------------------------------------------------

async function report(env, { upload = false } = {}) {
  const redis = await redisClient(env)
  const { links, sizes } = await collect(redis)
  const media = backend(env)
  const inMedia = await media.filesByOriginalHash()
  const map = readMap()
  const rows = []
  const all = [...links.keys()].sort()
  let done = 0
  await pool(all, CONCURRENCY, async (link) => {
    const entry = links.get(link)
    const screen = [...entry.screens][0]
    const row = { link, screen, places: entry.places.length, status: '' }
    rows.push(row)
    if (/bbq-spaces\.sfo3\.cdn\.digitaloceanspaces\.com\/solana\/photos\//.test(link) && !map[link]) {
      row.status = 'already a Media link'
      return
    }
    if (map[link]) {
      row.status = 'done earlier'
      row.media = map[link]
      return
    }
    if (!UPLOADABLE.test(link)) {
      row.status = 'skip: Media takes only webp, jpg, png, gif'
      return
    }
    const got = await fetchBytes(link)
    if (got.error) {
      row.status = `MISSING (${got.error})`
      return
    }
    const hash = sha256(got.bytes)
    row.kb = Math.round(got.bytes.length / 1024)
    const existing = inMedia.get(hash)
    if (existing) {
      map[link] = { id: existing.id, url: existing.url, width: existing.width, height: existing.height }
      row.status = 'already in Media (same file)'
      row.media = map[link]
      if (upload) writeMap(map)
      return
    }
    if (!upload) {
      row.status = 'would upload'
      return
    }
    const file = await media.upload(got.bytes, mediaName(link, screen), contentType(link, got.type))
    // The same bytes at another link reuse this upload.
    inMedia.set(hash, file)
    map[link] = { id: file.id, url: file.url, width: file.width, height: file.height }
    writeMap(map)
    row.status = 'uploaded'
    row.media = map[link]
    done++
    if (done % 10 === 0) console.log(`  ${done} uploaded`)
  })

  // Stored sizes that differ from the file's real size: the page could shift while loading.
  const sizeNotes = []
  for (const row of rows) {
    if (!row.media?.width) continue
    for (const [w, h] of sizes.get(row.link) ?? []) {
      const stored = w / h
      const real = row.media.width / row.media.height
      if (Math.abs(stored - real) / real > 0.02) sizeNotes.push(`${row.link}: saved ${w}×${h}, file ${row.media.width}×${row.media.height}`)
    }
  }

  rows.sort((a, b) => a.status.localeCompare(b.status) || a.link.localeCompare(b.link))
  const count = (s) => rows.filter((r) => r.status.startsWith(s)).length
  const md = [
    `# Image migration report`,
    ``,
    `${new Date().toISOString()} · step: ${upload ? 'upload' : 'report (nothing uploaded)'}`,
    ``,
    `| | Files |`,
    `|---|---|`,
    `| Image links found | ${rows.length} |`,
    `| Would upload | ${count('would upload')} |`,
    `| Uploaded now | ${count('uploaded')} |`,
    `| Already in Media | ${count('already in Media') + count('done earlier') + count('already a Media link')} |`,
    `| Missing (can't be fetched) | ${count('MISSING')} |`,
    `| Skipped (type Media won't take) | ${count('skip')} |`,
    `| Saved size differs from the file | ${sizeNotes.length} |`,
    ``,
    `## Every link`,
    ``,
    `| Status | Screen | Uses | KB | Link |`,
    `|---|---|---|---|---|`,
    ...rows.map((r) => `| ${r.status} | ${r.screen} | ${r.places} | ${r.kb ?? ''} | ${r.link} |`),
    ``,
    `## Saved size differs from the file`,
    ``,
    ...(sizeNotes.length ? sizeNotes.map((n) => `- ${n}`) : ['None.']),
    ``,
  ].join('\n')
  fs.mkdirSync(WORK, { recursive: true })
  fs.writeFileSync(REPORT_FILE, md)
  console.log(md.split('## Every link')[0])
  console.log(`Report: ${REPORT_FILE}`)
}

/** Replace links inside a JSON value, only where a whole string equals an old link. */
function swap(value, map) {
  if (typeof value === 'string') return map[value.trim()]?.url ?? value
  if (Array.isArray(value)) return value.map((v) => swap(v, map))
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) out[k] = swap(v, map)
    // An image object whose link changed takes the Media file's real size.
    const before = value.src ?? value.url
    const after = out.src ?? out.url
    const file = typeof before === 'string' ? map[before.trim()] : undefined
    if (file && after !== before && typeof value.width === 'number' && file.width && file.height) {
      out.width = file.width
      out.height = file.height
    }
    return out
  }
  return value
}

async function applyRedis(env) {
  const map = readMap()
  const redis = await redisClient(env)
  const records = await redisRecords(redis)
  const changed = records
    .map((r) => ({ ...r, next: JSON.stringify(swap(r.value, map)) }))
    .filter((r) => r.next !== JSON.stringify(r.value))
  if (!changed.length) return console.log('Nothing in Redis to change.')
  fs.mkdirSync(WORK, { recursive: true })
  const backup = path.join(WORK, `redis-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
  fs.writeFileSync(backup, JSON.stringify(changed.map((r) => ({ key: r.key, raw: r.raw })), null, 1))
  console.log(`Backed up ${changed.length} records → ${backup}`)
  for (const r of changed) {
    await redis.set(r.key, r.next)
    console.log(`  updated ${r.key}`)
  }
  console.log('Next: refresh the caches (revalidate tags gbp, seo, allcity, location) and purge Cloudflare.')
}

async function restoreRedis(env, file) {
  const redis = await redisClient(env)
  const records = JSON.parse(fs.readFileSync(file, 'utf8'))
  for (const r of records) {
    await redis.set(r.key, r.raw)
    console.log(`  restored ${r.key}`)
  }
}

function applyCode() {
  const map = readMap()
  const files = CODE_DIRS.flatMap((dir) =>
    fs.readdirSync(path.join(ROOT, dir), { recursive: true }).map((f) => path.join(dir, String(f))),
  ).filter((f) => /\.(ts|tsx|json)$/.test(f) && !CODE_SKIP.test(f))
  let total = 0
  for (const file of files) {
    const full = path.join(ROOT, file)
    let text = fs.readFileSync(full, 'utf8')
    let n = 0
    for (const [oldLink, file] of Object.entries(map)) {
      const quoted = [`'${oldLink}'`, `"${oldLink}"`, `\`${oldLink}\``]
      for (const q of quoted) {
        if (text.includes(q)) {
          n += text.split(q).length - 1
          text = text.split(q).join(`${q[0]}${file.url}${q[0]}`)
        }
      }
      // `${CDN}/rest` inside a template string.
      for (const [name, base] of Object.entries(BASES)) {
        if (!oldLink.startsWith(`${base}/`)) continue
        const rest = oldLink.slice(base.length + 1)
        const token = `\${${name}}/${rest}`
        if (text.includes(token)) {
          n += text.split(token).length - 1
          text = text.split(token).join(file.url)
        }
        // A bare path or file name a helper adds the base to (allCityDepots: banner('2022/12/…'),
        // locationTemplate: locationDeliveryPhoto('atlanta-8-….webp')). Both helpers take full links too.
        for (const q of [`'${rest}'`, `"${rest}"`]) {
          if ((rest.includes('/') || /\.(webp|jpe?g|png|gif)$/i.test(rest)) && text.includes(q)) {
            n += text.split(q).length - 1
            text = text.split(q).join(`${q[0]}${file.url}${q[0]}`)
          }
        }
      }
    }
    if (n) {
      fs.writeFileSync(full, text)
      total += n
      console.log(`  ${file}: ${n}`)
    }
  }
  console.log(`${total} links swapped. Run "report" again: anything still pointing to the old place needs a hand edit.`)
}

// ---- Main ---------------------------------------------------------------------

const [step = 'report', arg] = process.argv.slice(2)
const env = loadEnv()
if (step === 'report') await report(env)
else if (step === 'upload') await report(env, { upload: true })
else if (step === 'redis') await applyRedis(env)
else if (step === 'code') applyCode()
else if (step === 'restore' && arg) await restoreRedis(env, arg)
else {
  console.error('Steps: report | upload | redis | code | restore <backup.json>')
  process.exit(1)
}
