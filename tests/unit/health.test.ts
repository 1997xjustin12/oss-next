// GET /api/health: the pieces that decide what it reports.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildCommit, formatUptime, summarizeChecks, timedCheck } from '@/lib/health'

describe('uptime, as the admin page shows it', () => {
  it('reads at a glance', () => {
    assert.deepEqual(
      [formatUptime(45), formatUptime(720), formatUptime(3 * 3600 + 5 * 60), formatUptime(2 * 86400 + 4 * 3600 + 59), formatUptime(-3)],
      ['45 s', '12 min', '3 h 5 min', '2 d 4 h', '0 s'],
    )
  })
})

describe('the commit it reports', () => {
  it('prefers the Docker build arg, then Coolify, then Vercel, shortened', () => {
    assert.equal(buildCommit({ GIT_COMMIT: '101de6d', SOURCE_COMMIT: 'aaaaaaa' }), '101de6d')
    assert.equal(buildCommit({ SOURCE_COMMIT: '101DE6D45751037A2371DE096C648ED64308062E' }), '101de6d')
    assert.equal(buildCommit({ VERCEL_GIT_COMMIT_SHA: '2fbcae1a2ea6' }), '2fbcae1')
  })

  it('is null when no build said, and never echoes something that is not a SHA', () => {
    assert.equal(buildCommit({}), null)
    assert.equal(buildCommit({ GIT_COMMIT: '' }), null, 'the Dockerfile default')
    assert.equal(buildCommit({ GIT_COMMIT: '<script>' }), null)
  })
})

describe('the dependency checks', () => {
  it('is ok only when every check is', () => {
    assert.equal(summarizeChecks({ redis: { ok: true, ms: 3 }, elasticsearch: { ok: true, ms: 9 } }), 'ok')
    assert.equal(summarizeChecks({ redis: { ok: true, ms: 3 }, elasticsearch: { ok: false, ms: 2000 } }), 'degraded')
  })

  it('a check never throws: failures, sync throws and timeouts are ok:false', async () => {
    const quiet = console.error
    console.error = () => {}
    try {
      assert.equal((await timedCheck('fine', async () => 'PONG')).ok, true)
      assert.equal((await timedCheck('rejects', async () => { throw new Error('down') })).ok, false)
      assert.equal((await timedCheck('throws', () => { throw new Error('not configured') })).ok, false)
      const slow = await timedCheck('slow', () => new Promise(() => {}), 50)
      assert.equal(slow.ok, false)
      assert.ok(slow.ms >= 45 && slow.ms < 1000, `stopped at the deadline (${slow.ms} ms)`)
    } finally {
      console.error = quiet
    }
  })
})
