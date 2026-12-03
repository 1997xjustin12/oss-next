// The /all-city/[slug] pages: the imported seed, the depot table, the template
// wording and each state's lists, checked against what WordPress showed
// (counted on the live pages 2026-11-13; docs/reference/all-city-pages.md).
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { ALL_CITY_FLAGS, allSeedPages, decodeRow, getSeedPage, seedSlugs } = await import('@/lib/allCitySeed')
const { accentCityInHeading, allCityDepotParts, allCityVars, buildAllCityLists, isListable, resolveAllCitySections, templatePlainText, withoutPage } = await import('@/lib/allCityPage')
const { WP_REDIRECTS } = await import('@/config/wpHiddenPages')
const { ALL_CITY_DEPOTS } = await import('@/lib/data/allCityDepots')
const { ALL_CITY_TEMPLATE_DEFAULT } = await import('@/lib/data/allCityTemplate')
const { LOCATION_PAGE_SLUGS } = await import('@/lib/data/locationPageSlugs')
const { getLocationPageSeed } = await import('@/lib/data/locationPages')
const { isDepotFeaturedKey } = await import('@/services/search.service')
const { isNativePath, ROUTES } = await import('@/config/routes')

describe('decodeRow', () => {
  const tables = { titleEndings: ['Best Prices'], descriptionTails: ['Call us now!'] }

  it('rebuilds a compressed title and description', () => {
    const page = decodeRow(['a-b', 'B', 'Storage B', 0, ['Storage b', 0], 'miami-fl', ALL_CITY_FLAGS.popular], tables)
    assert.equal(page.seo.title, 'Storage B | Best Prices')
    assert.equal(page.seo.description, 'Storage b. Call us now!')
    assert.equal(page.variant, 'city')
    assert.equal(page.state, 'FL')
    assert.deepEqual(page.lists, { popular: true, viewAll: false })
  })

  it('keeps whole values, the depot-city flag, the keyword and a state override', () => {
    const flags = ALL_CITY_FLAGS.depotCity | ALL_CITY_FLAGS.noindex | ALL_CITY_FLAGS.viewAll
    const page = decodeRow(['x', 'X', 'X', 'Own title', 'Own description', 'baltimore-md', flags, 'Keyword X', 'IL'], tables)
    assert.equal(page.seo.title, 'Own title')
    assert.equal(page.seo.description, 'Own description')
    assert.equal(page.variant, 'depotCity')
    assert.equal(page.seo.noindex, true)
    assert.equal(page.keywordHeading, 'Keyword X')
    assert.equal(page.state, 'IL')
  })
})

describe('the seed', () => {
  const pages = allSeedPages()

  it('has every WordPress page that has a template, once', () => {
    // 8,541 posts, less the two with no tags (no template on WordPress), plus Williston, ND.
    assert.equal(pages.length, 8540)
    assert.equal(new Set(seedSlugs()).size, pages.length)
  })

  it('decodes every row to a complete page on a defined depot', () => {
    for (const page of pages) {
      // A description may be empty: five Georgia pages have none on WordPress (the
      // issues report lists them, for the configurator).
      assert.ok(page.city && page.h1 && page.seo.title, page.slug)
      assert.ok(!/undefined/.test(page.seo.title + page.seo.description), page.slug)
      assert.ok(ALL_CITY_DEPOTS[page.depotKey], `${page.slug}: depot ${page.depotKey}`)
      assert.ok(page.state, `${page.slug}: no state`)
      if (page.variant === 'depotCity') assert.ok(page.keywordHeading, `${page.slug}: no keyword heading`)
    }
  })

  it('has the 23 depot-city pages and the 16 noindex pages', () => {
    assert.equal(pages.filter((p) => p.variant === 'depotCity').length, 23)
    assert.equal(pages.filter((p) => p.seo.noindex).length, 16)
  })

  it('matches the four pages migrated first', () => {
    const cocoa = getSeedPage('storage-units-cocoa-beach-fl')!
    assert.equal(cocoa.city, 'Cocoa Beach')
    assert.equal(cocoa.h1, 'Storage Units Cocoa Beach FL')
    assert.equal(cocoa.seo.title, 'Storage Units Cocoa Beach FL | Lowest Price Shipping Containers')
    assert.equal(
      cocoa.seo.description,
      'Storage units Cocoa Beach FL. Lowest price guaranteed. Sturdy and reliable containers. Huge range of sizes and grades. Call us now!',
    )
    assert.equal(cocoa.depotKey, 'miami-fl')
    assert.equal(getSeedPage('abbeville-storage-unit')!.h1, 'Abbeville Storage Unit')
    assert.equal(getSeedPage('abbott-shipping-containers')!.seo.title, 'Abbott Shipping Containers | Best Prices & Fast Delivery')
    assert.equal(getSeedPage('acme-storage-container')!.depotKey, 'detroit-mi')
  })

  it('has the added Williston page in North Dakota, where its old URL redirects', () => {
    const page = getSeedPage('storage-units-in-williston-nd')!
    assert.deepEqual([page.city, page.state, page.depotKey], ['Williston', 'ND', 'minneapolis-mn'])
    assert.equal(WP_REDIRECTS.find((r) => r.source === '/williston-storage-units')?.destination, `/all-city/${page.slug}`)
  })
})

