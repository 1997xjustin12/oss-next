// "Recently Delivered Containers" from the backend (GET /api/delivered-containers/):
// records turned into cards (lib/deliveredContainers.ts), every page read,
// photo only, newest first, and filtered to a location page's depots
// (services/deliveredContainer.service.ts). The backend is a stubbed fetch.
import { afterEach, describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

process.env.NEXT_OSS_BACKEND_URL = 'https://backend.test/'
process.env.NEXT_OSS_BACKEND_KEY = 'test-key'
process.env.NEXT_PUBLIC_STORE_DOMAIN = 'store.test'

mock.module('next/cache', { namedExports: { cacheLife: () => {}, cacheTag: () => {} } })

const { DEPOT_SNAPSHOT } = await import('@/config/depotCoordinates')
const lib = await import('@/lib/deliveredContainers')
const { fromBackendRecord, sortDelivered, hasDeliveredPhoto, depotFamily, filterByDepots, formatDeliveredOn } = lib
const { getDeliveredContainers, getDeliveredForDepot } = await import('@/services/deliveredContainer.service')

const id = (title: string) => DEPOT_SNAPSHOT.find((d) => d.title === title)!.id
const CDN = 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/a.png'

/** A backend record as the API sends it. */
const record = (n: number, over: Record<string, unknown> = {}) => ({
  id: n,
  reference: `wp-${n}`,
  source: 'archive',
  title: `Used 40' High Cube ${n}`,
  delivered_on: '2026-11-01',
  location: 'Long Beach',
  depot: { id: id('Los Angeles / Long Beach, CA'), external_id: 'x', title: 'Los Angeles / Long Beach, CA' },
  image: CDN,
  ...over,
})

describe('fromBackendRecord', () => {
  it('reads the backend fields into the card shape', () => {
    assert.deepEqual(fromBackendRecord(record(7)), {
      id: 'wp-7',
      source: 'archive',
      title: "Used 40' High Cube 7",
      deliveredOn: '2026-11-01',
      location: 'Long Beach',
      depotId: id('Los Angeles / Long Beach, CA'),
      image: CDN,
    })
  })

  it('falls back to the numeric id, and keeps a record without a depot (it shows on no location page)', () => {
    const card = fromBackendRecord(record(8, { reference: null, depot: null, location: null, source: undefined }))!
    assert.equal(card.id, 'dc-8')
    assert.equal(card.depotId, null)
    assert.equal(card.location, '')
    assert.equal(card.source, 'backend')
  })

  it('carries only the card fields, whatever else a record holds', () => {
    const card = fromBackendRecord(record(9, { customer_name: 'Jane Doe', email: 'j@x.test', street: '1 Main St' }))!
    assert.deepEqual(Object.keys(card).sort(), ['deliveredOn', 'depotId', 'id', 'image', 'location', 'source', 'title'])
    assert.ok(!JSON.stringify(card).includes('Jane'))
  })

  it('drops a record without a title or a real date; a photo off the CDN or not https is not used', () => {
    assert.equal(fromBackendRecord(record(1, { title: '  ' })), null)
    assert.equal(fromBackendRecord(record(1, { delivered_on: null })), null)
    assert.equal(fromBackendRecord(record(1, { delivered_on: '2026-11-01T10:00:00Z' })), null)
    assert.equal(fromBackendRecord(record(1, { reference: null, id: null })), null)
    assert.equal(fromBackendRecord(record(1, { image: 'https://example.com/a.png' }))!.image, null)
    assert.equal(fromBackendRecord(record(1, { image: CDN.replace('https', 'http') }))!.image, null)
    assert.equal(fromBackendRecord(record(1, { image: null }))!.image, null)
  })
})

it('sortDelivered: newest first, a repeated id once', () => {
  const cards = [record(1, { delivered_on: '2025-01-01' }), record(2, { delivered_on: '2026-02-02' }), record(2), record(3, { delivered_on: '2026-02-02' })]
    .map((r) => fromBackendRecord(r)!)
  assert.deepEqual(sortDelivered(cards).map((c) => c.id), ['wp-2', 'wp-3', 'wp-1'])
})

it('hasDeliveredPhoto: only a delivery with a photo is shown on the site', () => {
  assert.equal(hasDeliveredPhoto({ image: CDN }), true)
  assert.equal(hasDeliveredPhoto({ image: null }), false)
  assert.equal(hasDeliveredPhoto({ image: '   ' }), false)
})

describe('a location page: its depot and the virtual depots it serves', () => {
  it('Atlanta includes Alpharetta (virtual, served from Atlanta)', () => {
    const family = depotFamily(id('Atlanta, GA'), DEPOT_SNAPSHOT)
    assert.ok(family.has(id('Atlanta, GA')))
    assert.ok(family.has(id('Alpharetta, GA')))
    assert.ok(!family.has(id('Charlotte, NC')))
  })

  it('filterByDepots keeps those depots only, never a record without one', () => {
    const cards = [
      record(1, { depot: { id: id('Atlanta, GA') } }),
      record(2, { depot: { id: id('Alpharetta, GA') } }),
      record(3, { depot: { id: id('Charlotte, NC') } }),
      record(4, { depot: null }),
    ].map((r) => fromBackendRecord(r)!)
    const atlanta = filterByDepots(cards, depotFamily(id('Atlanta, GA'), DEPOT_SNAPSHOT))
    assert.deepEqual(atlanta.map((c) => c.id), ['wp-1', 'wp-2'])
  })
})

it('formatDeliveredOn reads as the WordPress cards did', () => {
  assert.equal(formatDeliveredOn('2026-11-09'), 'November 9, 2026')
})

describe('getDeliveredContainers (the backend read)', () => {
  const realFetch = globalThis.fetch
  const realError = console.error
  afterEach(() => {
    globalThis.fetch = realFetch
    console.error = realError
  })

  /** Serves `pages` as Django pages; a page past the end is a 404. Records each request. */
  function serve(pages: unknown[][], status = 200) {
    const seen: { url: URL; headers: Headers }[] = []
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      seen.push({ url, headers: new Headers(init?.headers) })
      assert.equal(`${url.origin}${url.pathname}`, 'https://backend.test/api/delivered-containers/')
      if (status !== 200) return new Response('down', { status })
      const n = Number(url.searchParams.get('page'))
      if (n > pages.length) return new Response('{"detail":"Invalid page."}', { status: 404 })
      const next = n < pages.length ? `https://backend.test/api/delivered-containers/?page=${n + 1}` : null
      return Response.json({ count: pages.flat().length, next, previous: null, results: pages[n - 1] })
    }) as typeof fetch
    return seen
  }

  it('reads every page, keeps photo-only cards newest first, and sends the store and key', async () => {
    const seen = serve([
      [record(1, { delivered_on: '2026-10-01' }), record(2, { delivered_on: '2026-11-05', image: null })],
      [record(3, { delivered_on: '2026-11-04' }), { junk: true }],
    ])
    const list = await getDeliveredContainers()
    assert.deepEqual(list.map((c) => c.id), ['wp-3', 'wp-1'])
    assert.deepEqual(seen.map((s) => s.url.searchParams.get('page')), ['1', '2'])
    assert.equal(seen[0].url.searchParams.get('page_size'), '100')
    assert.equal(seen[0].headers.get('X-Store-Domain'), 'store.test')
    assert.equal(seen[0].headers.get('Authorization'), 'Api-Key test-key')
    // Store-wide: no visitor address is sent.
    assert.equal(seen[0].headers.get('X-Client-IP'), null)
  })

  it('getDeliveredForDepot: that depot and its virtual depots', async () => {
    serve([[
      record(1, { depot: { id: id('Atlanta, GA') } }),
      record(2, { depot: { id: id('Alpharetta, GA') } }),
      record(3, { depot: { id: id('Charlotte, NC') } }),
    ]])
    assert.deepEqual((await getDeliveredForDepot(id('Atlanta, GA'))).map((c) => c.id).sort(), ['wp-1', 'wp-2'])
  })

  it('a backend failure hides the sections instead of breaking the page', async () => {
    console.error = () => {}
    serve([], 503)
    assert.deepEqual(await getDeliveredContainers(), [])
    globalThis.fetch = (async () => {
      throw new Error('timeout')
    }) as typeof fetch
    assert.deepEqual(await getDeliveredContainers(), [])
  })
})
