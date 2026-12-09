// Who the backend is told a call is for (lib/backendAuth.ts): the visitor's
// address goes with every visitor call, signed in or not (2026-12-09: the
// backend recorded Cloudflare's or the server's address instead).
import { describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

process.env.NEXT_OSS_BACKEND_KEY = 'test-key'

let requestHeaders = new Headers()
mock.module('next/headers', { namedExports: { headers: async () => requestHeaders } })

const { visitorAuthHeaders } = await import('@/lib/backendAuth')
const { clientIdentity } = await import('@/lib/clientIp')

describe('visitorAuthHeaders', () => {
  it('a guest: the key and the visitor address nginx passed on', async () => {
    requestHeaders = new Headers({ 'x-forwarded-for': '203.0.113.7', 'x-real-ip': '203.0.113.7' })
    assert.deepEqual(await visitorAuthHeaders(), { Authorization: 'Api-Key test-key', 'X-Client-IP': '203.0.113.7' })
  })

  it('signed in: the token, and the visitor address with it', async () => {
    requestHeaders = new Headers({ 'x-forwarded-for': '203.0.113.7' })
    assert.deepEqual(await visitorAuthHeaders({ token: 'abc' }), { Authorization: 'Bearer abc', 'X-Client-IP': '203.0.113.7' })
    assert.deepEqual(await visitorAuthHeaders({ token: 'abc', ip: '198.51.100.2' }), { Authorization: 'Bearer abc', 'X-Client-IP': '198.51.100.2' })
  })

  it('no single visitor (a shared cache): no address, signed in or not', async () => {
    requestHeaders = new Headers({ 'x-forwarded-for': '203.0.113.7' })
    assert.deepEqual(await visitorAuthHeaders({ ip: null }), { Authorization: 'Api-Key test-key' })
    assert.deepEqual(await visitorAuthHeaders({ token: 'abc', ip: null }), { Authorization: 'Bearer abc' })
  })
})

describe('clientIdentity', () => {
  it('reads the left-most x-forwarded-for, normalised, then x-real-ip', () => {
    const req = (h: Record<string, string>) => new Request('https://site.test/', { headers: h })
    assert.equal(clientIdentity(req({ 'x-forwarded-for': '203.0.113.7, 162.158.1.1' })), '203.0.113.7')
    assert.equal(clientIdentity(req({ 'x-forwarded-for': '::ffff:203.0.113.7' })), '203.0.113.7')
    assert.equal(clientIdentity(req({ 'x-real-ip': '203.0.113.8' })), '203.0.113.8')
    assert.equal(clientIdentity(req({})), null)
  })
})