describe('the depots', () => {
  it('lists the same keys as the import script', () => {
    const script = readFileSync(new URL('../../scripts/archive-all-city-pages.mjs', import.meta.url), 'utf8')
    const block = script.match(/const DEPOT_KEYS = new Set\(\[([\s\S]*?)\]\)/)?.[1] ?? ''
    assert.deepEqual([...block.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]).sort(), Object.keys(ALL_CITY_DEPOTS).sort())
  })

  it('each has a native location page, with the depot id its deliveries are filed under', () => {
    for (const depot of Object.values(ALL_CITY_DEPOTS)) {
      assert.ok(LOCATION_PAGE_SLUGS.includes(depot.locationSlug), `${depot.key}: ${depot.locationSlug}`)
      assert.equal(typeof getLocationPageSeed(depot.locationSlug)?.depotId, 'number', depot.key)
    }
  })

  it('the template’s container cards each name a known listing', () => {
    const cards = ALL_CITY_TEMPLATE_DEFAULT.sections.products.cards
    assert.equal(cards.length, 4)
    for (const card of cards) assert.ok(isDepotFeaturedKey(card.spec), card.spec)
  })
})

describe('the lists, against WordPress', () => {
  const seed = allSeedPages()
  const getAllCityLists = async (state: Parameters<typeof buildAllCityLists>[1], slug: string) => withoutPage(buildAllCityLists(seed, state), slug)

  it('Cocoa Beach: 20 popular, 492 in Florida’s view-all, itself left out', async () => {
    const lists = await getAllCityLists('FL', 'storage-units-cocoa-beach-fl')
    assert.equal(lists.popular.length, 20)
    assert.equal(lists.popular[0].city, 'Boca Raton')
    assert.equal(lists.viewAll.length, 492)
  })

  it('Abbott 17 / 1,436 (Texas), Abbeville 20 / 608 (Georgia), Acme 20 / 861 (Michigan)', async () => {
    assert.deepEqual(
      [await getAllCityLists('TX', 'abbott-shipping-containers'), await getAllCityLists('GA', 'abbeville-storage-unit'), await getAllCityLists('MI', 'acme-storage-container')].map(
        (l) => [l.popular.length, l.viewAll.length],
      ),
      [
        [17, 1436],
        [20, 608],
        [20, 861],
      ],
    )
  })

  it('a popular city is left out of its own list', async () => {
    const lists = await getAllCityLists('FL', 'storage-units-boca-raton')
    assert.equal(lists.popular.length, 19)
  })

  it('hidden and redirected pages leave the lists', () => {
    assert.equal(isListable({ hidden: true }), false)
    assert.equal(isListable({ redirectTo: 'x' }), false)
    assert.equal(isListable({}), true)
  })
})

