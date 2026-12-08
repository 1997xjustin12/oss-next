// The national GBP page (/get): the GBP template with no single location.
// What it leaves out (map, local listing, sitemap entry) and what a record
// cannot change about it.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { findNativePageById } from '@/config/pages'
import { GBP_PAGES } from '@/lib/data/gbpPages'
import { gbpJsonLd, gbpPageLabel, gbpSeoDefaults, requireGbpPage } from '@/lib/gbp'
import { gbpContentKeys, gbpSeoPageModel, pickKeys } from '@/lib/gbpAdmin'
import { conformGbpPage, optionalMapsEmbedUrl } from '@/lib/gbpValidate'

const national = requireGbpPage('get')
const city = GBP_PAGES[0]

type Node = Record<string, unknown>
const nodes = (page: typeof national) => (gbpJsonLd(page)['@graph'] as Node[])

describe('the national page record', () => {
  it('has no location, no map and the main line', () => {
    assert.equal(national.location, null)
    assert.equal(national.mapEmbedUrl, '')
    assert.equal(national.youtubeId, '_eezA15UXHM', 'WordPress’s video beside the FAQ')
    assert.equal(national.contact.phoneE164, '+18886674834')
    assert.equal(national.seo.noindex, true)
  })

  it('a record can neither give it a city nor take a city page’s away', () => {
    const location = { city: 'Austin', stateCode: 'TX', stateName: 'Texas' }
    assert.equal(conformGbpPage({ location }, national).location, null)
    assert.deepEqual(conformGbpPage({ location: null }, city).location, city.location)
  })

  it('accepts an empty map, still only a Google Maps embed otherwise', () => {
    assert.equal(optionalMapsEmbedUrl(''), '')
    assert.equal(optionalMapsEmbedUrl('https://evil.example/frame'), undefined)
    assert.equal(conformGbpPage({ mapEmbedUrl: '' }, city).mapEmbedUrl, '')
  })
})

describe('its head and structured data', () => {
  it('is noindex, follow; a city page sets no robots', () => {
    assert.deepEqual(gbpSeoDefaults(national).robots, { index: false, follow: true })
    assert.equal(gbpSeoDefaults(city).robots, undefined)
    assert.equal(gbpSeoDefaults(national).canonical, 'https://onsitestorage.com/get')
  })

  it('has no SelfStorage listing; a city page has one', () => {
    assert.ok(!nodes(national).some((node) => node['@type'] === 'SelfStorage'))
    assert.ok(nodes(city).some((node) => node['@type'] === 'SelfStorage'))
  })

  it('names itself in the breadcrumb and the admin without a city', () => {
    const crumbs = nodes(national).find((node) => node['@type'] === 'BreadcrumbList')?.itemListElement as Node[]
    assert.equal(crumbs.at(-1)?.name, 'Shipping Containers For Sale')
    assert.equal(gbpPageLabel(national), 'Nationwide')
    assert.ok(!gbpContentKeys(national).includes('location'))
    assert.ok(gbpContentKeys(city).includes('location'))
  })

  it('is in the Page Configurator, marked not indexable', () => {
    assert.deepEqual(findNativePageById('get'), { id: 'get', path: '/get', label: 'GBP — Nationwide', group: 'Locations', indexable: false })
    assert.equal(findNativePageById(city.slug)?.indexable, true)
  })
})

describe('its admin screens', () => {
  it('content and SEO forms save back unchanged (what the save actions validate)', () => {
    const content = pickKeys(national, gbpContentKeys(national))
    assert.deepEqual(conformGbpPage({ ...national, ...structuredClone(content) }, national), national)
    const seo = gbpSeoPageModel(national)
    assert.deepEqual(Object.keys(seo).sort(), ['listing', 'seo'], 'no pin, areas or business details to edit')
    const saved = conformGbpPage({ ...national, ...structuredClone(seo) }, national)
    assert.equal(saved.seo.noindex, true)
    assert.equal(saved.location, null)
  })

  it('unticking noindex is stored as false', () => {
    const saved = conformGbpPage({ ...national, seo: { ...national.seo, noindex: false } }, national)
    assert.equal(saved.seo.noindex, false)
    assert.equal(gbpSeoDefaults(saved).robots, undefined)
  })
})

describe('telHrefFor (the Landing footer’s own phone)', () => {
  it('dials the digits of a number as typed', async () => {
    const { telHrefFor } = await import('@/lib/gbp')
    assert.equal(telHrefFor('(888) 977-9085'), 'tel:+18889779085')
    assert.equal(telHrefFor('+1 888-977-9085'), 'tel:+18889779085')
  })
})

describe('the /get policy pages', () => {
  it('live under /get with the trailing slash', async () => {
    const { GET_POLICY_PATH } = await import('@/config/routes')
    assert.deepEqual([GET_POLICY_PATH('privacy'), GET_POLICY_PATH('terms'), GET_POLICY_PATH('shipping')], ['/get/privacy-policy/', '/get/terms-and-conditions/', '/get/shipping-policy/'])
  })

  it('anchors the refunds paragraph of the terms, once, and leaves other markup alone', async () => {
    const { withRefundAnchor } = await import('@/lib/gbp')
    const html = '<p class="a">7. Delivery:</p><p class="b"><span><b>8. Refunds and Returns:</b></span></p><p>Refunds and Returns: again</p>'
    const out = withRefundAnchor(html)
    assert.equal((out.match(/id="refund-policy"/g) ?? []).length, 1)
    assert.match(out, /<p class="a">7\. Delivery:<\/p><p id="refund-policy" style="scroll-margin-top:96px" class="b">/)
    assert.equal(withRefundAnchor('<p>No such section</p>'), '<p>No such section</p>')
    assert.equal(withRefundAnchor('<p id="x">Refunds and Returns:</p>'), '<p id="x">Refunds and Returns:</p>')
  })
})

describe('addresses under /get that are not its pages', () => {
  it('go to /get/; /get, its pages and other paths are left alone', async () => {
    const { getUnknownChildTarget } = await import('@/config/routes')
    for (const path of ['/get/cart/', '/get/sale-shipping-containers', '/get/privacy-policy/extra/', '/get/nope'])
      assert.equal(getUnknownChildTarget(path), '/get/', path)
    for (const path of ['/get', '/get/', '/get/privacy-policy/', '/get/terms-and-conditions', '/get/shipping-policy/', '/cart/', '/getaway/'])
      assert.equal(getUnknownChildTarget(path), null, path)
  })
})
