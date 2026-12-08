// The store admin access list (lib/adminAccess.ts), the admin cookie's identity
// (lib/adminSession.ts), the session check an open admin tab polls
// (app/api/auth/admin-session) and the password routes that refuse store
// admins. Redis is an in-memory fake and the backend is stubbed: nothing here
// reaches either.
import { beforeEach, describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

process.env.ADMIN_SESSION_SECRET = 'test-secret-that-is-long-enough'

let store = new Map<string, unknown>()
let hashes = new Map<string, Record<string, unknown>>()
let redisDown = false
const fail = () => {
  if (redisDown) throw new Error('redis down')
}
mock.module('@/lib/redis', {
  namedExports: {
    getRedisClient: () => ({
      get: async (key: string) => (fail(), structuredClone(store.get(key) ?? null)),
      set: async (key: string, value: unknown) => (fail(), store.set(key, structuredClone(value)), 'OK'),
      hset: async (key: string, fields: Record<string, unknown>) => (fail(), hashes.set(key, { ...(hashes.get(key) ?? {}), ...structuredClone(fields) }), 1),
      hgetall: async (key: string) => (fail(), structuredClone(hashes.get(key) ?? null)),
    }),
  },
})

let resetRequested: string[] = []
let changed = 0
let profile = { id: '7', username: 'oss_aira', email: 'aira@example.com' }
mock.module('@/services/user.service', {
  namedExports: {
    requestPasswordReset: async (email: string) => void resetRequested.push(email),
    resetPassword: async () => void changed++,
    changePassword: async () => void changed++,
    getUserProfile: async () => profile,
  },
})
mock.module('@/lib/authRateLimit', { namedExports: { authRateLimited: async () => null } })

const access = await import('@/lib/adminAccess')
const session = await import('@/lib/adminSession')
const lostPassword = await import('@/app/api/auth/lost-password/route')
const resetPassword = await import('@/app/api/reset-password/route')
const changePassword = await import('@/app/api/auth/change-password/route')
const adminSessionRoute = await import('@/app/api/auth/admin-session/route')

const json = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://site.test/x', { method: 'POST', body: JSON.stringify(body), headers }) as never

beforeEach(() => {
  store = new Map()
  hashes = new Map()
  redisDown = false
  resetRequested = []
  changed = 0
  profile = { id: '7', username: 'oss_aira', email: 'aira@example.com' }
})

describe('the access list', () => {
  it('starts on the seed, with the owners apart', async () => {
    const record = await access.readAdminAccess()
    assert.deepEqual(record.users.map((u) => u.identity), ['oss_aira', 'gab_onsite', 'rene_os', 'genesis_onsite'])
    assert.equal(record.updatedAt, null)
    for (const owner of ['denver_admin', 'onsite_justin', 'gregg_os', 'onsite_jhie']) assert.equal(await access.adminStatus(owner), 'owner')
    assert.equal(await access.adminStatus('OSS_Aira'), 'admin')
    assert.equal(await access.adminStatus('someone', 'someone@example.com'), 'none')
    // The old list's email entry is gone.
    assert.equal(await access.adminStatus('denver@onsitestorage.com'), 'none')
  })

  it('owners stay admins when Redis is down; everyone else is unknown', async () => {
    redisDown = true
    assert.equal(await access.adminStatus('Gregg_OS'), 'owner')
    assert.equal(await access.adminStatus('oss_aira'), 'unknown')
  })

  it('adds and removes, with who and when, and refuses what makes no sense', async () => {
    assert.deepEqual(await access.addAdminUser('  New_Admin ', 'denver_admin'), { ok: true })
    assert.equal(await access.adminStatus('new_admin'), 'admin')
    assert.equal((await access.addAdminUser('new_admin', 'denver_admin')).ok, false)
    assert.equal((await access.addAdminUser('onsite_justin', 'denver_admin')).ok, false)
    assert.equal((await access.addAdminUser('bad name!', 'denver_admin')).ok, false)
    assert.equal((await access.removeAdminUser('gregg_os', 'denver_admin')).ok, false)
    assert.equal((await access.removeAdminUser('nobody', 'denver_admin')).ok, false)
    assert.deepEqual(await access.removeAdminUser('oss_aira', 'onsite_jhie'), { ok: true })
    assert.equal(await access.adminStatus('oss_aira'), 'none')
    const record = await access.readAdminAccess()
    assert.deepEqual(record.history.map((h) => `${h.by} ${h.action} ${h.identity}`), ['onsite_jhie remove oss_aira', 'denver_admin add new_admin'])
    assert.equal(record.updatedBy, 'onsite_jhie')
    assert.deepEqual(record.users.map((u) => u.identity), ['gab_onsite', 'rene_os', 'genesis_onsite', 'new_admin'])
  })

  it('recognises an admin by email or account id once they have signed in, and stops when removed', async () => {
    assert.equal(await access.isAdminEmail('aira@example.com'), false)
    await access.rememberAdminAccount({ id: 7, username: 'OSS_Aira', email: 'Aira@Example.com' })
    assert.equal(await access.isAdminEmail(' AIRA@example.com '), true)
    assert.equal(await access.isAdminAccountId('7'), true)
    assert.equal(await access.isAdminAccountId('8'), false)
    await access.removeAdminUser('oss_aira', 'denver_admin')
    assert.equal(await access.isAdminEmail('aira@example.com'), false)
    assert.equal(await access.isAdminAccountId('7'), false)
  })

  it('an email written on the list counts without a sign-in', async () => {
    await access.addAdminUser('boss@example.com', 'denver_admin')
    assert.equal(await access.isAdminEmail('Boss@example.com'), true)
  })
})

describe('the admin cookie', () => {
  it('carries the email too, and still reads an older token without it', async () => {
    const token = await session.signAdminToken('oss_aira', 'aira@example.com')
    assert.deepEqual(await session.verifyAdminTokenIdentity(token ?? ''), { username: 'oss_aira', email: 'aira@example.com' })
    assert.equal(await session.verifyAdminToken(token ?? ''), 'oss_aira')
    const old = await session.signAdminToken('onsite_justin')
    assert.deepEqual(await session.verifyAdminTokenIdentity(old ?? ''), { username: 'onsite_justin', email: '' })
    assert.equal(await session.verifyAdminTokenIdentity(`${token}x`), null)
  })
})

describe('the session check an open admin tab polls', () => {
  const env = process.env as Record<string, string | undefined>
  const ask = async (token: string | null) => {
    const saved = env.NODE_ENV
    env.NODE_ENV = 'production'
    try {
      const { NextRequest } = await import('next/server')
      const req = new NextRequest('https://site.test/api/auth/admin-session', { headers: token ? { cookie: `oss_admin=${token}` } : {} })
      const res = await adminSessionRoute.GET(req)
      return { state: ((await res.json()) as { state: string }).state, cookie: res.headers.get('set-cookie') ?? '' }
    } finally {
      env.NODE_ENV = saved
    }
  }

  it('says admin, none, removed (and clears the cookie) or unknown', async () => {
    const token = (await session.signAdminToken('oss_aira', 'aira@example.com')) ?? ''
    assert.equal((await ask(token)).state, 'admin')
    assert.equal((await ask(null)).state, 'none')
    redisDown = true
    assert.equal((await ask(token)).state, 'unknown')
    redisDown = false
    await access.removeAdminUser('oss_aira', 'denver_admin')
    const removed = await ask(token)
    assert.equal(removed.state, 'removed')
    assert.match(removed.cookie, /oss_admin=;/)
  })
})

describe('password pages refuse store admins', () => {
  it('lost password: an admin’s email gets the message and no reset email', async () => {
    await access.rememberAdminAccount({ id: 7, username: 'oss_aira', email: 'aira@example.com' })
    const admin = await lostPassword.POST(json({ email: 'Aira@example.com' }))
    assert.equal(admin.status, 403)
    assert.match(((await admin.json()) as { error: string }).error, /contact your administrator/)
    assert.equal((await lostPassword.POST(json({ email: 'customer@example.com' }))).status, 200)
    assert.deepEqual(resetRequested, ['customer@example.com'])
  })

  it('reset link: an admin’s account id is refused', async () => {
    await access.rememberAdminAccount({ id: 7, username: 'oss_aira', email: 'aira@example.com' })
    const uid = (id: string) => Buffer.from(id).toString('base64url')
    assert.equal((await resetPassword.POST(json({ token: 't', uidb64: uid('7'), newPassword: 'longenough1' }))).status, 403)
    assert.equal((await resetPassword.POST(json({ token: 't', uidb64: uid('9'), newPassword: 'longenough1' }))).status, 200)
    assert.equal(changed, 1)
  })

  it('change password: an owner or listed admin is refused; a customer goes ahead, even with Redis down', async () => {
    const put = (body: unknown) =>
      changePassword.PUT(new Request('https://site.test/x', { method: 'PUT', body: JSON.stringify(body), headers: { authorization: 'Bearer abc' } }) as never)
    const body = { oldPassword: 'a', newPassword: 'b' }
    assert.equal((await put(body)).status, 403)
    profile = { id: '1', username: 'gregg_os', email: 'g@example.com' }
    redisDown = true
    assert.equal((await put(body)).status, 403)
    profile = { id: '2', username: 'customer', email: 'c@example.com' }
    assert.equal((await put(body)).status, 200)
    assert.equal(changed, 1)
  })
})
