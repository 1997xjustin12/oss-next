// The rent-to-own page's template check (lib/rtoPageValidate.ts): a stored
// record that is old, partial or hand-edited still renders, each bad field
// falling back, sections known and once each, in the saved order.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { RTO_CHECKS_DEFAULT, RTO_HERO_DEFAULT, RTO_PAGE_DEFAULT, RTO_SECTION_ORDER } = await import('@/lib/data/rtoPageTemplate')
const { conformChecks, conformHero, conformRtoPage, heroOf, hexOr, isSiteImage, MAX_CHECK_ITEMS, MAX_HERO_IMAGES, propsOf } = await import('@/lib/rtoPageValidate')

const types = (t: { sections: { type: string }[] }) => t.sections.map((s) => s.type)

describe('conformRtoPage', () => {
  it('no record: the code’s template', () => {
    assert.deepEqual(conformRtoPage(undefined), RTO_PAGE_DEFAULT)
    assert.deepEqual(conformRtoPage({ sections: 'nope' }), RTO_PAGE_DEFAULT)
  })

  it('keeps the saved order, drops unknown and repeated types, adds missing ones shown', () => {
    const out = conformRtoPage({
      sections: [
        { type: 'faq', enabled: false },
        { type: 'bogus', enabled: true },
        { type: 'hero', enabled: true },
        { type: 'faq', enabled: true },
      ],
    })
    assert.ok(types(out).indexOf('faq') < types(out).indexOf('hero'))
    assert.equal(out.sections.length, RTO_SECTION_ORDER.length)
    assert.equal(new Set(types(out)).size, RTO_SECTION_ORDER.length)
    assert.equal(out.sections[0].type, 'faq')
    assert.equal(out.sections[0].enabled, false)
    assert.ok(out.sections.slice(1).every((s) => s.enabled))
    assert.ok(out.sections.every((s) => s.id === s.type))
  })

  it('only sections with settings carry them', () => {
    const out = conformRtoPage({ sections: [{ type: 'offer', enabled: true, props: { x: 1 } }] })
    assert.equal(out.sections.find((s) => s.type === 'offer')?.props, undefined)
    assert.deepEqual(heroOf(out), RTO_HERO_DEFAULT)
  })
})

describe('conformHero', () => {
  it('bad fields fall back, good ones stay', () => {
    const hero = conformHero({
      heading: '  New heading ',
      subheading: '',
      fallbackColor: '#abcdef',
      headingColor: 'red',
      overlay: 150,
      align: 'diagonal',
      ribbon: { show: false, text: 'x'.repeat(61), background: '#000000' },
    })
    assert.equal(hero.heading, 'New heading')
    assert.equal(hero.subheading, '')
    assert.equal(hero.fallbackColor, '#ABCDEF')
    assert.equal(hero.headingColor, RTO_HERO_DEFAULT.headingColor)
    assert.equal(hero.overlay, 90)
    assert.equal(hero.align, RTO_HERO_DEFAULT.align)
    assert.deepEqual(hero.ribbon, { show: false, text: RTO_HERO_DEFAULT.ribbon.text, background: '#000000', color: RTO_HERO_DEFAULT.ribbon.color })
  })

  it('an empty heading keeps the old one (the page needs its h1)', () => {
    assert.equal(conformHero({ heading: '   ' }).heading, RTO_HERO_DEFAULT.heading)
  })

  it('photos: site images only, blank ones dropped, at most three', () => {
    const cdn = (n: number) => ({ src: `https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/rto/${n}.webp`, alt: `Photo ${n}`, width: 1600, height: 1067 })
    const hero = conformHero({
      images: [{ src: '' }, { src: 'https://evil.example/x.jpg', alt: '' }, cdn(1), { src: '/images/a.webp', alt: 'A', width: -3 }, cdn(2), cdn(3)],
    })
    assert.equal(hero.images.length, MAX_HERO_IMAGES)
    assert.deepEqual(hero.images[0], cdn(1))
    assert.deepEqual(hero.images[1], { src: '/images/a.webp', alt: 'A' })
  })
})

describe('conformChecks', () => {
  it('keeps non-empty lines, at most six; none left: the defaults', () => {
    const out = conformChecks({ items: [' A ', '', 7, 'B', 'x'.repeat(81), 'C', 'D', 'E', 'F', 'G'], background: '#111111', iconColor: 'gold' })
    assert.deepEqual(out.items, ['A', 'B', 'C', 'D', 'E', 'F'])
    assert.equal(out.items.length, MAX_CHECK_ITEMS)
    assert.equal(out.background, '#111111')
    assert.equal(out.iconColor, RTO_CHECKS_DEFAULT.iconColor)
    assert.deepEqual(conformChecks({ items: ['', '  '] }).items, RTO_CHECKS_DEFAULT.items)
  })
})

describe('a section added to the code after a save', () => {
  it('goes in after the section it follows, not at the bottom', () => {
    // A record saved before the check-mark strip existed, hero moved down.
    const saved: { sections: { type: string; enabled: boolean }[] } = {
      sections: RTO_SECTION_ORDER.filter((t) => t !== 'checks' && t !== 'hero').map((type) => ({ type, enabled: true })),
    }
    saved.sections.splice(2, 0, { type: 'hero', enabled: true })
    const out = types(conformRtoPage(saved))
    assert.equal(out.indexOf('checks'), out.indexOf('hero') + 1)
    assert.deepEqual(propsOf(conformRtoPage(saved), 'checks'), RTO_CHECKS_DEFAULT)
  })
})

describe('helpers', () => {
  it('hexOr', () => {
    assert.equal(hexOr(' #f4be3c ', '#000000'), '#F4BE3C')
    assert.equal(hexOr('#fff', '#000000'), '#000000')
    assert.equal(hexOr(12, '#000000'), '#000000')
  })

  it('isSiteImage', () => {
    assert.equal(isSiteImage('/images/x.webp'), true)
    assert.equal(isSiteImage('//evil.example/x.webp'), false)
    assert.equal(isSiteImage('http://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/x.webp'), false)
    assert.equal(isSiteImage('not a url'), false)
  })
})
