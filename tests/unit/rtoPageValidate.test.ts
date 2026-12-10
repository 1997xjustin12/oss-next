// The rent-to-own page's template check (lib/rtoPageValidate.ts): a stored
// record that is old, partial or hand-edited still renders, each bad field
// falling back, sections known and once each, in the saved order.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { RTO_APPLICATION_SECTION_DEFAULT, RTO_CHECKS_DEFAULT, RTO_COMPARE_DEFAULT, RTO_HERO_DEFAULT, RTO_OFFER_DEFAULT, RTO_PAGE_DEFAULT, RTO_SECTION_ORDER, RTO_STEPS_DEFAULT } = await import('@/lib/data/rtoPageTemplate')
const { conformApplication, conformChecks, conformCompare, conformConfigurator, conformNearMe, conformReviews, conformTrustedBy, conformVideo, conformHero, conformOffer, conformRtoPage, conformSteps, heroOf, hexOr, isSafeHref, isSiteImage, MAX_CHECK_ITEMS, MAX_HERO_IMAGES, MAX_OFFER_POINTS, MAX_STEPS, propsOf } =
  await import('@/lib/rtoPageValidate')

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

  it('drops sections a saved record has that the page no longer has (2026-12-10: why choose, the two banners)', () => {
    const out = conformRtoPage({ sections: [{ type: 'whyChoose', enabled: true }, { type: 'ownBanner', enabled: true }, { type: 'faq', enabled: true }, { type: 'readyBanner', enabled: true }] })
    assert.ok(!types(out).some((t) => ['whyChoose', 'ownBanner', 'readyBanner'].includes(t)))
    assert.equal(new Set(types(out)).size, RTO_SECTION_ORDER.length)
  })

  it('only sections with settings carry them', () => {
    const out = conformRtoPage({ sections: [{ type: 'faq', enabled: true, props: { x: 1 } }] })
    assert.equal(out.sections.find((s) => s.type === 'faq')?.props, undefined)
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

describe('conformOffer', () => {
  it('bad link and colours fall back; points trimmed to four', () => {
    const out = conformOffer({
      heading: 'Hi',
      footnote: '',
      points: ['a', '', 'b', 'c', 'd', 'e'],
      cta: { label: 'Go', href: 'javascript:alert(1)' },
      buttonColor: '#00ff00',
      textColor: 'black',
    })
    assert.equal(out.heading, 'Hi')
    assert.equal(out.footnote, '')
    assert.deepEqual(out.points, ['a', 'b', 'c', 'd'])
    assert.equal(out.points.length, MAX_OFFER_POINTS)
    assert.deepEqual(out.cta, { label: 'Go', href: RTO_OFFER_DEFAULT.cta.href })
    assert.equal(out.buttonColor, '#00FF00')
    assert.equal(out.textColor, RTO_OFFER_DEFAULT.textColor)
  })

  it('isSafeHref: page anchors, site paths and phone numbers only', () => {
    for (const ok of ['#rto-configurator', '/cart/', '/product/x/?a=1', 'tel:+18889779085', 'tel:(888) 977-9085']) assert.equal(isSafeHref(ok), true, ok)
    for (const bad of ['https://evil.example', '//evil.example', 'javascript:alert(1)', '#', '/a b', 'tel:1', 'mailto:x@y.z']) assert.equal(isSafeHref(bad), false, bad)
  })
})

describe('conformSteps', () => {
  it('drops untitled steps, keeps at most six; fewer than two: the old steps', () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ title: `Step ${i}`, body: 'x' }))
    assert.equal(conformSteps({ steps: many }).steps.length, MAX_STEPS)
    assert.deepEqual(conformSteps({ steps: [{ title: 'Only', body: '' }, { title: '', body: 'no title' }] }).steps, RTO_STEPS_DEFAULT.steps)
    const two = conformSteps({ steps: [{ title: ' A ', body: 7 }, { title: 'B', body: 'b' }], eyebrow: '', accentColor: '#123456' })
    assert.deepEqual(two.steps, [{ title: 'A', body: '' }, { title: 'B', body: 'b' }])
    assert.equal(two.eyebrow, '')
    assert.equal(two.accentColor, '#123456')
  })
})

describe('conformApplication', () => {
  it('points may be emptied; at most six; colours checked', () => {
    const out = conformApplication({ heading: '', body: 'B', points: [], background: '#000000', textColor: 'white' })
    assert.equal(out.heading, RTO_APPLICATION_SECTION_DEFAULT.heading)
    assert.equal(out.body, 'B')
    assert.deepEqual(out.points, [])
    assert.equal(out.background, '#000000')
    assert.equal(out.textColor, RTO_APPLICATION_SECTION_DEFAULT.textColor)
    assert.equal(conformApplication({ points: Array(9).fill('x') }).points.length, 6)
  })
})

