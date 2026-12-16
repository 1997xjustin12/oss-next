// The for-sale size table's prices (lib/sizeCompare.ts): each size's lowest
// purchase price the configurator can offer, at one depot.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { sizePrices } from '@/lib/sizeCompare'
import { FOR_SALE_CONFIGURATOR } from '@/lib/data/forSaleContent'
import type { ConfiguratorProduct } from '@/lib/configurator'

const product = (size: string, condition: string, grade: string, price: number): ConfiguratorProduct => ({
  id: `${condition}_${size}_${grade}`,
  handle: '',
  title: '',
  price,
  sku: '',
  location: 'Savannah, GA',
  specs: { size, condition, grade, term: '' },
  sizeLabel: '',
  conditionLabel: '',
  images: [],
  video: null,
  rating: { value: 0, count: 0 },
})

describe('sizePrices', () => {
  it('each size’s lowest price, in any condition and grade the configurator offers', () => {
    const prices = sizePrices(
      [
        product('20s', 'used', 'wwt', 999),
        product('20s', 'new', 'iicl', 3299),
        product('40s', 'used', 'cw', 1549),
        product('40s', 'used', 'wwt', 1600),
        product('40h', 'used', 'wwt', 1499),
      ],
      FOR_SALE_CONFIGURATOR.groups,
    )
    assert.deepEqual(prices, { '20s': 999, '40s': 1549, '40h': 1499 })
  })

  it('leaves out what can’t be bought there (AS IS, unpriced) and gives null for a size the depot lacks', () => {
    const prices = sizePrices(
      [product('20s', 'used', 'asis', 500), product('20s', 'used', 'wwt', 0), product('40s', 'used', 'wwt', 1700)],
      FOR_SALE_CONFIGURATOR.groups,
    )
    assert.deepEqual(prices, { '20s': null, '40s': 1700, '40h': null })
  })
})
