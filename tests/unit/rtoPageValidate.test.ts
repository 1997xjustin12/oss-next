// The rent-to-own page's template check (lib/rtoPageValidate.ts): a stored
// record that is old, partial or hand-edited still renders, each bad field
// falling back, sections known and once each, in the saved order.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { RTO_HERO_DEFAULT, RTO_PAGE_DEFAULT, RTO_SECTION_ORDER } = await import('@/lib/data/rtoPageTemplate')
const { conformHero, conformRtoPage, heroOf, hexOr, isSiteImage, MAX_HERO_IMAGES } = await import('@/lib/rtoPageValidate')

const types = (t: { sections: { type: string }[] }) => t.sections.map((s) => s.type)

describe('conformRtoPage', () => {
  it('no record: the code’s template', () => {
    assert.deepEqual(conformRtoPage(undefined), RTO_PAGE_DEFAULT)
    assert.deepEqual(conformRtoPage({ sections: 'nope' }), RTO_PAGE_DEFAULT)
  })

  it('keeps the saved order, drops unknown and repeated types, appends missing ones shown', () => {
    const out = conformRtoPage({
      sections: [
        { type: 'faq', enabled: false },
        { type: 'bogus', enabled: true },
        { type: 'hero', enabled: true },
        { type: 'faq', enabled: true },
      ],
    })
    assert.deepEqual(types(out).slice(0, 2), ['faq', 'hero'])
    assert.equal(out.sections.length, RTO_SECTION_ORDER.length)
    assert.equal(new Set(types(out)).size, RTO_SECTION_ORDER.length)
    assert.equal(out.sections[0].enabled, false)
    assert.ok(out.sections.slice(2).every((s) => s.enabled))
    assert.ok(out.sections.every((s) => s.id === s.type))
  })

  it('only the hero carries settings', () => {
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
