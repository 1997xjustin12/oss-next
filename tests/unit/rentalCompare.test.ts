// The rental page's comparison table prices (lib/rentalCompare.ts): one used
// 20 ft WWT at one depot, three ways to pay; and the default depot before a
// ZIP, "the lowest location offer".
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { comparePrices, lowestOffer } = await import('@/lib/rentalCompare')
const { conformCompare } = await import('@/lib/rentalPageValidate')
const { RENTAL_COMPARE_DEFAULT } = await import('@/lib/data/rentalPageTemplate')

type P = { specs: Record<string, string>; price: number }
const p = (size: string, condition: string, grade: string, term: string, price: number) => ({ specs: { size, condition, grade, term }, price }) as P

describe('comparePrices', () => {
  it('the used 20 ft WWT only: rent and RTO at 12 months, buy at any', () => {
    const prices = comparePrices({
      rental: [p('20s', 'used', 'wwt', '3', 150), p('20s', 'used', 'wwt', '12', 95), p('40s', 'used', 'wwt', '12', 70), p('20h', 'used', 'wwt', '12', 60)],
      buy: [p('20s', 'used', 'wwt', '', 1099), p('20s', 'new', 'iicl', '', 900), p('20s', 'used', 'cw', '', 800)],
      rto: [p('20s', 'used', 'wwt', '48', 49.95), p('20s', 'used', 'wwt', '12', 130.83), p('20s', 'used', 'wwt', '12', 0)],
    } as never)
    assert.deepEqual(prices, { rent: 95, buy: 1099, rto: 130.83 })
  })

  it('null where the depot does not offer it', () => {
    assert.deepEqual(comparePrices({ rental: [], buy: [p('20s', 'used', 'wwt', '', 1350)], rto: [] } as never), { rent: null, buy: 1350, rto: null })
  })
})

describe('lowestOffer', () => {
  const offer = (location: string, rent: number | null, buy: number | null, rto: number | null) => ({ location, prices: { rent, buy, rto } })

  it('the depot with all three and the lowest purchase price (live 2026-12-14: Chicago)', () => {
    const best = lowestOffer([
      offer('Atlanta, GA', 95, 1699, 202.26),
      offer('Chicago, IL', 95, 1099, 130.83),
      offer('Houston, TX', 95, 1174, 139.76),
      // Cheaper to buy, but no rentals: not the default while a complete one exists.
      offer('Los Angeles / Long Beach, CA', null, 999, 120),
    ])
    assert.equal(best?.location, 'Chicago, IL')
  })

  it('ties go to the lower rent-to-own; no complete depot: the best partial one; nothing: null', () => {
    assert.equal(lowestOffer([offer('B', 95, 1099, 140), offer('A', 95, 1099, 130)])?.location, 'A')
    assert.equal(lowestOffer([offer('X', null, 1200, null), offer('Y', 95, null, null)])?.location, 'X')
    assert.equal(lowestOffer([offer('Z', null, null, null)]), null)
    assert.equal(lowestOffer([]), null)
  })
})

describe('conformCompare', () => {
  it('keeps the design by default and checks every field', () => {
    assert.deepEqual(conformCompare(undefined), RENTAL_COMPARE_DEFAULT)
    const out = conformCompare({
      heading: '',
      rent: { label: 'RENTAL', benefits: ['[[One]] - two', '', 7], uses: [] },
      footnotes: ['Only line in {location}'],
      readMore: { label: '', href: 'https://elsewhere.example' },
      shadeColor: 'grey',
    })
    assert.equal(out.heading, RENTAL_COMPARE_DEFAULT.heading)
    assert.deepEqual(out.rent, { label: 'RENTAL', benefits: ['[[One]] - two'], uses: [] })
    assert.deepEqual(out.buy, RENTAL_COMPARE_DEFAULT.buy)
    assert.deepEqual(out.footnotes, ['Only line in {location}'])
    assert.deepEqual(out.readMore, { label: '', href: RENTAL_COMPARE_DEFAULT.readMore.href })
    assert.equal(out.shadeColor, RENTAL_COMPARE_DEFAULT.shadeColor)
  })
})
