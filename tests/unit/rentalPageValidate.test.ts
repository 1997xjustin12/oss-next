// The rental page's template check (lib/rentalPageValidate.ts): a stored
// record that is old, partial or hand-edited still renders, each bad field
// falling back, sections known and once each, in the saved order; the top bar
// is never empty, and its change is detected for the site-wide refresh.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { RENTAL_CHECKS_DEFAULT, RENTAL_HERO_DEFAULT, RENTAL_PAGE_DEFAULT, RENTAL_SECTION_ORDER, RENTAL_TOP_BAR_DEFAULT } = await import('@/lib/data/rentalPageTemplate')
const { conformRentalPage, conformTopBar, rentalPropsOf, sameTopBar, MAX_TOP_BAR_TEXT } = await import('@/lib/rentalPageValidate')

const types = (t: { sections: { type: string }[] }) => t.sections.map((s) => s.type)

describe('conformRentalPage', () => {
  it('no record: the code’s template', () => {
    assert.deepEqual(conformRentalPage(undefined), RENTAL_PAGE_DEFAULT)
    assert.deepEqual(conformRentalPage({ sections: 'nope' }), RENTAL_PAGE_DEFAULT)
  })

  it('the defaults are the 2026 design’s', () => {
    assert.equal(RENTAL_TOP_BAR_DEFAULT.text, 'Rent A Shipping Container For As Low As $95/month')
    assert.equal(RENTAL_HERO_DEFAULT.heading, '[[Best Prices]] On Shipping Containers For Rent')
    assert.equal(RENTAL_HERO_DEFAULT.ribbon.text, 'For as low as $95.00/mo')
    assert.equal(RENTAL_CHECKS_DEFAULT.items.length, 4)
    assert.deepEqual(types(RENTAL_PAGE_DEFAULT).slice(0, 2), ['hero', 'checks'])
  })

  it('keeps the saved order, drops unknown and repeated types, adds missing ones after their neighbour', () => {
    const out = conformRentalPage({
      sections: [
        { type: 'faq', enabled: false },
        { type: 'bogus', enabled: true },
        { type: 'hero', enabled: true },
        { type: 'faq', enabled: true },
      ],
    })
    assert.equal(out.sections.length, RENTAL_SECTION_ORDER.length)
    assert.equal(new Set(types(out)).size, RENTAL_SECTION_ORDER.length)
    assert.ok(types(out).indexOf('faq') < types(out).indexOf('hero'))
    assert.equal(out.sections.find((s) => s.type === 'faq')?.enabled, false)
    // Missing: shown, and "checks" right after the hero it follows in the code.
    assert.equal(types(out)[types(out).indexOf('hero') + 1], 'checks')
    assert.equal(out.sections.find((s) => s.type === 'checks')?.enabled, true)
  })

  it('only the redesigned sections carry settings, checked with this page’s defaults', () => {
    const out = conformRentalPage({ sections: [{ type: 'hero', enabled: true, props: { heading: '', overlay: 500, align: 'sideways' } }, { type: 'intro', enabled: true, props: { x: 1 } }] })
    const hero = rentalPropsOf(out, 'hero')
    assert.equal(hero.heading, RENTAL_HERO_DEFAULT.heading)
    assert.equal(hero.overlay, 90)
    assert.equal(hero.align, RENTAL_HERO_DEFAULT.align)
    assert.equal(out.sections.find((s) => s.type === 'intro')?.props, undefined)
    assert.deepEqual(rentalPropsOf(out, 'checks'), RENTAL_CHECKS_DEFAULT)
  })

  it('falls back to the base (the stored record) when saving', () => {
    const base = conformRentalPage({ topBar: { text: 'Saved text' } })
    const out = conformRentalPage({ topBar: { text: '   ', background: 'red' } }, base)
    assert.equal(out.topBar.text, 'Saved text')
    assert.equal(out.topBar.background, RENTAL_TOP_BAR_DEFAULT.background)
  })
})

describe('conformTopBar', () => {
  it('keeps good fields, uppercases colours', () => {
    assert.deepEqual(conformTopBar({ text: ' Six months free ', background: '#123abc', textColor: '#ffffff' }), {
      text: 'Six months free',
      background: '#123ABC',
      textColor: '#FFFFFF',
    })
  })

  it('never empty, never too long, never a bad colour', () => {
    assert.deepEqual(conformTopBar({ text: '', background: 'yellow', textColor: 42 }), RENTAL_TOP_BAR_DEFAULT)
    assert.equal(conformTopBar({ text: 'x'.repeat(MAX_TOP_BAR_TEXT + 1) }).text, RENTAL_TOP_BAR_DEFAULT.text)
    assert.deepEqual(conformTopBar(null), RENTAL_TOP_BAR_DEFAULT)
  })

  it('sameTopBar spots any change', () => {
    assert.ok(sameTopBar(RENTAL_TOP_BAR_DEFAULT, { ...RENTAL_TOP_BAR_DEFAULT }))
    assert.ok(!sameTopBar(RENTAL_TOP_BAR_DEFAULT, { ...RENTAL_TOP_BAR_DEFAULT, text: 'Other' }))
    assert.ok(!sameTopBar(RENTAL_TOP_BAR_DEFAULT, { ...RENTAL_TOP_BAR_DEFAULT, textColor: '#000000' }))
  })
})