describe('the template', () => {
  const cocoa = getSeedPage('storage-units-cocoa-beach-fl')!

  it('fills every placeholder in the sections but those filled later', () => {
    // {phone}: the renderer's call link. {buy} {rent} {rto}: the tabs, with the depot's prices. {place}: each delivery card.
    const later = new Set(['{phone}', '{buy}', '{rent}', '{rto}', '{place}'])
    const facts = { depot: 'Miami, FL', depotPage: '/where-to-buy-shipping-containers/miami-fl', usedFrom: 1149 }
    for (const variant of ['city', 'depotCity'] as const) {
      const s = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, { ...cocoa, variant, keywordHeading: 'Cargo Containers Cocoa Beach' }, facts)
      const left = JSON.stringify(s).match(/\{(\w+)\}/g) ?? []
      assert.deepEqual([...new Set(left)].filter((p) => !later.has(p)), [], variant)
    }
  })

  it('writes the city and state into the wording', () => {
    assert.deepEqual(allCityVars(cocoa), { city: 'Cocoa Beach', CITY: 'COCOA BEACH', state: 'Florida', ST: 'FL' })
    const s = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, cocoa, { depot: 'Miami, FL', depotPage: '/where-to-buy-shipping-containers/miami-fl', usedFrom: 1149 })
    assert.equal(s.popular.viewAllLabel, 'View all cities in Florida')
  })

  it('takes the depot-city variant’s banner where the depot has one', () => {
    const houston = ALL_CITY_DEPOTS['houston-tx']
    assert.deepEqual(allCityDepotParts(houston, { variant: 'depotCity' }).banner, houston.depotCityBanner ?? houston.banner)
    assert.deepEqual(allCityDepotParts(houston, { variant: 'city' }).banner, houston.banner)
  })
})

