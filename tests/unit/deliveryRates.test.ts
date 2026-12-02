// Delivery rates (2026-12-02): the backend is asked for the real quantity
// rather than one container times the count, quotes are cached under the
// `pricing` tag for 15 minutes, and a rental's figure is named for its two
// trips. Backend answers below are the real ones for Atlanta 30303 that day.
import { describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

type CacheCall = { keyParts: string[]; options: { revalidate?: number; tags?: string[] }; args: unknown[] }
const cacheCalls: CacheCall[] = []
mock.module('next/cache', {
  namedExports: {
    cacheLife: () => {},
    cacheTag: () => {},
    unstable_cache:
      (fn: (...a: unknown[]) => unknown, keyParts: string[], options: CacheCall['options']) =>
      (...args: unknown[]) => {
        cacheCalls.push({ keyParts, options, args })
        return fn(...args)
      },
  },
})

// What the backend prices, by quantity: one tilt bed takes up to two 20ft.
const asked: number[] = []
mock.module('@/services/order.service', {
  namedExports: {
    getOrderTotal: async (payload: { items: { quantity: number }[] }) => {
      const quantity = payload.items[0].quantity
      asked.push(quantity)
      const trucks = Math.ceil(quantity / 2)
      return {
        sub_total: 1699 * quantity,
        total_tax: 0,
        shipping: {
          can_deliver: true,
          distance_miles: 6.38,
          depot: { title: 'Atlanta, GA' },
          options: [
            { id: 'tilt_bed', label: 'Tilt Bed (6.38 mi)', cost: 450 * trucks, trucks, available: true },
            { id: 'pickup', label: 'Pickup', cost: 0, trucks: 0, available: true },
          ],
        },
      }
    },
  },
})

const PRODUCT = { objectID: '10541', handle: 'used-20-atlanta', title: 'Used 20ft', sale_price: 1699, images: [], custom_fields: [], product_category: [] }
mock.module('@/services/search.service', {
  namedExports: { getProductByHandle: async () => ({ product: PRODUCT }) },
})
mock.module('@/services/geoapify.service', { namedExports: { cachedGeoapifyAutocomplete: async () => [] } })
mock.module('@/services/pdpMedia.service', { namedExports: { getPdpMediaOverrides: async () => ({}) } })

const { deliveryQuantity, deliveryRowLabel, normalizeDeliveryQuery } = await import('@/lib/delivery')
const { getDeliveryRates } = await import('@/services/delivery.service')
const { resolveDeliveryQuote } = await import('@/lib/deliveryQuote')

describe('the quantity a quote is asked for', () => {
  it('is a whole number from 1 to 99, 1 for anything else', () => {
    assert.deepEqual(
      [deliveryQuantity(2), deliveryQuantity('3'), deliveryQuantity(2.7), deliveryQuantity(500), deliveryQuantity(0), deliveryQuantity('x'), deliveryQuantity(undefined)],
      [2, 3, 2, 99, 1, 1, 1],
    )
  })

  it('is part of the cache key, with the ZIP and slug; nothing else is', () => {
    assert.deepEqual(normalizeDeliveryQuery({ zipcode: ' m5v 2t6 ', slug: ' used-20 ', quantity: 2 }), { zipcode: 'M5V 2T6', slug: 'used-20', quantity: 2 })
    assert.deepEqual(normalizeDeliveryQuery({ zipcode: '30303', slug: 'x', itemId: 7, state: 'GA' } as never), { zipcode: '30303', slug: 'x', quantity: 1 })
  })
})

describe('getDeliveryRates', () => {
  it('asks the backend for the real quantity: two 20ft ride one truck, so $450, not $900', async () => {
    asked.length = 0
    const result = await getDeliveryRates({ zipcode: '30303', slug: 'used-20-atlanta', quantity: 2 }, null)
    assert.ok(result.ok)
    assert.deepEqual(asked, [2])
    assert.equal(result.rates.options.find((o) => o.key === 'tilt_bed')?.rate, 450)
  })

  it('is cached 15 minutes under `pricing` (with the cart totals), keyed by the quantity', async () => {
    cacheCalls.length = 0
    await getDeliveryRates({ zipcode: '30303', slug: 'used-20-atlanta', quantity: 3 }, null)
    const [call] = cacheCalls
    assert.deepEqual(call.keyParts, ['delivery-rates-v3'])
    assert.equal(call.options.revalidate, 15 * 60)
    assert.ok(call.options.tags?.includes('pricing'))
    assert.ok(!call.options.tags?.includes('products'), 'a product purge no longer decides delivery rates')
    assert.deepEqual(call.args, [{ zipcode: '30303', slug: 'used-20-atlanta', quantity: 3 }])
  })
})

describe('the quote page', () => {
  it('shows the backend’s delivery for the quantity, not one container’s times the count', async () => {
    const two = await resolveDeliveryQuote({ handle: 'used-20-atlanta', zip: '30303', qty: '2' }, null)
    assert.equal(two.deliveryCharge, '$450.00')
    const three = await resolveDeliveryQuote({ handle: 'used-20-atlanta', zip: '30303', qty: '3' }, null)
    assert.equal(three.deliveryCharge, '$900.00', 'three need two trucks')
  })
})

describe('the delivery row’s name', () => {
  it('is "Delivery and Pickup" on Rent (two trips), "Estimated Delivery" otherwise', () => {
    assert.deepEqual([deliveryRowLabel('rent'), deliveryRowLabel('buy'), deliveryRowLabel('rto')], ['Delivery and Pickup', 'Estimated Delivery', 'Estimated Delivery'])
  })
})
