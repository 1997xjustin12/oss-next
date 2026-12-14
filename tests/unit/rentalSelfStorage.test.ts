// The rental page's "why rent over self-storage" section (§4.9): its settings
// are checked field by field, like every section of the page.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { conformSelfStorage, conformRentalPage, rentalPropsOf } = await import('@/lib/rentalPageValidate')
const { RENTAL_SELF_STORAGE_DEFAULT } = await import('@/lib/data/rentalPageTemplate')

describe('conformSelfStorage', () => {
  it('keeps the design by default', () => {
    assert.deepEqual(conformSelfStorage(undefined), RENTAL_SELF_STORAGE_DEFAULT)
    assert.equal(RENTAL_SELF_STORAGE_DEFAULT.points.length, 4)
  })

  it('checks the points: unknown icons fall back, empty points go, at most six', () => {
    const out = conformSelfStorage({
      points: [
        { icon: 'rocket', title: 'One', body: 'text' },
        { icon: 'truck', title: '', body: '' },
        'junk',
        { icon: 'clock', title: 'Two', body: '' },
        ...Array.from({ length: 8 }, (_, i) => ({ icon: 'lock', title: `T${i}`, body: 'b' })),
      ],
    })
    assert.equal(out.points.length, 6)
    assert.deepEqual(out.points[0], { icon: RENTAL_SELF_STORAGE_DEFAULT.points[0].icon, title: 'One', body: 'text' })
    assert.deepEqual(out.points[1], { icon: 'clock', title: 'Two', body: '' })
    // No usable point: the default ones, never an empty section.
    assert.deepEqual(conformSelfStorage({ points: [] }).points, RENTAL_SELF_STORAGE_DEFAULT.points)
  })

  it('photo: null removes it, a foreign host is dropped, missing keeps the base', () => {
    assert.equal(conformSelfStorage({ image: null }).image, null)
    assert.equal(conformSelfStorage({ image: { src: 'https://elsewhere.example/a.jpg', alt: 'x' } }).image, null)
    assert.deepEqual(conformSelfStorage({ heading: 'H' }).image, RENTAL_SELF_STORAGE_DEFAULT.image)
  })

  it('link and colours fall back when bad', () => {
    const out = conformSelfStorage({ readMore: { label: '', href: 'https://elsewhere.example' }, accentColor: 'red', iconBackground: '#ABCDEF' })
    assert.deepEqual(out.readMore, { label: '', href: RENTAL_SELF_STORAGE_DEFAULT.readMore.href })
    assert.equal(out.accentColor, RENTAL_SELF_STORAGE_DEFAULT.accentColor)
    assert.equal(out.iconBackground, '#ABCDEF')
  })

  it('a stored page from before this section gets it after the comparison table', () => {
    const page = conformRentalPage({ sections: [{ type: 'hero', enabled: true }, { type: 'compare', enabled: true }, { type: 'faq', enabled: false }] })
    const types = page.sections.map((s) => s.type)
    assert.equal(types[types.indexOf('compare') + 1], 'selfStorage')
    assert.deepEqual(rentalPropsOf(page, 'selfStorage'), RENTAL_SELF_STORAGE_DEFAULT)
  })
})
