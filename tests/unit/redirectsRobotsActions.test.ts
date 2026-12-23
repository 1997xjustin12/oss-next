// The Server Actions behind Admin → Redirects and Admin → Robots.txt
// (2026-12-23): each refuses anyone who is not an admin on its own (a Server
// Action can be called by its ID from any page, so the admin layout's gate
// does not cover it), checks its input on the server, and the destination
// check fetches nothing but this site's own pages.
import { describe, it, mock, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

let user: string | null = null
// A local Redis: the dev-box guard (lib/siteRecords.ts) lets writes through.
process.env.NEXT_UPSTASH_REDIS_REST_URL = 'http://127.0.0.1:18080'
let draft: { hasDraft: boolean; value: unknown[]; published: unknown[] } = { hasDraft: true, value: [], published: [] }
const writes: string[] = []
const fetched: string[] = []

mock.module('next/cache', { namedExports: { updateTag: () => {}, cacheLife: () => {}, cacheTag: () => {} } })
mock.module('next/navigation', {
  namedExports: {
    notFound: () => {
      throw new Error('NEXT_NOT_FOUND')
    },
  },
})
mock.module('@/lib/adminGuard', { namedExports: { currentAdminUser: async () => user } })
mock.module('@/services/allCity.service', {
  namedExports: { readAllCityOldUrlsState: async () => ({ published: [{ from: '/storage-kennesaw', to: 'storage-kennesaw' }], value: [] }) },
})
mock.module('@/services/redirects.service', {
  namedExports: {
    saveRedirectsDraft: async () => void writes.push('redirects:draft'),
    publishRedirectsDraft: async () => (writes.push('redirects:publish'), true),
    discardRedirectsDraft: async () => void writes.push('redirects:discard'),
    readRedirectsVersion: async () => (writes.push('redirects:read-version'), []),
    readRedirectsState: async () => draft,
  },
})
mock.module('@/services/robots.service', {
  namedExports: {
    saveRobotsDraft: async () => void writes.push('robots:draft'),
    publishRobotsDraft: async () => (writes.push('robots:publish'), true),
    discardRobotsDraft: async () => void writes.push('robots:discard'),
    readRobotsVersion: async () => (writes.push('robots:read-version'), null),
  },
})

const redirects = await import('@/actions/redirects')
const { GUARDED_PATHS } = await import('@/lib/robots')
const GOOGLE_OFF = GUARDED_PATHS.map((path) => `Googlebot ${path}`)
const robots = await import('@/actions/robots')

globalThis.fetch = (async (input: string | URL) => {
  fetched.push(String(input))
  return new Response(null, { status: 200 })
}) as typeof fetch

beforeEach(() => {
  writes.length = 0
  fetched.length = 0
})

describe('without an admin', () => {
  it('every action refuses before it reads or writes anything', async () => {
    user = null
    const calls: (() => Promise<unknown>)[] = [
      () => redirects.saveRedirectsDraftAction([{ from: '/pwned', to: 'https://evil.example/' }]),
      () => redirects.publishRedirectsAction(),
      () => redirects.discardRedirectsDraftAction(),
      () => redirects.restoreRedirectsVersionAction(0),
      () => redirects.checkRedirectTargetsAction(['/x']),
      () => robots.saveRobotsDraftAction({ overrides: { Googlebot: false }, confirmedBlocks: GOOGLE_OFF }),
      () => robots.publishRobotsAction(),
      () => robots.discardRobotsDraftAction(),
      () => robots.restoreRobotsVersionAction(0),
    ]
    for (const call of calls) await assert.rejects(call, /NEXT_NOT_FOUND/)
    assert.deepEqual(writes, [])
    assert.deepEqual(fetched, [])
  })
})

describe('as an admin', () => {
  it('will not change the live records from a dev box whose Redis is the live one', async () => {
    user = 'local-dev'
    process.env.NEXT_UPSTASH_REDIS_REST_URL = 'kv.onsitestorage.com'
    try {
      for (const call of [
        () => redirects.saveRedirectsDraftAction([{ from: '/old', to: '/new' }]),
        () => redirects.publishRedirectsAction(),
        () => redirects.discardRedirectsDraftAction(),
        () => redirects.restoreRedirectsVersionAction(0),
        () => robots.saveRobotsDraftAction({}),
        () => robots.publishRobotsAction(),
        () => robots.discardRobotsDraftAction(),
        () => robots.restoreRobotsVersionAction(0),
      ]) {
        const result = await call()
        assert.equal(result.ok, false)
        if (!result.ok) assert.match(result.error, /local dev box/)
      }
      assert.deepEqual(writes, [])
    } finally {
      process.env.NEXT_UPSTASH_REDIS_REST_URL = 'http://127.0.0.1:18080'
    }
  })

  it('checks the whole draft again before publishing it', async () => {
    user = 'admin@example.com'
    draft = { hasDraft: true, value: [{ from: '/a', to: '/b/', status: 301, note: '' }, { from: '/b', to: '/a/', status: 301, note: '' }], published: [] }
    const looped = await redirects.publishRedirectsAction()
    assert.equal(looped.ok, false)
    if (!looped.ok) assert.match(looped.error, /^Not published\. .*circle/)
    draft = { hasDraft: true, value: [{ from: '/storage-kennesaw', to: '/x/', status: 301, note: '' }], published: [] }
    assert.equal((await redirects.publishRedirectsAction()).ok, false, 'the All City list took that address since')
    assert.deepEqual(writes, [])
    draft = { hasDraft: true, value: [{ from: '/a', to: '/b/', status: 301, note: '' }], published: [] }
    assert.equal((await redirects.publishRedirectsAction()).ok, true)
    assert.deepEqual(writes, ['redirects:publish'])
    draft = { hasDraft: false, value: [], published: [] }
    assert.equal((await redirects.publishRedirectsAction()).ok, false)
  })

  it('saves a clean list and refuses a bad one on the server, whatever the editor sent', async () => {
    user = 'admin@example.com'
    assert.equal((await redirects.saveRedirectsDraftAction([{ from: '/old', to: '/new' }])).ok, true)
    assert.deepEqual(writes, ['redirects:draft'])
    writes.length = 0
    for (const bad of [
      [{ from: '/old', to: 'javascript:alert(1)' }],
      [{ from: '/old', to: '//evil.example' }],
      [{ from: '/cart', to: '/new' }],
      [{ from: '/storage-kennesaw', to: '/new' }],
      [{ from: '/all-city/storage-kennesaw', to: '/new' }],
      'not a list',
    ]) {
      const result = await redirects.saveRedirectsDraftAction(bad as never)
      assert.equal(result.ok, false, JSON.stringify(bad))
    }
    assert.deepEqual(writes, [])
  })

  it('refuses a robots.txt that blocks Google unless confirmed', async () => {
    user = 'admin@example.com'
    assert.equal((await robots.saveRobotsDraftAction({ overrides: { Googlebot: false } })).ok, false)
    assert.deepEqual(writes, [])
    assert.equal((await robots.saveRobotsDraftAction({ overrides: { Googlebot: false }, confirmedBlocks: GOOGLE_OFF })).ok, true)
    assert.deepEqual(writes, ['robots:draft'])
  })

  it('checks destinations only on this site’s own origin (no SSRF)', async () => {
    user = 'admin@example.com'
    const result = await redirects.checkRedirectTargetsAction([
      '/shipping-container-faqs/',
      'https://onsitestorage.com/other-page',
      'https://evil.example/',
      'http://169.254.169.254/latest/meta-data/',
      'http://localhost:6379/',
      '//evil.example/x',
      '/..//evil.example',
      'javascript:alert(1)',
      42,
    ])
    assert.equal(result.ok, true)
    assert.deepEqual(fetched.sort(), ['https://onsitestorage.com/other-page/', 'https://onsitestorage.com/shipping-container-faqs/'])
    if (result.ok) {
      assert.equal(result.results['https://evil.example/'], 'external')
      assert.equal(result.results['http://169.254.169.254/latest/meta-data/'], 'external')
      assert.equal(result.results['//evil.example/x'], 'error')
      assert.equal(result.results['/..//evil.example'], 'error')
      assert.equal(result.results['javascript:alert(1)'], 'error')
    }
  })

  it('caps how many destinations one call checks', async () => {
    user = 'admin@example.com'
    const many = Array.from({ length: 301 }, (_, i) => `/p-${i}`)
    assert.equal((await redirects.checkRedirectTargetsAction(many)).ok, false)
    assert.deepEqual(fetched, [])
  })
})
