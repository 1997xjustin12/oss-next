// The product schema's rating (lib/schema.ts productNode): a product's own
// reviews when it has some; otherwise, for a container, the company's Google
// rating when Admin → Product Panel → Schema Rating is on; otherwise none.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { ProductHit } from '@/types/product'

const { productNode } = await import('@/lib/schema')
const { SHIPPING_CONTAINER_CATEGORIES } = await import('@/lib/constants')

const NOW = new Date('2026-12-28T00:00:00Z')
const FALLBACK = { value: 4.9, count: 229 }

function hit(overrides: Record<string, unknown> = {}): ProductHit {
  return {
    title: 'Used 40 ft High Cube - Charlotte, NC',
    handle: 'used-40-hc-charlotte',
    sale_price: 3149,
    variants: [{ sku: 'U40HCDV1DDIICLFOCNCB' }],
    product_category: [{ category_name: SHIPPING_CONTAINER_CATEGORIES[0] }],
    custom_fields: [{ name: 'condition', value: 'Used' }],
    ratings: null,
    ...overrides,
  } as unknown as ProductHit
}

const ratingOf = (product: ProductHit, fallback: typeof FALLBACK | null) =>
  productNode(product, product.handle as string, 'desc', NOW, {}, fallback).aggregateRating

describe('productNode aggregateRating', () => {
  it('a container with no reviews takes the Google rating when the switch is on', () => {
    assert.deepEqual(ratingOf(hit(), FALLBACK), {
      '@type': 'AggregateRating',
      ratingValue: 4.9,
      ratingCount: 229,
      bestRating: 5,
      worstRating: 1,
    })
  })

  it('a product with reviews of its own keeps its own rating, switch or not', () => {
    const own = hit({ ratings: { rating: 4.3, review_count: 6 } })
    for (const fallback of [FALLBACK, null]) {
      assert.deepEqual(ratingOf(own, fallback), {
        '@type': 'AggregateRating',
        ratingValue: 4.3,
        reviewCount: 6,
        bestRating: 5,
        worstRating: 1,
      })
    }
  })

  it('no rating when the switch is off', () => {
    assert.equal(ratingOf(hit(), null), undefined)
  })

  it('a zero-review rating object still counts as no reviews', () => {
    assert.equal((ratingOf(hit({ ratings: { rating: 0, review_count: 0 } }), FALLBACK) as { ratingCount?: number }).ratingCount, 229)
  })

  it('accessories never take the Google rating: their page does not show it', () => {
    assert.equal(ratingOf(hit({ product_category: [{ category_name: 'Accessories' }] }), FALLBACK), undefined)
  })
})
