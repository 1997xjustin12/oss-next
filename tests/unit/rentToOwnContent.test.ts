// The rent-to-own page's copy (lib/data/rentToOwnContent.ts) against the
// pricing rule the catalogue uses (calculateProductPrice in lib/pricing.ts).
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { RTO_STARTING_MONTHLY } from '@/lib/data/rentToOwnContent'
import { calculateProductPrice } from '@/lib/pricing'

const money = (text: string) => Number(text.replace(/[$,]/g, ''))
const rto = (price: number, months: string) =>
  calculateProductPrice({ price, paymentType: 'rto', paymentTerm: months, size: '', height: '' })

describe('RTO lead price', () => {
  it('quotes the lead price as a $1,350 container over 48 months', () => {
    assert.equal(money(RTO_STARTING_MONTHLY), rto(1350, '48'))
  })
})
