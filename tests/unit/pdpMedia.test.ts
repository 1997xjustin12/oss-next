// Admin → Container Media: what a stem's settings may hold, and how the
// storefront's lookups apply them (shipping containers only, slot by slot).
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { SHIPPING_CONTAINER_CATEGORIES } from '@/lib/constants'
import { getContainerImages, getContainerImagesForStem } from '@/lib/containerImages'
import { getContainerVideo } from '@/lib/containerVideo'
import { containerLeadImage } from '@/lib/containerLeadImage'
import { getContainerResources } from '@/lib/data/pdpResources'
import {
  PDP_MEDIA_STEMS,
  conformPdpMediaRecord,
  parseStemForm,
  pdpMediaUsage,
  toPdpMediaOverrides,
} from '@/lib/pdpMedia'
import { toQuoteProduct } from '@/lib/quoteProduct'
import type { MediaRef } from '@/types/media'
import type { PdpMediaOverrides } from '@/types/pdpMedia'
import type { ProductHit } from '@/types/product'

const CDN = 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos'
const ref = (n: number, type = 'image/webp'): MediaRef => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  name: `pick-${n}.${type === 'application/pdf' ? 'pdf' : 'webp'}`,
  url: `${CDN}/pick-${n}.${type === 'application/pdf' ? 'pdf' : 'webp'}`,
  contentType: type,
  width: 1200,
  height: 675,
})
const form = (fields: Partial<Record<string, unknown>> = {}) => ({
  gallery: '[]',
  poster: '[]',
  expectImage: '[]',
  guidePdf: '[]',
  dimensionsPdf: '[]',
  videoTitle: '',
  videoDuration: '',
  ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])),
})

// No size, condition or grade fields: the spec resolvers read it as Used 20ft
// AS IS, a stem that has site photos, a video and a still today.
const product = (categories: string[]) =>
  ({ objectID: '1', title: 'x', sale_price: 1, images: [{ src: 'https://cdn.example/own.webp' }], product_category: categories.map((category_name) => ({ category_name })), custom_fields: [] }) as unknown as ProductHit
const container = product([SHIPPING_CONTAINER_CATEGORIES[0]])
const accessory = product(['Accessories'])
const STEM = 'used_20s_asis'

const overrides: PdpMediaOverrides = {
  [STEM]: {
    gallery: [`${CDN}/a.webp`, `${CDN}/b.webp`],
    poster: `${CDN}/still.webp`,
    videoTitle: 'Walkaround',
    videoDuration: '0:42',
    expectImage: `${CDN}/expect.webp`,
    guidePdf: `${CDN}/guide.pdf`,
    dimensionsPdf: `${CDN}/dims.pdf`,
  },
}

describe('the stems', () => {
  it('are the 15 that can be sold: 3 sizes × 5 condition/grade pairs', () => {
    assert.equal(PDP_MEDIA_STEMS.length, 15)
    assert.ok(PDP_MEDIA_STEMS.some((s) => s.stem === 'new_40h_iicl' && s.label === 'New 40ft HC IICL'))
    assert.ok(!PDP_MEDIA_STEMS.some((s) => s.stem === 'new_20s_asis'), 'New is IICL only')
  })
})

describe('saving a stem (parseStemForm)', () => {
  it('keeps picked files in order', () => {
    const parsed = parseStemForm(form({ gallery: [ref(2), ref(1)], poster: [ref(3)], guidePdf: [ref(4, 'application/pdf')], videoDuration: '1:05' }))
    assert.ok(parsed.ok)
    assert.deepEqual(parsed.media.gallery.map((r) => r.id), [ref(2).id, ref(1).id])
    assert.equal(parsed.media.poster?.id, ref(3).id)
    assert.equal(parsed.media.guidePdf?.contentType, 'application/pdf')
    assert.equal(parsed.media.videoDuration, '1:05')
  })

  it('refuses, with the reason, what the storefront could not show', () => {
    const fail = (fields: Record<string, unknown>) => {
      const parsed = parseStemForm(form(fields))
      assert.ok(!parsed.ok)
      return parsed.error
    }
    assert.match(fail({ poster: [ref(1, 'application/pdf')] }), /Video image: .* is not an image/)
    assert.match(fail({ guidePdf: [ref(1)] }), /not a PDF/)
    assert.match(fail({ gallery: [{ ...ref(1), url: 'https://evil.example/x.webp' }] }), /evil\.example, which the storefront cannot show/)
    assert.match(fail({ gallery: [{ ...ref(1), url: 'http://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/x.webp' }] }), /https/)
    assert.match(fail({ poster: [ref(1), ref(2)] }), /pick one file/)
    assert.match(fail({ gallery: Array.from({ length: 21 }, (_, i) => ref(i + 1)) }), /at most 20/)
    assert.match(fail({ gallery: 'not json' }), /could not be read/)
    assert.match(fail({ videoDuration: '42 seconds' }), /0:42/)
  })
})

