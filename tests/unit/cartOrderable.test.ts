// Which cart lines checkout can price and order (lib/cart.ts isOrderableLine).
// A line that isn't used to leave checkout on "Checking delivery…" for good,
// and later on bare dashes for tax and total (2026-12-10).
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isOrderableLine } from '@/lib/cart'
import type { CartItem } from '@/types/cart'

const line = (rawHit?: Record<string, unknown>): CartItem =>
  ({ id: 'x', name: 'Container', price: 1599, quantity: 1, sku: 'U20SDV1DDASISFOAGAB', rawHit }) as unknown as CartItem

describe('isOrderableLine', () => {
  it('accepts a catalogue product with its product id', () => {
    assert.equal(isOrderableLine(line({ objectID: '10051', product_id: 10051 })), true)
  })

  it('accepts a whole-number objectID when product_id is missing', () => {
    assert.equal(isOrderableLine(line({ objectID: '10051' })), true)
  })

  it('refuses a line saved without its product (older carts)', () => {
    assert.equal(isOrderableLine(line(undefined)), false)
  })

  it('refuses a saved-cart placeholder that carries only the SKU', () => {
    // What lineItemToCartItem builds when the catalogue lookup fails: the
    // backend refuses the whole request over it ("A valid integer is required").
    assert.equal(isOrderableLine(line({ objectID: 'U20SDV1DDASISFOAGAB', title: 'Container' })), false)
  })
})
