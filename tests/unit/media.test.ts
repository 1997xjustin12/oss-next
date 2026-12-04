// Admin → Media: reading /api/files responses. Built before a real response
// was seen, so these pin the shapes it accepts and how it pages them.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  MEDIA_PAGE_SIZE,
  cleanImageLink,
  formatBytes,
  imageFormatOf,
  isMediaId,
  normalizeMediaFile,
  normalizeMediaList,
  safeDownloadName,
} from '@/lib/media'

const BASE = 'https://be.example.com'
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const raw = (n: number) => ({ id: id(n), file: `/media/uploads/photo-${n}.webp`, size: 2048 })

describe('one file', () => {
  it('reads a Django FileField response, resolving a relative URL against the backend', () => {
    assert.deepEqual(normalizeMediaFile(raw(1), BASE), {
      id: id(1),
      name: 'photo-1.webp',
      url: 'https://be.example.com/media/uploads/photo-1.webp',
      public: true,
      size: 2048,
      contentType: 'image/webp',
      createdAt: null,
      width: null,
      height: null,
    })
  })

  it('reads the backend’s real record (2026-11-30): the CDN url, not the keyed download_url', () => {
    const real = {
      id: '29aac2ae-5324-4976-a507-cc88bb5cde6f',
      name: 'claude-test-delete-me.webp',
      kind: 'image',
      content_type: 'image/webp',
      size: 38014,
      width: 1200,
      height: 675,
      converted: true,
      original: { name: 'claude-test-delete-me.webp', content_type: 'image/webp', size: 39304 },
      created_at: '2026-11-30T08:07:27.886468Z',
      public: true,
      url: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/claude-test-delete-me-01d7fbdc6337.webp',
      download_url: 'https://be-admin.onsitestorage.com/api/files/29aac2ae-5324-4976-a507-cc88bb5cde6f/download/',
    }
    assert.deepEqual(normalizeMediaFile(real, 'https://be-admin.onsitestorage.com'), {
      id: real.id,
      name: real.name,
      url: real.url,
      public: true,
      size: 38014,
      contentType: 'image/webp',
      createdAt: real.created_at,
      width: 1200,
      height: 675,
    })
    const page = normalizeMediaList({ count: 1, results: [real] }, 1, 'https://be-admin.onsitestorage.com')
    assert.deepEqual([page.total, page.pages, page.files.length], [1, 1, 1])
  })

  it('a private file (the backend’s PDFs) keeps its keyed download URL and says it is private', () => {
    const pdf = normalizeMediaFile({ id: id(9), name: 'guide.pdf', content_type: 'application/pdf', public: false, url: null, download_url: `${BASE}/api/files/${id(9)}/download/` }, BASE)
    assert.equal(pdf?.public, false)
    assert.equal(pdf?.url, `${BASE}/api/files/${id(9)}/download/`)
  })

  it('prefers the declared name, type and date, and unwraps { data }', () => {
    const file = normalizeMediaFile(
      { data: { id: id(2), url: 'https://cdn.example.com/x/abc', original_name: 'Yard Photo.JPG', content_type: 'image/jpeg', file_size: '512', created_at: '2026-11-30T08:00:00Z' } },
      BASE,
    )
    assert.equal(file?.name, 'Yard Photo.JPG')
    assert.equal(file?.contentType, 'image/jpeg')
    assert.equal(file?.size, 512)
    assert.equal(file?.createdAt, '2026-11-30T08:00:00Z')
  })

  it('drops a record it could neither show nor act on', () => {
    assert.equal(normalizeMediaFile({ id: id(3) }, BASE), null, 'no URL')
    assert.equal(normalizeMediaFile({ url: 'https://x/y.png' }, BASE), null, 'no id')
    assert.equal(normalizeMediaFile({ id: id(4), url: 'javascript:alert(1)' }, BASE), null, 'not http(s)')
  })
})

