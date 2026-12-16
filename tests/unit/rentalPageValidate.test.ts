// The rental page's template check (lib/rentalPageValidate.ts): a stored
// record that is old, partial or hand-edited still renders, each bad field
// falling back, sections known and once each, in the saved order; the top bar
// is never empty, and its change is detected for the site-wide refresh.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { RENTAL_CHECKS_DEFAULT, RENTAL_HERO_DEFAULT, RENTAL_PAGE_DEFAULT, RENTAL_SECTION_ORDER, RENTAL_TOP_BAR_DEFAULT } = await import('@/lib/data/rentalPageTemplate')
const { conformClosing, conformOffer, conformRentalPage, conformRentalSteps, conformTopBar, rentalPropsOf, sameTopBar, MAX_TOP_BAR_TEXT } = await import('@/lib/rentalPageValidate')
const { RENTAL_OFFER_DEFAULT, RENTAL_STEPS_DEFAULT } = await import('@/lib/data/rentalPageTemplate')
const { conformSteps } = await import('@/lib/rtoPageValidate')
const { RTO_STEPS_DEFAULT } = await import('@/lib/data/rtoPageTemplate')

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
    assert.deepEqual(types(RENTAL_PAGE_DEFAULT).slice(0, 14), ['hero', 'checks', 'configurator', 'offer', 'steps', 'form', 'compare', 'selfStorage', 'reviews', 'featured', 'trustedBy', 'video', 'faq', 'closing'])
    // The 2026 design's sections only, all shown (the old page's were removed 2026-12-15).
    assert.equal(RENTAL_PAGE_DEFAULT.sections.length, 14)
    assert.ok(RENTAL_PAGE_DEFAULT.sections.every((s) => s.enabled))
    assert.equal(rentalPropsOf(RENTAL_PAGE_DEFAULT, 'form').points.length, 5)
    assert.equal(RENTAL_OFFER_DEFAULT.heading, 'YOUR FIRST MONTH IS ON US!')
    assert.equal(RENTAL_OFFER_DEFAULT.cta.href, 'tel:+18889779085')
    assert.equal(RENTAL_STEPS_DEFAULT.steps.length, 3)
    assert.equal(RENTAL_STEPS_DEFAULT.highlightFirst, false)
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
    const out = conformRentalPage({ sections: [{ type: 'hero', enabled: true, props: { heading: '', overlay: 500, align: 'sideways' } }, { type: 'faq', enabled: true, props: { x: 1 } }, { type: 'intro', enabled: true }] })
    const hero = rentalPropsOf(out, 'hero')
    assert.equal(hero.heading, RENTAL_HERO_DEFAULT.heading)
    assert.equal(hero.overlay, 90)
    assert.equal(hero.align, RENTAL_HERO_DEFAULT.align)
    assert.equal(out.sections.find((s) => s.type === 'faq')?.props, undefined)
    // A record saved before 2026-12-15 may name an old section: dropped.
    assert.equal(out.sections.some((s) => (s.type as string) === 'intro'), false)
    assert.deepEqual(rentalPropsOf(out, 'checks'), RENTAL_CHECKS_DEFAULT)
  })

  it('the configurator keeps a known option style only', () => {
    const pdp = conformRentalPage({ sections: [{ type: 'configurator', enabled: true, props: { optionStyle: 'pdp' } }] })
    assert.equal(rentalPropsOf(pdp, 'configurator').optionStyle, 'pdp')
    const bad = conformRentalPage({ sections: [{ type: 'configurator', enabled: true, props: { optionStyle: 'neon' } }] })
    assert.equal(rentalPropsOf(bad, 'configurator').optionStyle, 'figma')
  })

  it('trusted-by and video: the design’s defaults; a pasted YouTube link keeps its id, a bad one the default', () => {
    assert.equal(rentalPropsOf(RENTAL_PAGE_DEFAULT, 'trustedBy').heading, '[[Trusted By]] Organizations Like')
    assert.equal(rentalPropsOf(RENTAL_PAGE_DEFAULT, 'video').youtubeId, 'eLkV26Yh320')
    // A record saved before the video had settings: the defaults.
    const old = conformRentalPage({ sections: [{ type: 'video', enabled: true }] })
    assert.equal(rentalPropsOf(old, 'video').heading, 'Shipping Container Rentals Frequently Asked Questions')
    const pasted = conformRentalPage({ sections: [{ type: 'video', enabled: true, props: { youtubeId: 'https://www.youtube.com/watch?v=waZEXjqYRxM', heading: '' } }] })
    assert.equal(rentalPropsOf(pasted, 'video').youtubeId, 'waZEXjqYRxM')
    assert.equal(rentalPropsOf(pasted, 'video').heading, 'Shipping Container Rentals Frequently Asked Questions')
    const bad = conformRentalPage({ sections: [{ type: 'video', enabled: true, props: { youtubeId: 'not a video' } }] })
    assert.equal(rentalPropsOf(bad, 'video').youtubeId, 'eLkV26Yh320')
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

describe('RENTAL_CONFIGURATOR', () => {
  it('rental products, the rental terms (12 first), the RTO page’s spec boxes', async () => {
    const { RENTAL_CONFIGURATOR } = await import('@/lib/data/rentalContent')
    const { RTO_CONFIGURATOR } = await import('@/lib/data/rentToOwnContent')
    assert.equal(RENTAL_CONFIGURATOR.paymentType, 'rental')
    const groups = RENTAL_CONFIGURATOR.groups.map((g) => g.key)
    assert.deepEqual(groups, ['size', 'condition', 'grade', 'term'])
    assert.deepEqual(RENTAL_CONFIGURATOR.groups[3].options.map((o) => o.value), ['12', '6', '3'])
    assert.deepEqual(RENTAL_CONFIGURATOR.groups.slice(0, 3), RTO_CONFIGURATOR.groups.slice(0, 3))
    assert.equal(RENTAL_CONFIGURATOR.defaults.term, '12')
    assert.equal(RENTAL_CONFIGURATOR.leadTerm, '12')
  })
})

describe('offer and steps', () => {
  it('the offer keeps safe links only, never an empty heading', () => {
    const out = conformOffer({ heading: '', subheading: '', cta: { label: 'Go', href: 'javascript:alert(1)' }, background: '#000000' })
    assert.equal(out.heading, RENTAL_OFFER_DEFAULT.heading)
    assert.equal(out.subheading, '')
    assert.equal(out.cta.href, RENTAL_OFFER_DEFAULT.cta.href)
    assert.equal(out.cta.label, 'Go')
    assert.equal(out.background, '#000000')
    assert.equal(conformOffer({ cta: { label: 'Configure', href: '#rental-configurator' } }).cta.href, '#rental-configurator')
  })

  it('the steps check as the RTO page’s, plus the ZIP box', () => {
    const out = conformRentalSteps({ steps: [{ title: 'Only one' }], highlightFirst: true, zip: { show: false, placeholder: '', buttonLabel: 'Go' } })
    assert.deepEqual(out.steps, RENTAL_STEPS_DEFAULT.steps)
    assert.equal(out.highlightFirst, true)
    assert.deepEqual(out.zip, { show: false, placeholder: RENTAL_STEPS_DEFAULT.zip.placeholder, buttonLabel: 'Go' })
    assert.deepEqual(conformRentalSteps(undefined), RENTAL_STEPS_DEFAULT)
  })

  it('an RTO record saved before the first-circle switch keeps the red first circle', () => {
    const old: Partial<typeof RTO_STEPS_DEFAULT> = { ...RTO_STEPS_DEFAULT }
    delete old.highlightFirst
    assert.equal(conformSteps(old, { ...RTO_STEPS_DEFAULT, highlightFirst: undefined as unknown as boolean }).highlightFirst, true)
    assert.equal(conformSteps(old).highlightFirst, true)
  })
})

describe('form panel', () => {
  it('checks the words as the RTO panel’s, with this page’s defaults', () => {
    const out = conformRentalPage({ sections: [{ type: 'form', enabled: true, props: { heading: '', points: [], background: 'dark' } }] })
    const form = rentalPropsOf(out, 'form')
    assert.equal(form.heading, 'Rent the space you need, delivered to your home/site.')
    assert.deepEqual(form.points, [])
    assert.equal(form.background, '#2B2B2B')
  })

  it('closing banner: the design’s defaults; an empty button label hides it, a bad link or photo falls back', () => {
    const closing = rentalPropsOf(RENTAL_PAGE_DEFAULT, 'closing')
    assert.equal(closing.heading, 'Ready to lock in your low monthly payment?')
    assert.deepEqual(closing.cta, { label: 'See my monthly payment', href: '#rental-configurator' })
    assert.equal(closing.image, null)
    // A record saved before the banner existed: it goes in after the FAQ, shown.
    const old = conformRentalPage({ sections: [{ type: 'faq', enabled: true }, { type: 'hero', enabled: true }] })
    assert.equal(types(old)[types(old).indexOf('faq') + 1], 'closing')
    const out = conformClosing({
      heading: '',
      cta: { label: '', href: 'javascript:alert(1)' },
      image: { src: 'https://evil.example/x.png', alt: 'x' },
      background: 'grey',
    })
    assert.equal(out.heading, closing.heading)
    assert.deepEqual(out.cta, { label: '', href: '#rental-configurator' })
    assert.equal(out.image, null)
    assert.equal(out.background, '#F2F2F2')
    const pic = conformClosing({ image: { src: '/images/team.png', alt: '', width: 500, height: 640 } })
    assert.deepEqual(pic.image, { src: '/images/team.png', alt: '', width: 500, height: 640 })
    // Photo heights: whole px within range; out of range is clamped, junk falls back.
    assert.deepEqual(closing.imageHeight, { desktop: 180, tablet: 170 })
    assert.deepEqual(conformClosing({ imageHeight: { desktop: 999, tablet: '140.6' } }).imageHeight, { desktop: 320, tablet: 141 })
    assert.deepEqual(conformClosing({ imageHeight: { desktop: 'tall', tablet: 10 } }).imageHeight, { desktop: 180, tablet: 100 })
  })
})
