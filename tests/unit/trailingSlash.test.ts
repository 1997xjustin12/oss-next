// Trailing slashes (2026-12-02): public pages end in `/`; the API, the admin,
// Next internals and files keep the address they are called at.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { needsTrailingSlash, withTrailingSlash, withoutTrailingSlash } from '@/lib/trailingSlash'
import { absoluteUrl } from '@/config/site'
import { ROUTES, isNativePath } from '@/config/routes'

describe('which requests the proxy redirects', () => {
  it('a public page without its slash', () => {
    for (const path of ['/all-city/shipping-containers-lebo-ks', '/blogs', '/product/used-20', '/shipping-container-faqs', '/maintenance-control', '/order-status/abc']) {
      assert.equal(needsTrailingSlash(path), true, path)
    }
  })

  it('never the API, the admin, Next internals, files, or a path that already has it', () => {
    for (const path of [
      '/', '/blogs/', '/api/health', '/api/revalidate', '/api/mcp', '/admin', '/admin/health', '/admin-preview/gbp/x',
      '/_next/static/x.js', '/_next/image', '/.well-known/security.txt', '/robots.txt', '/sitemap.xml', '/llms.txt',
      '/privacy-policy.md', '/api/feeds/chatgpt.parquet', '/images/logo.webp', '/home-variant/2',
    ]) {
      assert.equal(needsTrailingSlash(path), false, path)
    }
  })
})

describe('the URLs this app writes', () => {
  it('get the slash before a query string or hash, and nothing else changes', () => {
    assert.equal(withTrailingSlash('/sale-shipping-containers?location=atlanta'), '/sale-shipping-containers/?location=atlanta')
    assert.equal(withTrailingSlash('/faqs#delivery'), '/faqs/#delivery')
    assert.equal(withTrailingSlash('/api/health?checks'), '/api/health?checks')
    assert.equal(withTrailingSlash('https://example.com/x'), 'https://example.com/x')
    assert.equal(withoutTrailingSlash('/blogs/'), '/blogs')
    assert.equal(withoutTrailingSlash('/'), '/')
  })

  it('absoluteUrl: pages slashed, files and the API not', () => {
    assert.match(absoluteUrl('/shipping-container-faqs'), /\/shipping-container-faqs\/$/)
    assert.match(absoluteUrl('/'), /\.com\/$|:\d+\/$/)
    assert.match(absoluteUrl('/images/logo/oss-logo.webp'), /oss-logo\.webp$/)
    assert.match(absoluteUrl('/api/mcp'), /\/api\/mcp$/)
  })

  it('the route builders return the public form', () => {
    assert.equal(ROUTES.PRODUCT('used-20'), '/product/used-20/')
    assert.equal(ROUTES.BLOG('a-post'), '/blogs/a-post/')
    assert.equal(ROUTES.ALL_CITY('lebo'), '/all-city/lebo/')
    assert.equal(ROUTES.WP_BLOG_LIST_PAGE(1), '/shipping-containers-blogs/')
    assert.equal(ROUTES.WP_BLOG_LIST_PAGE(2), '/shipping-containers-blogs/2/')
  })

  it('native paths are recognised with or without the slash', () => {
    for (const path of ['/shipping-containers-blogs', '/shipping-containers-blogs/', '/shipping-containers-blogs/2/', '/where-to-buy-shipping-containers/']) {
      assert.equal(isNativePath(path), true, path)
    }
  })
})