describe('storage → storefront', () => {
  it('drops unknown stems and bad files when reading, never throwing', () => {
    const record = conformPdpMediaRecord({ nope_99x_zz: { gallery: [ref(1)] }, [STEM]: { gallery: [ref(1), { id: 'x' }], poster: 'junk' } })
    assert.deepEqual(Object.keys(record), [STEM])
    assert.equal(record[STEM]?.gallery.length, 1)
    assert.equal(record[STEM]?.poster, null)
    assert.deepEqual(conformPdpMediaRecord('garbage'), {})
  })

  it('hands the storefront URLs only, leaving empty slots out', () => {
    const parsed = parseStemForm(form({ gallery: [ref(1)], videoTitle: '  Look around  ' }))
    assert.ok(parsed.ok)
    assert.deepEqual(toPdpMediaOverrides({ [STEM]: parsed.media }), { [STEM]: { gallery: [ref(1).url], videoTitle: 'Look around' } })
  })

  it('names where a file is used, for the warning before it is deleted', () => {
    const parsed = parseStemForm(form({ gallery: [ref(1)], poster: [ref(1)] }))
    assert.ok(parsed.ok)
    assert.deepEqual(pdpMediaUsage({ [STEM]: parsed.media }, ref(1).id).map((u) => `${u.label}: ${u.slot}`), [
      'Used 20ft AS IS: Gallery photos',
      'Used 20ft AS IS: Video image',
    ])
    assert.deepEqual(pdpMediaUsage({ [STEM]: parsed.media }, ref(9).id), [])
  })
})

describe('the storefront lookups', () => {
  it('a shipping container shows the picked photos, still, title, duration and sheets', () => {
    assert.deepEqual(getContainerImages(container, overrides), [`${CDN}/a.webp`, `${CDN}/b.webp`])
    const video = getContainerVideo(container, overrides)
    assert.equal(video?.poster, `${CDN}/still.webp`)
    assert.equal(video?.title, 'Walkaround')
    assert.equal(video?.duration, '0:42')
    assert.deepEqual(getContainerResources(container, overrides).map((r) => r.url), [`${CDN}/dims.pdf`, `${CDN}/expect.webp`, `${CDN}/guide.pdf`])
    assert.equal(toQuoteProduct(container, overrides).image, `${CDN}/a.webp`)
  })

  it('an accessory never takes a container’s overrides', () => {
    // It resolves to the same stem, which is exactly the hazard.
    assert.deepEqual(getContainerImages(accessory, overrides), getContainerImages(accessory, {}))
    assert.equal(getContainerVideo(accessory, overrides)?.poster, getContainerVideo(accessory, {})?.poster)
    assert.deepEqual(getContainerResources(accessory, overrides), getContainerResources(accessory, {}))
  })

  it('an empty slot keeps the site file', () => {
    const only: PdpMediaOverrides = { [STEM]: { videoTitle: 'Just a title' } }
    assert.deepEqual(getContainerImages(container, only), getContainerImages(container, {}))
    assert.ok(getContainerImagesForStem(STEM, {}).every((src) => src.startsWith('/resources/pdp-images/')))
    assert.equal(getContainerVideo(container, only)?.poster, getContainerVideo(container, {})?.poster)
    assert.equal(getContainerVideo(container, only)?.title, 'Just a title')
  })

  it('the lead picture (the mobile add-to-cart bar) is the gallery’s first slide: the video image, else the first photo', () => {
    assert.equal(containerLeadImage(container, overrides), `${CDN}/still.webp`)
    assert.equal(containerLeadImage(container, { [STEM]: { gallery: [`${CDN}/a.webp`] } }), getContainerVideo(container, {})?.poster, 'the site still while the spec has a video')
    assert.equal(containerLeadImage(container, {}), getContainerVideo(container, {})?.poster)
    assert.equal(containerLeadImage(accessory, overrides), 'https://cdn.example/own.webp', 'an accessory keeps its own photo')
  })

  it('the walkaround video itself stays the site file (the file store takes no video)', () => {
    assert.equal(getContainerVideo(container, overrides)?.src, getContainerVideo(container, {})?.src)
  })
})