describe('conformCompare', () => {
  it('cards keep their own defaults; bad photo, link and colours fall back; an empty link label hides it', () => {
    const out = conformCompare({
      heading: 'Compare',
      newCard: { badge: '', title: '', image: { src: 'https://evil.example/x.jpg', alt: 'x' }, points: [{ title: 'A', body: '' }, {}, { title: '', body: 'only text' }] },
      usedCard: { image: null, badgeColor: 'navy' },
      readMore: { label: '', href: 'javascript:alert(1)' },
    })
    assert.equal(out.heading, 'Compare')
    assert.equal(out.newCard.badge, '')
    assert.equal(out.newCard.title, RTO_COMPARE_DEFAULT.newCard.title)
    assert.equal(out.newCard.image, null)
    assert.deepEqual(out.newCard.points, [{ title: 'A', body: '' }, { title: '', body: 'only text' }])
    assert.equal(out.usedCard.image, null)
    assert.equal(out.usedCard.badgeColor, RTO_COMPARE_DEFAULT.usedCard.badgeColor)
    assert.deepEqual(out.usedCard.points, RTO_COMPARE_DEFAULT.usedCard.points)
    assert.deepEqual(out.readMore, { label: '', href: RTO_COMPARE_DEFAULT.readMore.href })
  })

  it('a picked site photo is kept', () => {
    const src = 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/rto/new.webp'
    assert.deepEqual(conformCompare({ newCard: { image: { src, alt: 'New 40ft', width: 1200, height: 800 } } }).newCard.image, { src, alt: 'New 40ft', width: 1200, height: 800 })
  })
})

describe('conformReviews', () => {
  it('keeps a heading; an empty one falls back to the homepage’s', () => {
    assert.equal(conformReviews({ heading: ' Happy [[Customers]] ' }).heading, 'Happy [[Customers]]')
    assert.equal(conformReviews({ heading: '' }).heading, 'What Our Customers Say About Our Shipping Containers')
  })
})

describe('conformNearMe', () => {
  it('keeps the words, allows no line, and falls back on an empty heading or button', () => {
    const near = conformNearMe({ heading: ' [[RTO]] Near Me ', intro: '', buttonLabel: ' See all ' })
    assert.deepEqual(near, { heading: '[[RTO]] Near Me', intro: '', buttonLabel: 'See all' })
    const fallback = conformNearMe({ heading: '', buttonLabel: 42 })
    assert.equal(fallback.heading, '[[Rent-To-Own]] Shipping Containers [[Near Me]]')
    assert.equal(fallback.buttonLabel, 'View All Containers & Pricing')
    assert.match(fallback.intro, /^Choose your rent-to-own payment term/)
  })
})

describe('conformTrustedBy', () => {
  it('keeps the words, allows no line, and falls back on an empty heading', () => {
    assert.deepEqual(conformTrustedBy({ heading: ' [[Trusted]] by many ', intro: ' Since 2005 ' }), { heading: '[[Trusted]] by many', intro: 'Since 2005' })
    assert.deepEqual(conformTrustedBy({ heading: '', intro: 7 }), { heading: 'On-Site Storage [[Trusted by Organizations]] Nationwide', intro: '' })
  })
})

describe('conformConfigurator', () => {
  it('keeps either option style and falls back on anything else', () => {
    assert.equal(conformConfigurator({ optionStyle: 'pdp' }).optionStyle, 'pdp')
    assert.equal(conformConfigurator({ optionStyle: 'figma' }, { optionStyle: 'pdp' }).optionStyle, 'figma')
    assert.equal(conformConfigurator({ optionStyle: 'neon' }, { optionStyle: 'pdp' }).optionStyle, 'pdp')
    assert.equal(conformConfigurator(undefined).optionStyle, 'figma')
  })
})

describe('conformVideo', () => {
  it('takes an id or a pasted YouTube link, and keeps the last video for anything else', () => {
    assert.equal(conformVideo({ youtubeId: 'https://www.youtube.com/watch?v=Dblsoyhxar8&t=3' }).youtubeId, 'Dblsoyhxar8')
    assert.equal(conformVideo({ youtubeId: 'https://youtu.be/eLkV26Yh320' }).youtubeId, 'eLkV26Yh320')
    assert.equal(conformVideo({ youtubeId: ' Q-BfZU7NJ4w ' }).youtubeId, 'Q-BfZU7NJ4w')
    assert.equal(conformVideo({ youtubeId: 'https://vimeo.com/123' }).youtubeId, 'waZEXjqYRxM')
    assert.equal(conformVideo({ youtubeId: '' }).youtubeId, 'waZEXjqYRxM')
  })
  it('falls back on an empty heading or title', () => {
    const v = conformVideo({ heading: '', title: '' })
    assert.equal(v.heading, 'Shipping Container Rent-to-Own Frequently Asked Questions')
    assert.match(v.title, /Rent-to-Own Process Explained/)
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
