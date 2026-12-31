// The listing pages' ItemList (lib/schema.ts itemListNode): each entry points
// at the product page and carries no Product, so Google doesn't read the
// listing page as a set of product snippets / merchant listings and flag each
// for a missing rating, review, shipping or return policy.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { ProductHit } from '@/types/product'

const { itemListNode } = await import('@/lib/schema')

const hit = (handle: string, title: string, sale_price = 1350): ProductHit =>
  ({
    handle,
    title,
    sale_price,
    images: [{ src: 'https://cdn.example.com/a.webp' }],
  }) as unknown as ProductHit

describe('itemListNode', () => {
  it('returns null for an empty list', () => {
    assert.equal(itemListNode([], 'Empty'), null)
  })

  it('lists each product as a ListItem with position, name and its page URL only', () => {
    const node = itemListNode(
      [hit('20-foot-standard-wwt-container', 'Used 20 ft'), hit('40-foot-container-for-sale', 'Used 40 ft')],
      'Shipping Containers — Near You',
    ) as Record<string, unknown>

    assert.equal(node['@type'], 'ItemList')
    assert.equal(node.numberOfItems, 2)
    assert.deepEqual(node.itemListElement, [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Used 20 ft',
        url: 'https://onsitestorage.com/product/20-foot-standard-wwt-container/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Used 40 ft',
        url: 'https://onsitestorage.com/product/40-foot-container-for-sale/',
      },
    ])
  })

  it('contains no Product, Offer or rating anywhere', () => {
    const json = JSON.stringify(itemListNode([hit('a', 'A'), hit('b', 'B')], 'X'))
    for (const banned of ['"Product"', '"Offer"', 'offers', 'aggregateRating', 'review', 'price', 'image']) {
      assert.ok(!json.includes(banned), `found ${banned}`)
    }
  })
})
