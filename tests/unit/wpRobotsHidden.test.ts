// The 19 pages WordPress's robots.txt meant to hide (2026-12-02): noindex,
// follow, out of the sitemap, and still served. Other converted pages unchanged.
import { describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

mock.module('@/services/wp-pages.service', {
  namedExports: {
    fetchWpPage: async (slug: string[]) => ({ title: slug.join('/'), seo_title: 'T', seo_description: 'D', canonical_url: `https://onsitestorage.com/${slug.join('/')}/` }),
  },
})

const { wordPressPageMetadata } = await import('@/lib/wpPageMetadata')
const { WP_NOINDEX_PATHS, WP_REDIRECTS, WP_ROBOTS_HIDDEN_PATHS } = await import('@/config/wpHiddenPages')

describe('pages WordPress’s robots.txt meant to hide', () => {
  it('are the 19, each a plain path, in no other list', () => {
    assert.equal(WP_ROBOTS_HIDDEN_PATHS.length, 19)
    const elsewhere = new Set([...WP_NOINDEX_PATHS, ...WP_REDIRECTS.map((r) => r.source)])
    for (const path of WP_ROBOTS_HIDDEN_PATHS) {
      assert.match(path, /^\/[a-z0-9-]+$/, path)
      assert.ok(!elsewhere.has(path), `${path} is already listed elsewhere`)
    }
  })

  it('render noindex, follow and keep their page', async () => {
    const meta = await wordPressPageMetadata(['craigslist-atlanta'])
    assert.deepEqual(meta.robots, { index: false, follow: true })
    assert.equal(meta.title && typeof meta.title === 'object' && 'absolute' in meta.title ? meta.title.absolute : null, 'T')
  })

  it('leave every other converted page indexable', async () => {
    assert.equal((await wordPressPageMetadata(['shipping-containers-for-sale'])).robots, undefined)
    assert.deepEqual((await wordPressPageMetadata(['armstrong-storage-units'])).robots, { index: false, follow: false }, 'the Yoast noindex list is unchanged')
  })
})