describe('a page of the grid', () => {
  const all = Array.from({ length: 60 }, (_, i) => raw(i + 1))

  it('cuts 25 to a page from a whole list (bare array)', () => {
    const page2 = normalizeMediaList(all, 2, BASE)
    assert.equal(MEDIA_PAGE_SIZE, 25)
    assert.equal(page2.files.length, 25)
    assert.equal(page2.files[0].id, id(26))
    assert.deepEqual([page2.page, page2.pages, page2.total], [2, 3, 60])
    const last = normalizeMediaList(all, 9, BASE)
    assert.deepEqual([last.page, last.files.length], [3, 10], 'past the end lands on the last page')
  })

  it('trusts the backend’s own page when results hold less than count', () => {
    const page3 = normalizeMediaList({ count: 120, next: null, results: all.slice(0, 25) }, 3, BASE)
    assert.deepEqual([page3.page, page3.pages, page3.total, page3.files.length], [3, 5, 120, 25])
  })

  it('treats results holding the whole count as the whole list', () => {
    const page = normalizeMediaList({ count: 60, results: all }, 1, BASE)
    assert.deepEqual([page.files.length, page.pages], [25, 3])
  })

  it('an empty or unknown body is an empty first page', () => {
    assert.deepEqual(normalizeMediaList({}, 1, BASE), { files: [], page: 1, pages: 1, total: 0 })
    assert.deepEqual(normalizeMediaList(null, 4, BASE), { files: [], page: 1, pages: 1, total: 0 })
  })
})

describe('helpers', () => {
  it('only a UUID goes into a backend URL', () => {
    assert.ok(isMediaId(id(1)))
    for (const bad of ['1', '../users', `${id(1)}/../x`, '', null]) assert.ok(!isMediaId(bad), String(bad))
  })

  it('formats sizes', () => {
    assert.deepEqual(
      [formatBytes(512), formatBytes(2048), formatBytes(1_572_864), formatBytes(9 * 1024 * 1024), formatBytes(null)],
      ['512 B', '2 KB', '1.5 MB', '9 MB', '—'],
    )
  })

  it('a download name has no path or quotes', () => {
    assert.equal(safeDownloadName('../../etc/"pass"wd.png'), 'passwd.png')
    assert.equal(safeDownloadName(''), 'file')
  })
})

describe('imageFormatOf: which settings get the image picker', () => {
  it('knows the three ways a setting stores an image', () => {
    assert.equal(imageFormatOf('/images/a.webp'), 'url')
    assert.equal(imageFormatOf({ src: '/a.webp', alt: 'A', width: 1, height: 1 }), 'image')
    // Depot banners have no alt text.
    assert.equal(imageFormatOf({ src: 'https://x/a.jpg', width: 1024, height: 455 }), 'image')
    assert.equal(imageFormatOf({ url: 'https://x/og.jpg', width: 1200, height: 630 }), 'og')
  })

  it('leaves other objects to the normal form', () => {
    assert.equal(imageFormatOf({ src: '', code: '', strategy: 'lazyOnload' }), null) // a script
    assert.equal(imageFormatOf({ title: '', url: '', image: '' }), null) // a blog card
    assert.equal(imageFormatOf({ label: 'Home', href: '/' }), null)
    assert.equal(imageFormatOf(null), null)
    assert.equal(imageFormatOf([]), null)
    assert.equal(imageFormatOf(3), null)
  })
})

describe('cleanImageLink: what an image setting may save', () => {
  it('keeps site paths and http(s) links, trimmed', () => {
    assert.equal(cleanImageLink(' /images/logo/oss-logo.webp '), '/images/logo/oss-logo.webp')
    assert.equal(cleanImageLink('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/a.webp'), 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/a.webp')
  })

  it('drops anything else', () => {
    for (const bad of ['', '#about', 'javascript:alert(1)', '//evil.example/a.png', 'images/a.webp', '/images/a b.webp', 'https://x.com/a b.png', 42, null]) {
      assert.equal(cleanImageLink(bad), undefined, String(bad))
    }
  })
})
