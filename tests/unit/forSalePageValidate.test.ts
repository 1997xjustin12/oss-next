// The for-sale page's template check (lib/forSalePageValidate.ts): a stored
// record that is old, partial or hand-edited still renders, each bad field
// falling back, sections known and once each, in the saved order; the top bar
// is never empty.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { FOR_SALE_CHECKS_DEFAULT, FOR_SALE_HERO_DEFAULT, FOR_SALE_PAGE_DEFAULT, FOR_SALE_SECTION_ORDER, FOR_SALE_TOP_BAR_DEFAULT } = await import('@/lib/data/forSalePageTemplate')
const { conformFaq, conformStates, conformAccessories, conformCards, conformForSalePage, conformHowToBuy, conformQuote, conformSizes, conformSpecials, forSalePropsOf } = await import('@/lib/forSalePageValidate')
const { FOR_SALE_FAQS, forSaleFaqs } = await import('@/lib/data/forSaleContent')

const types = (t: { sections: { type: string }[] }) => t.sections.map((s) => s.type)

describe('conformForSalePage', () => {
  it('no record: the code’s template, every section shown, in the design’s order', () => {
    const out = conformForSalePage(undefined)
    assert.deepEqual(out, FOR_SALE_PAGE_DEFAULT)
    assert.deepEqual(types(out), [...FOR_SALE_SECTION_ORDER])
    assert.deepEqual(types(out).slice(0, 15), ['hero', 'checks', 'configurator', 'specials', 'howToBuy', 'quote', 'sizes', 'conditions', 'types', 'accessories', 'reviews', 'states', 'trustedBy', 'video', 'faq'])
    assert.ok(out.sections.every((s) => s.props !== undefined))
    assert.ok(out.sections.every((s) => s.enabled))
    assert.equal(out.sections.length, 15)
  })

  it('the design’s defaults: the top bar, the hero and the strip', () => {
    assert.equal(FOR_SALE_TOP_BAR_DEFAULT.text, 'Own A Shipping Container For As Low As $999')
    const hero = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'hero')
    assert.equal(hero.heading, 'Shipping Containers [[For Sale]]')
    assert.equal(hero.ribbon.text, 'For as low as $999')
    assert.match(hero.subheading, /needs, enter your ZIP code/)
    assert.deepEqual(forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'checks').items, ['Transparent pricing.', 'Huge selection.', 'Fast local delivery.', 'No hidden fees.'])
  })

  it('keeps the saved order and visibility; a missing section goes in after the one before it, shown', () => {
    const out = conformForSalePage({
      sections: [
        { type: 'faq', enabled: false },
        { type: 'hero', enabled: true },
        { type: 'checks', enabled: true },
      ],
    })
    assert.equal(types(out)[0], 'faq')
    assert.equal(out.sections[0].enabled, false)
    // `configurator` follows `checks` in the code's order, so it goes in after it.
    assert.equal(types(out)[types(out).indexOf('checks') + 1], 'configurator')
    assert.equal(out.sections.length, 15)
  })

  it('drops unknown and repeated sections; bad settings fall back field by field; the removed old sections are dropped', () => {
    const out = conformForSalePage({
      sections: [
        { type: 'hero', enabled: true, props: { heading: '', overlay: 500, align: 'sideways', ribbon: { show: false } } },
        { type: 'hero', enabled: false },
        { type: 'nope', enabled: true },
        { type: 'intro', enabled: true, props: { x: 1 } },
      ],
      topBar: { text: '', background: 'yellow', textColor: '#000000' },
    })
    assert.equal(types(out).filter((t) => t === 'hero').length, 1)
    assert.ok(!types(out).includes('nope' as never))
    const hero = forSalePropsOf(out, 'hero')
    assert.equal(hero.heading, FOR_SALE_HERO_DEFAULT.heading)
    assert.equal(hero.overlay, 90)
    assert.equal(hero.align, FOR_SALE_HERO_DEFAULT.align)
    assert.equal(hero.ribbon.show, false)
    assert.ok(!types(out).includes('intro' as never))
    // The bar is never empty; a bad colour falls back.
    assert.equal(out.topBar.text, FOR_SALE_TOP_BAR_DEFAULT.text)
    assert.equal(out.topBar.background, FOR_SALE_TOP_BAR_DEFAULT.background)
    assert.equal(out.topBar.textColor, '#000000')
    assert.deepEqual(forSalePropsOf(out, 'checks'), FOR_SALE_CHECKS_DEFAULT)
  })

  it('the configurator: the design’s option buttons unless the admin picks the product page’s; anything else falls back', () => {
    assert.equal(forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'configurator').optionStyle, 'figma')
    const pdp = conformForSalePage({ sections: [{ type: 'configurator', enabled: true, props: { optionStyle: 'pdp' } }] })
    assert.equal(forSalePropsOf(pdp, 'configurator').optionStyle, 'pdp')
    const bad = conformForSalePage({ sections: [{ type: 'configurator', enabled: true, props: { optionStyle: 'neon' } }] })
    assert.equal(forSalePropsOf(bad, 'configurator').optionStyle, 'figma')
  })

  it('the specials banner: the design’s words; bad fields fall back; a removed photo stays removed; an empty button label hides it', () => {
    const d = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'specials')
    assert.equal(d.badge.text, 'Onsite Specials')
    assert.equal(d.heading, 'Cheaper Prices [[Than What We Advertise!]]')
    assert.equal(d.cta.href, 'tel:+18889779085')
    assert.equal(d.image, null)
    const out = conformSpecials({
      image: { src: 'javascript:alert(1)' },
      textSide: 'middle',
      glowStrength: 400,
      heading: '',
      cta: { label: '', href: 'javascript:x' },
      band: { show: false, background: 'black', note: '' },
    })
    assert.equal(out.image, null)
    assert.equal(out.textSide, 'right')
    assert.equal(out.glowStrength, 100)
    assert.equal(out.heading, d.heading)
    assert.equal(out.cta.label, '')
    assert.equal(out.cta.href, d.cta.href)
    assert.equal(out.band.show, false)
    assert.equal(out.band.background, d.band.background)
    assert.equal(out.band.note, '')
    const kept = conformSpecials({ image: { src: '/images/x.webp', alt: 'Containers', width: 1600, height: 800 } })
    assert.deepEqual(kept.image, { src: '/images/x.webp', alt: 'Containers', width: 1600, height: 800 })
  })

  it('how to buy: the four steps, the accent words, the button; bad fields fall back; an empty label hides the button', () => {
    const d = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'howToBuy')
    assert.equal(d.heading, 'How To Buy Shipping Containers In [[4 Easy Steps]]')
    assert.deepEqual(d.steps.map((s) => s.title), ['Browse Our Inventory', 'Request a Quote', 'Consultation', 'Delivery'])
    assert.equal(d.highlightFirst, false)
    assert.equal(d.cta.href, '/complete-shipping-container-delivery-guide/')
    const out = conformHowToBuy({ steps: [{ title: 'Only one' }], cta: { label: '', href: 'javascript:x' }, buttonColor: 'red' })
    assert.equal(out.steps.length, 4)
    assert.equal(out.cta.label, '')
    assert.equal(out.cta.href, d.cta.href)
    assert.equal(out.buttonColor, d.buttonColor)
  })

  it('the quote section: the design’s words; bad fields fall back', () => {
    const d = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'quote')
    assert.equal(d.title, 'Get A Free [[Container]] Quote')
    assert.equal(d.heading, 'Your container, at the right price.')
    assert.equal(d.points.length, 5)
    const out = conformQuote({ title: '', titleColor: 'red', heading: 'Price it', points: ['One'] })
    assert.equal(out.title, d.title)
    assert.equal(out.titleColor, d.titleColor)
    assert.equal(out.heading, 'Price it')
    assert.deepEqual(out.points, ['One'])
  })

  it('the size table: the design’s words; bad fields fall back; an empty link label hides it', () => {
    const d = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'sizes')
    assert.equal(d.heading, 'Find The Right Container [[Size For You]]')
    assert.equal(d.labels.price.note, '({location} Depot)')
    assert.equal(d.highCube40.exterior, `40' long × 8' wide × 9'6" tall`)
    assert.equal(d.standard20.uses.length, 4)
    const out = conformSizes({ heading: '', standard40: { label: '', uses: [] }, readMore: { label: '', href: 'javascript:x' }, shadeColor: 'grey' })
    assert.equal(out.heading, d.heading)
    assert.equal(out.standard40.label, d.standard40.label)
    assert.deepEqual(out.standard40.uses, d.standard40.uses)
    assert.equal(out.readMore.label, '')
    assert.equal(out.readMore.href, d.readMore.href)
    assert.equal(out.shadeColor, d.shadeColor)
  })

  it('the condition cards: the design’s three, no links yet; a card gets a safe link or none; untitled cards dropped', () => {
    const d = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'conditions')
    assert.deepEqual(d.cards.map((c) => c.title), ['New (One-Trip)', 'Used', 'Refurbished'])
    assert.ok(d.cards.every((c) => c.href === '' && c.image === null))
    const out = conformCards({
      cards: [
        { title: 'New', href: '/new-containers/', image: { src: '/images/new.webp', alt: 'New', width: 1200, height: 800 } },
        { title: 'Used', href: 'javascript:alert(1)' },
        { title: '', href: '/x/' },
      ],
    })
    assert.equal(out.cards.length, 2)
    assert.equal(out.cards[0].href, '/new-containers/')
    assert.deepEqual(out.cards[0].image, { src: '/images/new.webp', alt: 'New', width: 1200, height: 800 })
    assert.equal(out.cards[1].href, '')
    assert.deepEqual(conformCards({ cards: [] }).cards, d.cards)
  })

  it('the types cards: the old page’s three links and photos, grey cards on white; a stored record without a card colour gets the base’s', () => {
    const d = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'types')
    assert.deepEqual(d.cards.map((c) => c.href), ['/dry-van-shipping-container/', '/reefer-refrigerated-container/', '/specialty-shipping-containers/'])
    assert.ok(d.cards.every((c) => c.image))
    assert.equal(d.cardColor, '#F4F4F4')
    assert.equal(forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'conditions').cardColor, '#FFFFFF')
    const out = conformForSalePage({ sections: [{ type: 'types', enabled: true, props: { heading: 'Types', cards: d.cards } }] })
    assert.equal(forSalePropsOf(out, 'types').cardColor, '#F4F4F4')
  })

  it('the accessory row: no products by default; ids kept in order, each once, at most four; anything else dropped', () => {
    const d = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'accessories')
    assert.deepEqual(d.products, [])
    assert.equal(d.cta.href, '/shipping-container-accessory-products/')
    const out = conformAccessories({ products: ['12', 12, ' 34 ', 'abc', '', '56', '78', '90'], productButtonLabel: '', cta: { label: 'All', href: 'javascript:x' } })
    assert.deepEqual(out.products, ['12', '34', '56', '78'])
    assert.equal(out.productButtonLabel, '')
    assert.equal(out.cta.label, 'All')
    assert.equal(out.cta.href, d.cta.href)
  })

  it('the reviews: the design’s heading; an empty one falls back; a saved one is kept', () => {
    assert.equal(forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'reviews').heading, 'Your Trusted Choice for Shipping Containers with [[1,000+ Happy Customers]]')
    const out = conformForSalePage({ sections: [{ type: 'reviews', enabled: true, props: { heading: '' } }, { type: 'faq', enabled: true, props: { heading: 'x' } }] })
    assert.equal(forSalePropsOf(out, 'reviews').heading, forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'reviews').heading)
    const kept = conformForSalePage({ sections: [{ type: 'reviews', enabled: true, props: { heading: 'Loved by [[builders]]' } }] })
    assert.equal(forSalePropsOf(kept, 'reviews').heading, 'Loved by [[builders]]')
  })

  it('the states band: the homepage’s words; the eyebrow and the line may be emptied, the heading falls back', () => {
    const d = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'states')
    assert.equal(d.heading, 'Delivering Across All 50 States')
    assert.match(d.text, /\{depots\}/)
    const out = conformStates({ eyebrow: '', heading: '', text: '' })
    assert.deepEqual(out, { eyebrow: '', heading: d.heading, text: '' })
    assert.deepEqual(conformStates(42), d)
  })

  it('the logo band and the video: the design’s words and the buying FAQ video; a pasted link becomes its id; a bad one falls back', () => {
    assert.equal(forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'trustedBy').heading, '[[Trusted By]] Organizations Like')
    const v = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'video')
    assert.equal(v.youtubeId, '_eezA15UXHM')
    const out = conformForSalePage({ sections: [{ type: 'video', enabled: true, props: { youtubeId: 'https://www.youtube.com/watch?v=waZEXjqYRxM' } }] })
    assert.equal(forSalePropsOf(out, 'video').youtubeId, 'waZEXjqYRxM')
    const bad = conformForSalePage({ sections: [{ type: 'video', enabled: true, props: { youtubeId: 'not a video' } }] })
    assert.equal(forSalePropsOf(bad, 'video').youtubeId, '_eezA15UXHM')
  })

  it('the FAQ: today’s six by default; a question missing either half is dropped; an empty list stays empty', () => {
    const d = forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'faq')
    assert.equal(d.items.length, 6)
    assert.equal(d.items[0].question, 'What is a shipping container?')
    const out = conformFaq({ items: [{ question: '  Q1 ', answer: 'A1\r\n\r\nA2' }, { question: 'Q2', answer: '' }, { question: '', answer: 'x' }, 'junk'] })
    assert.deepEqual(out.items, [{ question: 'Q1', answer: 'A1\n\nA2' }])
    assert.deepEqual(conformFaq({ items: [] }).items, [])
    assert.deepEqual(conformFaq(null), d)
  })

  it('the FAQ’s answers: a blank line starts a paragraph; the location pages keep today’s six', () => {
    const [faq] = forSaleFaqs([{ question: 'Q', answer: 'One\nline.\n\nTwo.' }])
    assert.deepEqual(faq.answer, [{ p: ['One line.'] }, { p: ['Two.'] }])
    assert.equal(FOR_SALE_FAQS.length, 6)
    assert.deepEqual(FOR_SALE_FAQS[1].answer, [{ p: [forSalePropsOf(FOR_SALE_PAGE_DEFAULT, 'faq').items[1].answer] }])
  })
})
