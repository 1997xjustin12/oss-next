// Zip insights (lib/zipStats.ts, lib/zipStatsStore.ts, app/api/zip-stats):
// what a report may carry, the counters it becomes, and the totals the admin
// page reads. Redis is an in-memory fake that does what the Lua script does.
import { beforeEach, describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

process.env.HOME_AB_RECORD = '1'

let hashes = new Map<string, Map<string, string>>()
let logs = new Map<string, Set<string>>()
let counters = new Map<string, number>()
let lastKeys: string[] = []

const hash = (key: string) => hashes.get(key) ?? hashes.set(key, new Map()).get(key)!
mock.module('@/lib/redis', {
  namedExports: {
    getRedisClient: () => ({
      // The RECORD script: KEYS limit, day, visitors, places; ARGV limit, ttl, visitor, zip, place, fields…
      eval: async (_script: string, keys: string[], args: string[]) => {
        lastKeys = keys
        const count = (counters.get(keys[0]) ?? 0) + 1
        counters.set(keys[0], count)
        if (count > Number(args[0])) return 0
        for (const field of args.slice(5)) hash(keys[1]).set(field, String(Number(hash(keys[1]).get(field) ?? 0) + 1))
        if (args[2]) (logs.get(keys[2]) ?? logs.set(keys[2], new Set()).get(keys[2])!).add(args[2])
        if (args[4]) hash(keys[3]).set(args[3], args[4])
        return 1
      },
      hgetall: async (key: string) => (hashes.has(key) ? Object.fromEntries(hashes.get(key)!) : null),
      pfcount: async (...keys: string[]) => new Set(keys.flatMap((k) => [...(logs.get(k) ?? [])])).size,
      hmget: async (key: string, ...fields: string[]) => Object.fromEntries(fields.map((f) => [f, hashes.get(key)?.get(f) ?? null])),
    }),
  },
})
mock.module('next/cache', { namedExports: { cacheLife: () => {}, cacheTag: () => {} } })

const zip = await import('@/lib/zipStats')
const store = await import('@/lib/zipStatsStore')
const route = await import('@/app/api/zip-stats/route')

const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36'
const post = (body: unknown, headers: Record<string, string> = {}) =>
  route.POST(new Request('https://site.test/api/zip-stats', { method: 'POST', body: JSON.stringify(body), headers: { 'user-agent': BROWSER, 'x-forwarded-for': '203.0.113.9', ...headers } }))

beforeEach(() => {
  hashes = new Map()
  logs = new Map()
  counters = new Map()
})

describe('what a report may carry', () => {
  it('keeps US zips to five digits and Canadian codes without the space', () => {
    assert.equal(zip.cleanZip(' 30303 '), '30303')
    assert.equal(zip.cleanZip('30303-1234'), '30303')
    assert.equal(zip.cleanZip('k1a 0b1'), 'K1A0B1')
    for (const bad of ['3030', 'ABCDE', '30303<script>', 42, null]) assert.equal(zip.cleanZip(bad), null)
  })

  it('reads state codes and names, and refuses anything else', () => {
    assert.equal(zip.stateCode('ga'), 'GA')
    assert.equal(zip.stateCode('Georgia'), 'GA')
    assert.equal(zip.stateCode('Ontario'), 'ON')
    assert.equal(zip.stateCode('Atlantis'), null)
    assert.equal(zip.stateCode('XX'), null)
  })

  it('groups pages, never sending the URL', () => {
    assert.equal(zip.pageGroup('/'), 'home')
    assert.equal(zip.pageGroup('/product/20ft-used/'), 'product')
    assert.equal(zip.pageGroup('/all-city/shipping-container-for-sale-arlington-tx/'), 'city')
    assert.equal(zip.pageGroup('/get-exact-delivery-quote/'), 'quote')
    assert.equal(zip.pageGroup('/shipping-container-rent-to-own-financing/'), 'rto')
    assert.equal(zip.pageGroup('/sale-shipping-containers/'), 'listing')
    assert.equal(zip.pageGroup('/checkout/'), 'cart')
    assert.equal(zip.pageGroup('/blogs/x/'), 'blog')
    assert.equal(zip.pageGroup('/why-onsite-storage/'), 'other')
  })

  it('drops a report that is not one, and bad optional fields', () => {
    const ok = { z: '30303', k: 'e', d: 'm', pg: 'home' }
    assert.deepEqual(zip.parseZipReport(ok), ok)
    assert.equal(zip.parseZipReport({ ...ok, pg: '__proto__' }), null)
    assert.equal(zip.parseZipReport({ ...ok, k: 'x' }), null)
    assert.equal(zip.parseZipReport([ok]), null)
    const parsed = zip.parseZipReport({ ...ok, c: 'Atlanta', s: 'Georgia', cc: 'US', dep: 'Atlanta, GA', id: 'abcdef1234567890' })
    assert.deepEqual(parsed, { ...ok, c: 'Atlanta', s: 'GA', cc: 'US', dep: 'Atlanta, GA', id: 'abcdef1234567890' })
    const junk = zip.parseZipReport({ ...ok, c: '<b>x</b>', s: 'nowhere', cc: 'FR', dep: 'a'.repeat(61), id: 'short' })
    assert.deepEqual(junk, ok)
  })

  it('reads Cloudflare’s region headers, US and Canada only', () => {
    assert.equal(zip.ipRegion(new Headers({ 'cf-ipcountry': 'US', 'cf-region-code': 'GA' })), 'US-GA')
    assert.equal(zip.ipRegion(new Headers({ 'cf-ipcountry': 'FR', 'cf-region-code': 'IDF' })), null)
    assert.equal(zip.ipRegion(new Headers()), null)
  })
})

describe('recording', () => {
  it('counts an entry by zip, page, device, depot and IP region, and remembers the place', async () => {
    const res = await post(
      { z: '30303', k: 'e', d: 'd', pg: 'product', c: 'Atlanta', s: 'GA', cc: 'US', dep: 'Atlanta, GA', id: 'visitor0001' },
      { 'cf-ipcountry': 'US', 'cf-region-code': 'AL' },
    )
    assert.equal(res.status, 204)
    const day = Object.fromEntries(hashes.get(lastKeys[1])!)
    assert.deepEqual(day, { 'e:30303': '1', 'pg:product': '1', 'dev:d': '1', 'dep:Atlanta, GA': '1', 'ip:US-AL': '1', 'ipx:US-AL>GA': '1' })
    assert.equal(hashes.get(store.zipStatsKeys.places)?.get('30303'), 'Atlanta|GA|US')
    assert.deepEqual([...logs.get(lastKeys[2])!], ['visitor0001'])
  })

  it('a located visitor counts apart and is not a unique "entered" visitor', async () => {
    await post({ z: '75001', k: 'a', d: 'm', pg: 'home', c: 'Addison', s: 'Texas', id: 'visitor0002' })
    assert.deepEqual(Object.fromEntries(hashes.get(lastKeys[1])!), { 'a:75001': '1' })
    assert.equal(logs.size, 0)
    assert.equal(hashes.get(store.zipStatsKeys.places)?.get('75001'), 'Addison|TX|US')
  })

  it('drops crawlers, junk, and a sender past its budget', async () => {
    await post({ z: '30303', k: 'e', d: 'd', pg: 'home' }, { 'user-agent': 'Googlebot/2.1' })
    await post({ nope: true })
    assert.equal(hashes.size, 0)
    for (let i = 0; i < 35; i++) await post({ z: '30303', k: 'e', d: 'd', pg: 'home' })
    assert.equal(hashes.get(lastKeys[1])?.get('e:30303'), '30')
  })

  it('records nothing off the live site', async () => {
    delete process.env.HOME_AB_RECORD
    try {
      await post({ z: '30303', k: 'e', d: 'd', pg: 'home' })
      assert.equal(hashes.size, 0)
    } finally {
      process.env.HOME_AB_RECORD = '1'
    }
  })
})

describe('reading', () => {
  it('sums the days, keeps them in order, and places zips by state and city', async () => {
    const now = new Date('2026-12-08T15:00:00Z')
    const report = (z: string, extra = {}) => zip.parseZipReport({ z, k: 'e', d: 'd', pg: 'home', ...extra })!
    await store.recordZipReport(report('30303', { s: 'GA', c: 'Atlanta', id: 'aaaaaaaa1' }), 'US-GA', 'a', new Date('2026-12-07T10:00:00Z'))
    await store.recordZipReport(report('30303', { id: 'aaaaaaaa1' }), 'US-FL', 'b', now)
    await store.recordZipReport(report('33101', { s: 'FL', c: 'Miami', id: 'bbbbbbbb2' }), 'US-GA', 'c', now)
    await store.recordZipReport(report('99999'), null, 'd', now)

    const data = await store.readZipStats(store.lastDays(3, now))
    assert.equal(data.complete, true)
    assert.equal(data.totals.entries, 4)
    assert.equal(data.visitors, 2)
    assert.deepEqual(data.totals.daily.map((d) => [d.day, d.entries]), [['2026-12-06', 0], ['2026-12-07', 1], ['2026-12-08', 3]])
    const { entered, cities } = zip.byPlace(data.totals, data.places)
    assert.deepEqual(Object.fromEntries(entered), { GA: 2, FL: 1, unknown: 1 })
    assert.deepEqual(Object.fromEntries(cities), { 'Atlanta, GA': 2, 'Miami, FL': 1 })
    assert.deepEqual(Object.fromEntries(data.totals.ipToState), { 'US-GA>GA': 1, 'US-GA>FL': 1 })
  })

  it('folds a long list into “Other”', () => {
    const rows = zip.topRows(new Map([['a', 5], ['b', 4], ['c', 3], ['d', 2]]), 3)
    assert.deepEqual(rows, [['a', 5], ['b', 4], ['Other', 5]])
  })
})
