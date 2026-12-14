// Where a listed page lives now (lib/currentPath.ts): llms.txt and the sitemap
// JSON list the backend's pages through it, so they stop pointing at addresses
// the site redirects (5 of 163 llms.txt links on 2026-12-14).
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { currentPath } from '@/lib/currentPath'

describe('currentPath', () => {
  it('follows a renamed WordPress page (WP_REDIRECTS)', async () => {
    assert.equal(
      await currentPath('/where-to-buy-shipping-containers/indianapolis-id'),
      '/where-to-buy-shipping-containers/indianapolis-in',
    )
    assert.equal(
      await currentPath('/premier-company-for-shipping-containers-for-sale-in-miami/'),
      '/container-for-sale-in-miami',
    )
  })

  it('follows a city page moved under /all-city/', async () => {
    assert.equal(await currentPath('/storage-cumming-ga'), '/all-city/storage-cumming-ga')
  })

  it('leaves a current page alone, slash or not', async () => {
    assert.equal(await currentPath('/shipping-container-faqs/'), '/shipping-container-faqs')
    assert.equal(await currentPath('shipping-container-faqs'), '/shipping-container-faqs')
    assert.equal(await currentPath('/'), '/')
  })
})
