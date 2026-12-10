// The rent-to-own payment-plan table (lib/rtoPriceTable.ts): lowest price per
// size, condition and term from one depot's products, and the heading's place.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { placeName, rtoCardPrice, rtoPriceTable } from '@/lib/rtoPriceTable'
import type { ConfiguratorProduct } from '@/lib/configurator'

const product = (size: string, condition: string, grade: string, term: string, price: number) =>
  ({ id: `${size}${condition}${grade}${term}`, price, specs: { size, condition, grade, term } }) as unknown as ConfiguratorProduct

describe('rtoPriceTable', () => {
  it('lowest grade per cell, terms 12→48, rows in the design’s order, empty rows dropped', () => {
    const rows = rtoPriceTable([
      product('20s', 'used', 'cw', '48', 60),
      product('20s', 'used', 'wwt', '48', 49.95),
      product('20s', 'used', 'wwt', '12', 130.83),
      product('40h', 'new', 'iicl', '24', 324.63),
      product('20s', 'new', 'wwt', '36', 0), // no price: ignored
    ])
    assert.deepEqual(
      rows.map((r) => r.key),
      ['20s-used', '40h-new'],
    )
    assert.deepEqual(rows[0].prices, [130.83, null, null, 49.95])
    assert.equal(rows[0].label, '20’ Standard (Used)')
    assert.deepEqual(rows[1].prices, [null, 324.63, null, null])
  })

  it('nothing stocked: no rows', () => {
    assert.deepEqual(rtoPriceTable([]), [])
  })
})

describe('placeName', () => {
  it('drops the postcode and the commas', () => {
    assert.equal(placeName('Chicago, IL 60601', '60601'), 'Chicago IL')
    assert.equal(placeName('Toronto, ON M5V 2T6', 'M5V 2T6'), 'Toronto ON')
  })

  it('a bare postcode names no place', () => {
    assert.equal(placeName('30303', '30303'), '')
    assert.equal(placeName('M5V 2T6', 'M5V 2T6'), '')
  })
})

describe('rtoCardPrice', () => {
  const products = [
    product('20s', 'used', 'wwt', '48', 61.36),
    product('20s', 'used', 'cw', '48', 70),
    product('20s', 'used', 'wwt', '12', 160.71),
    product('40h', 'new', 'cw', '48', 210),
    product('40h', 'new', 'wwt', '48', 200),
  ]
  it('the card’s own grade at 48 months', () => {
    assert.equal(rtoCardPrice(products, 'used_20s_wwt'), 61.36)
    assert.equal(rtoCardPrice(products, 'used_20s_wwt', '12'), 160.71)
  })
  it('that grade missing: the lowest grade of the same size and condition', () => {
    assert.equal(rtoCardPrice(products, 'new_40h_iicl'), 200)
  })
  it('nothing of that size and condition: null', () => {
    assert.equal(rtoCardPrice(products, 'used_40s_wwt'), null)
  })
})
