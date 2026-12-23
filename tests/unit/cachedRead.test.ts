// lib/cachedRead.ts (2026-12-23): the proxy's Redis-backed values. One read
// that never settled held every proxied request on the live site until a
// restart; these pin down that a read cannot do that again.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { cachedRead, withDeadline } = await import('@/lib/cachedRead')

const never = <T>() => new Promise<T>(() => {})
const quiet = () => {
  const original = console.error
  console.error = () => {}
  return () => {
    console.error = original
  }
}

describe('withDeadline', () => {
  it('passes a prompt answer through', async () => {
    assert.equal(await withDeadline(Promise.resolve(7), 50, 'x'), 7)
  })

  it('rejects a read that never settles once the deadline passes', async () => {
    const started = Date.now()
    await assert.rejects(withDeadline(never(), 30, 'stuck read'), /stuck read took over 30 ms/)
    assert.ok(Date.now() - started < 1_000)
  })
})

describe('cachedRead', () => {
  it('a cold read that never settles answers the fallback after the deadline, not never', async () => {
    const restore = quiet()
    try {
      const value = cachedRead({ label: 't', ttlMs: 60_000, deadlineMs: 30, fallback: 'default', read: () => never<string>() })
      const started = Date.now()
      assert.equal(await value.get(1_000), 'default')
      assert.ok(Date.now() - started < 1_000)
      // The failed read counts for the TTL: the next request does not wait again.
      const again = Date.now()
      assert.equal(await value.get(2_000), 'default')
      assert.ok(Date.now() - again < 20)
    } finally {
      restore()
    }
  })

  it('a stale value is answered at once while the refresh runs, even one that never settles', async () => {
    const restore = quiet()
    try {
      let next: () => Promise<string> = async () => 'first'
      const value = cachedRead({ label: 't', ttlMs: 60_000, deadlineMs: 30, fallback: 'default', read: () => next() })
      assert.equal(await value.get(1_000), 'first')

      next = () => never<string>()
      const pending: Promise<unknown>[] = []
      const started = Date.now()
      assert.equal(await value.get(70_000, (p) => pending.push(p)), 'first')
      assert.equal(await value.get(70_001, (p) => pending.push(p)), 'first')
      assert.ok(Date.now() - started < 20, 'no request waited on the stalled read')
      assert.equal(pending.length, 2)
      assert.equal(pending[0], pending[1], 'one refresh shared by both requests')

      await Promise.all(pending)
      assert.equal(await value.get(70_002), 'first', 'the late read kept the last value')

      // The stalled read did not block the next refresh.
      next = async () => 'second'
      const later: Promise<unknown>[] = []
      assert.equal(await value.get(140_000, (p) => later.push(p)), 'first')
      await Promise.all(later)
      assert.equal(await value.get(140_001), 'second')
    } finally {
      restore()
    }
  })

  it('passes the value in use to the read, for a record that does not parse', async () => {
    const value = cachedRead({ label: 't', ttlMs: 10, fallback: 0, read: async (previous) => previous + 1 })
    assert.equal(await value.get(0), 1)
    const pending: Promise<unknown>[] = []
    await value.get(100, (p) => pending.push(p))
    await Promise.all(pending)
    assert.equal(await value.get(101), 2)
  })

  it('uses `failed` for a failed or late read (the maintenance flag fails open)', async () => {
    const restore = quiet()
    try {
      let next: () => Promise<boolean> = async () => true
      const flag = cachedRead({ label: 't', ttlMs: 10, deadlineMs: 30, fallback: false, failed: () => false, read: () => next() })
      assert.equal(await flag.get(0), true)
      next = async () => {
        throw new Error('down')
      }
      const pending: Promise<unknown>[] = []
      await flag.get(100, (p) => pending.push(p))
      await Promise.all(pending)
      assert.equal(await flag.get(101), false)
    } finally {
      restore()
    }
  })

  it('survives a read that throws before it returns a promise', async () => {
    const restore = quiet()
    try {
      const value = cachedRead<string>({
        label: 't',
        ttlMs: 10,
        fallback: 'default',
        read: () => {
          throw new Error('bad config')
        },
      })
      assert.equal(await value.get(0), 'default')
    } finally {
      restore()
    }
  })

  it('after forget(), reads again and ignores an answer from a read begun before it', async () => {
    let release: (v: string) => void = () => {}
    let next: () => Promise<string> = () => new Promise<string>((resolve) => (release = resolve))
    const value = cachedRead({ label: 't', ttlMs: 60_000, deadlineMs: 1_000, fallback: 'default', read: () => next() })
    const cold = value.get(0)
    const releaseOld = release
    value.forget()
    next = async () => 'published'
    assert.equal(await value.get(1), 'published')
    releaseOld('from before the publish')
    await cold
    assert.equal(await value.get(2), 'published')
  })
})
