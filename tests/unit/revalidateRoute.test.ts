// POST /api/revalidate: who may call it, what it accepts, and how each tag is
// refreshed. `pricing` (the backend, after a rate or price change) expires at
// once; content refreshes in the background.
import { describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

const calls: [string, unknown][] = []
mock.module('next/cache', {
  namedExports: { revalidateTag: (tag: string, profile: unknown) => calls.push([tag, profile]) },
})
process.env.REVALIDATE_SECRET = 'test-secret'

const { POST } = await import('@/app/api/revalidate/route')

const post = (body: unknown, token = 'test-secret') =>
  POST(new Request('http://localhost/api/revalidate', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-revalidate-token': token },
    body: JSON.stringify(body),
  }) as never)

describe('POST /api/revalidate', () => {
  it('expires pricing at once, and content in the background', async () => {
    calls.length = 0
    const res = await post({ tags: ['pricing', 'products', 'page:/faqs'] })
    assert.equal(res.status, 200)
    assert.deepEqual(calls, [['pricing', { expire: 0 }], ['products', 'max'], ['page:/faqs', 'max']])
  })

  it('refuses a wrong secret, an empty body and an unknown tag', async () => {
    calls.length = 0
    assert.equal((await post({ tag: 'pricing' }, 'nope')).status, 401)
    assert.equal((await post({})).status, 400)
    assert.equal((await post({ tag: 'prices' })).status, 400)
    assert.deepEqual(calls, [])
  })
})
