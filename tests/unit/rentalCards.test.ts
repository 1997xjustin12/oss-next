// The rental page's reviews (§4.10) and container cards (§4.11): settings checked
// field by field; the cards' items, links and 12-month prices.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { conformCards, conformRentalPage, rentalPropsOf } = await import('@/lib/rentalPageValidate')
const { RENTAL_CARDS_DEFAULT, RENTAL_REVIEWS_DEFAULT } = await import('@/lib/data/rentalPageTemplate')
const { RENTAL_CARD_TERM, rentalCardHref, toRentalCardItems } = await import('@/lib/rentalCards')
const { rtoCardPrice } = await import('@/lib/rtoPriceTable')

describe('conformCards', () => {
  it('keeps the design by default: three used WWT cards', () => {
    assert.deepEqual(conformCards(undefined), RENTAL_CARDS_DEFAULT)
    assert.deepEqual(RENTAL_CARDS_DEFAULT.cards.map((c) => c.spec), ['used_20s_wwt', 'used_40s_wwt', 'used_40h_wwt'])
  })

  it('drops unknown containers, untitled cards and repeats; none left: the defaults', () => {
    const out = conformCards({
      cards: [
        { spec: 'new_40h_iicl', title: 'New', body: '', buttonLabel: 'Go', image: null },
        { spec: 'used_40s_wwt', title: '40', body: 'b', buttonLabel: '', image: { src: 'https://elsewhere.example/x.jpg', alt: '' } },
        { spec: 'used_40s_wwt', title: 'Again', body: '', buttonLabel: 'Go', image: null },
        { spec: 'used_20s_wwt', title: '', body: 'no title', buttonLabel: 'Go', image: null },
      ],
    })
    assert.deepEqual(out.cards, [{ spec: 'used_40s_wwt', title: '40', body: 'b', buttonLabel: 'View Container', image: null }])
    assert.deepEqual(conformCards({ cards: [] }).cards, RENTAL_CARDS_DEFAULT.cards)
  })

  it('a stored page from before these sections gets reviews then cards after self-storage', () => {
    const page = conformRentalPage({ sections: [{ type: 'hero', enabled: true }, { type: 'selfStorage', enabled: true }, { type: 'faq', enabled: true }] })
    const types = page.sections.map((s) => s.type)
    assert.deepEqual(types.slice(types.indexOf('selfStorage'), types.indexOf('selfStorage') + 3), ['selfStorage', 'reviews', 'featured'])
    assert.deepEqual(rentalPropsOf(page, 'reviews'), RENTAL_REVIEWS_DEFAULT)
  })
})

describe('rental card items', () => {
  it('link to the rental listing for the container at 12 months; a chosen photo is the card’s own', () => {
    const [first] = toRentalCardItems([{ ...RENTAL_CARDS_DEFAULT.cards[0], image: { src: '/images/x.webp', alt: '' } }])
    assert.equal(first.cardImage, '/images/x.webp')
    const href = rentalCardHref(first)
    assert.match(href, /ptype=rental/)
    assert.match(href, /size=20%27/)
    assert.match(href, /condition=Used/)
    assert.ok(href.endsWith(`&term=${RENTAL_CARD_TERM}`))
    assert.equal(toRentalCardItems(RENTAL_CARDS_DEFAULT.cards)[0].cardImage, undefined)
  })

  it('price: the lowest 12-month rental of that container', () => {
    const p = (size: string, term: string, price: number) => ({ specs: { condition: 'used', size, grade: 'wwt', term }, price })
    const products = [p('20s', '12', 95), p('20s', '6', 125), p('20s', '3', 150), p('40s', '12', 125)] as never[]
    assert.equal(rtoCardPrice(products, 'used_20s_wwt', RENTAL_CARD_TERM), 95)
    assert.equal(rtoCardPrice(products, 'used_40s_wwt', RENTAL_CARD_TERM), 125)
    assert.equal(rtoCardPrice(products, 'used_40h_wwt', RENTAL_CARD_TERM), null)
  })
})