describe('redesigned sections (breadcrumbs, hero)', () => {
  const cocoa = getSeedPage('storage-units-cocoa-beach-fl')!
  it('accents the city (and the state after it) in the page’s own h1', () => {
    assert.equal(accentCityInHeading('Storage Units Adrian MI', { city: 'Adrian', state: 'MI' }), 'Storage Units [[Adrian MI]]')
    assert.equal(accentCityInHeading('Shipping Containers Oldtown Maryland', { city: 'Oldtown', state: 'MD' }), 'Shipping Containers [[Oldtown Maryland]]')
    assert.equal(accentCityInHeading('Abbeville Storage Unit', { city: 'Abbeville', state: 'GA' }), '[[Abbeville]] Storage Unit')
    assert.equal(accentCityInHeading('Detroit', { city: 'Detroit', state: 'MI' }), '[[Detroit]]')
    assert.equal(accentCityInHeading('Cheap Storage Near Me', { city: 'Adrian', state: 'MI' }), 'Cheap Storage Near Me')
  })

  it('fills the hero: the page’s h1, its depot, the price, the depot count', () => {
    const s = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, cocoa, { depot: 'Tampa, FL', depotPage: '/where-to-buy-shipping-containers/tampa-fl', usedFrom: 1250 })
    assert.equal(s.hero.heading, accentCityInHeading(cocoa.h1, cocoa))
    assert.ok(s.hero.body.includes('Ships from our [[Tampa, FL]] depot'))
    assert.equal(s.hero.stats[0].value, '$1,250')
    assert.equal(s.hero.stats[2].value, '1 Depot')
    assert.deepEqual(s.breadcrumbs, { home: 'Home', state: 'Florida', city: 'Cocoa Beach' })
  })

  it('fills the container section: the city linked to its depot’s page', () => {
    const s = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, cocoa, { depot: 'Miami, FL', depotPage: '/where-to-buy-shipping-containers/miami-fl', usedFrom: 1149 })
    assert.equal(s.products.heading, 'Find The Right Shipping Container In [Cocoa Beach, FL](/where-to-buy-shipping-containers/miami-fl)')
  })

  it('a depot-city page keeps its keyword heading over the container section', () => {
    const houston = { ...cocoa, city: 'Houston', state: 'TX' as const, variant: 'depotCity' as const, keywordHeading: 'Cargo Containers Houston TX' }
    const facts = { depot: 'Houston, TX', depotPage: '/where-to-buy-shipping-containers/houston-tx', usedFrom: 1074 }
    assert.equal(resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, houston, facts).products.heading, 'Cargo Containers [[Houston TX]]')
    // No keyword heading: the ordinary heading.
    assert.match(resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, { ...houston, keywordHeading: undefined }, facts).products.heading, /^Find The Right/)
  })

  it('How It Works: its city goes to the depot’s page, its button to the listing at that depot', () => {
    const s = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, cocoa, { depot: 'Miami, FL', depotPage: '/where-to-buy-shipping-containers/miami-fl', usedFrom: 1149 })
    assert.equal(s.howItWorks.buttonHref, '/sale-shipping-containers?location=Miami%2C+FL')
    assert.ok(s.howItWorks.subtitle.includes('[Cocoa Beach, FL](/where-to-buy-shipping-containers/miami-fl)'))
    assert.equal(s.howItWorks.steps.length, 4)
  })

  it('The On-Site Storage Difference names the city and links the page’s depot', () => {
    const s = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, cocoa, { depot: 'Miami, FL', depotPage: '/where-to-buy-shipping-containers/miami-fl', usedFrom: 1149 })
    assert.equal(s.difference.heading, 'The On-Site Storage Difference in [[Cocoa Beach, FL]]')
    assert.equal(s.difference.points[1].title, 'Nearby Depots Serving [[Cocoa Beach, FL]]')
    assert.equal(s.difference.points[1].desc, 'Shipping from [Miami, FL](/where-to-buy-shipping-containers/miami-fl) keeps mileage and delivery costs down.')
  })

  it('Popular Cities names the city, its depot area and its state', () => {
    const s = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, cocoa, { depot: 'Miami, FL', depotPage: '/where-to-buy-shipping-containers/miami-fl', usedFrom: 1149 })
    assert.equal(s.popular.heading, 'Popular Cities in [[Cocoa Beach, FL]]')
    assert.ok(s.popular.body.startsWith('We deliver shipping containers throughout the Miami, FL area and across Florida.'))
    assert.ok(s.popular.body.includes('](/all-city)'))
  })

  it('FAQ: fills the city and the depot’s prices; leaves out a question whose price is missing', () => {
    const facts = { depot: 'Miami, FL', depotPage: '/where-to-buy-shipping-containers/miami-fl', usedFrom: 1149, rentFrom: '$95', rtoFrom: '$56.77' }
    const full = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, cocoa, facts).faq.items
    assert.equal(full.length, 5)
    assert.equal(full[0].question, 'How much does a shipping container cost in Cocoa Beach, FL?')
    assert.ok(full[0].answer.startsWith('Used shipping containers in Cocoa Beach start at $1,149.'))
    assert.ok(full[3].answer.includes('Rentals start at $95 a month') && full[3].answer.includes('Rent-to-own starts at $56.77 a month'))
    const noRent = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, cocoa, { ...facts, rentFrom: null }).faq.items
    assert.equal(noRent.length, 4)
    // Nothing left unfilled but {phone}, which the page renders as the call link.
    assert.ok(noRent.every((item) => !item.answer.replaceAll('{phone}', '').includes('{')))
  })

  it('templatePlainText: structured data gets plain words and the number', () => {
    assert.equal(templatePlainText('Call {phone} or see [our guide](/guide), [[today]].\n\nThanks', '(888) 977-9085'), 'Call (888) 977-9085 or see our guide, today. Thanks')
  })

  it('leaves out a figure that quotes {price} when the depot has none', () => {
    const s = resolveAllCitySections(ALL_CITY_TEMPLATE_DEFAULT, cocoa, { depot: 'Tampa, FL', depotPage: '/where-to-buy-shipping-containers/tampa-fl', usedFrom: null })
    assert.equal(s.hero.stats.length, ALL_CITY_TEMPLATE_DEFAULT.sections.hero.stats.length - 1)
    assert.ok(s.hero.stats.every((stat) => !stat.value.includes('{') && !stat.label.includes('{')))
  })
})

describe('routing', () => {
  it('claims every /all-city/ path as native', () => {
    assert.equal(isNativePath(ROUTES.ALL_CITY('storage-units-cocoa-beach-fl')), true)
    assert.equal(isNativePath(ROUTES.ALL_CITY('any-city-at-all')), true)
  })
})
