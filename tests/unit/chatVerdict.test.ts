// The AI assistant's verdict: the admin's on/off switch first, then the country lock.

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { chatVerdict } from '@/lib/chatRegion'

const US_CA = ['US', 'CA']

describe('chatVerdict', () => {
  it('refuses everyone while switched off, locked or not', () => {
    for (const locked of [true, false]) {
      const v = chatVerdict({ enabled: false, locked, country: 'US', countries: US_CA })
      assert.equal(v.allowed, false)
      assert.equal(v.enabled, false)
      assert.equal(v.countries, null)
    }
  })

  it('allows everyone while on and not locked (local and preview)', () => {
    const v = chatVerdict({ enabled: true, locked: false, country: 'PH', countries: null })
    assert.equal(v.allowed, true)
    assert.equal(v.enabled, true)
  })

  it('applies the country list while on and locked', () => {
    assert.equal(chatVerdict({ enabled: true, locked: true, country: 'US', countries: US_CA }).allowed, true)
    assert.equal(chatVerdict({ enabled: true, locked: true, country: 'PH', countries: US_CA }).allowed, false)
    assert.deepEqual(chatVerdict({ enabled: true, locked: true, country: 'PH', countries: US_CA }).countries, US_CA)
  })

  it('refuses an unknown country while locked', () => {
    assert.equal(chatVerdict({ enabled: true, locked: true, country: null, countries: US_CA }).allowed, false)
  })
})
