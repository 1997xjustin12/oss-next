// Admin → Redirects (2026-12-23): the rules the editor, the Server Actions and
// the proxy share (lib/redirects.ts), the default list, and the proxy's
// cached lookup (lib/redirectRules.ts).
import { describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

let stored: unknown = null
let reads = 0
mock.module('@/lib/redis', {
  namedExports: {
    getRedisClient: () => ({
      get: async () => {
        reads++
        if (stored instanceof Error) throw stored
        return stored
      },
    }),
  },
})

const {
  checkRedirects,
  conformRedirects,
  findRedirectChains,
  normalizeRedirectSource,
  normalizeRedirectTarget,
  redirectLocation,
  redirectRowsFromCsv,
  redirectSourceProblem,
  redirectsToCsv,
  REDIRECTS_MAX,
} = await import('@/lib/redirects')
const { REDIRECTS_DEFAULT } = await import('@/lib/data/redirectsDefault')
const { WP_REDIRECTS } = await import('@/config/wpHiddenPages')
const { REDIRECTS_KEY, forgetRedirects, publishedRedirects, redirectFor } = await import('@/lib/redirectRules')

const SITE = 'https://onsitestorage.com'
const rule = (from: string, to: string, status: 301 | 302 = 301) => ({ from, to, status, note: '' })

describe('old addresses', () => {
  it('takes a pasted link, a bare slug or a messy path as one clean key', () => {
    for (const input of ['https://old.onsitestorage.com/Old-Page/?utm=x', 'old-page', '/old-page//', ' /OLD-PAGE ', '/old%2Dpage', '/old-page#top']) {
      assert.equal(normalizeRedirectSource(input), '/old-page', input)
    }
    assert.equal(normalizeRedirectSource('/a/b-c/'), '/a/b-c')
    assert.equal(normalizeRedirectSource('/caf%C3%A9'), '/café')
    assert.equal(normalizeRedirectSource('/'), '/')
  })

  it('refuses what is not a single path', () => {
    for (const input of ['', '//evil.example/x', '/a b', '/a\\b', '/a//b', '/a/../b', '/a/./b', '/%2F%2Fx', '/bad%zz', 'javascript:alert(1)', '/a\r\nb', 42, null, 'x'.repeat(600)]) {
      assert.equal(normalizeRedirectSource(input), null, String(input))
    }
  })

  it('keeps the site’s own internals, the private pages and files off the list', () => {
    for (const path of ['/', '/api/health', '/admin', '/admin/redirects', '/admin-preview/x', '/_next/static/a', '/cart', '/checkout/pay', '/my-account', '/order-status/abc', '/wishlist', '/robots.txt', '/sitemap.xml', '/llms.txt', '/maintenance', '/old.pdf', '/img/a.webp']) {
      assert.ok(redirectSourceProblem(path), path)
    }
    for (const path of ['/old-page', '/where-to-buy-shipping-containers/old-city', '/product/discontinued', '/old.html']) {
      assert.equal(redirectSourceProblem(path), null, path)
    }
  })
})

describe('destinations', () => {
  it('stores a path here in its public form, with its query', () => {
    assert.equal(normalizeRedirectTarget('/new-page', SITE), '/new-page/')
    assert.equal(normalizeRedirectTarget('new-page', SITE), '/new-page/')
    assert.equal(normalizeRedirectTarget('/new-page?x=1#top', SITE), '/new-page/?x=1#top')
    assert.equal(normalizeRedirectTarget('/', SITE), '/')
  })

  it('turns a link to this site into its path, www or not, http or https', () => {
    assert.equal(normalizeRedirectTarget('https://onsitestorage.com/new-page', SITE), '/new-page/')
    assert.equal(normalizeRedirectTarget('http://www.onsitestorage.com/new-page?x=1', SITE), '/new-page/?x=1')
  })

  it('keeps another site’s http(s) link as written', () => {
    assert.equal(normalizeRedirectTarget('https://partner.example/page?a=1', SITE), 'https://partner.example/page?a=1')
  })

  it('refuses every way of smuggling a bad URL in', () => {
    for (const input of [
      'javascript:alert(1)',
      'JavaScript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:x',
      'mailto:a@b.c',
      'ftp://example.com/x',
      '//evil.example/x',
      '/\\evil.example',
      '\\\\evil.example',
      '/..//evil.example',
      '/a/../..//evil.example',
      'https://user:pass@evil.example/',
      'https://evil.example/\r\nSet-Cookie: a=b',
      '/new\nLocation: https://evil.example',
      'https:/\\evil.example',
      '',
      'x'.repeat(2100),
      42,
    ]) {
      assert.equal(normalizeRedirectTarget(input, SITE), null, String(input))
    }
  })
})

describe('a whole list', () => {
  it('drops blank rows, refuses bad rows, duplicates and redirects to itself', () => {
    const { rows, errors } = checkRedirects(
      [
        { from: '/old-page', to: '/new-page' },
        { from: '', to: '' },
        { from: '/Old-Page/', to: '/elsewhere' },
        { from: '/cart', to: '/new-page' },
        { from: '/loop-self', to: '/loop-self/' },
        { from: '/to-admin', to: '/admin/' },
        { from: '/bad-status', to: '/x', status: 307 },
        { from: '/long-note', to: '/x', note: 'n'.repeat(201) },
        { from: '/external', to: 'https://partner.example/', status: '302', note: '  Partner\nsite ' },
      ],
      { siteOrigin: SITE },
    )
    assert.deepEqual(rows, [rule('/old-page', '/new-page/'), { from: '/external', to: 'https://partner.example/', status: 302, note: 'Partner site' }])
    assert.equal(errors.length, 6, errors.join('\n'))
    assert.match(errors.join('\n'), /Row 3: \/old-page is already on row 1/)
    assert.match(errors.join('\n'), /Row 5: \/loop-self redirects to itself/)
  })

  it('refuses a chain (and says where it lands) and a circle', () => {
    const chain = checkRedirects([{ from: '/a', to: '/b' }, { from: '/b', to: '/c' }], { siteOrigin: SITE })
    assert.match(chain.errors.join('\n'), /Row 1: \/b\/ is itself redirected; point it straight at \/c\//)
    const circle = checkRedirects([{ from: '/a', to: '/b' }, { from: '/b', to: '/c' }, { from: '/c', to: '/a' }], { siteOrigin: SITE })
    assert.equal(circle.errors.length, 1, circle.errors.join('\n'))
    assert.match(circle.errors[0], /redirect in a circle/)
  })

  it('finds where a chain lands, through to another site', () => {
    const { chains, loops } = findRedirectChains([rule('/a', '/b/'), rule('/b', '/c/?x=1'), rule('/c', 'https://partner.example/'), rule('/d', '/e/')])
    assert.deepEqual(loops, [])
    assert.deepEqual(chains, [
      { index: 0, final: 'https://partner.example/' },
      { index: 1, final: 'https://partner.example/' },
    ])
  })

  it('refuses an old address the All City list already sends, and a destination it does', () => {
    const reserved = new Map([['/storage-kennesaw', '/all-city/storage-kennesaw/']])
    const { errors } = checkRedirects([{ from: '/storage-kennesaw', to: '/x' }, { from: '/y', to: '/storage-kennesaw' }], { siteOrigin: SITE, reserved })
    assert.equal(errors.length, 2, errors.join('\n'))
  })

  it('refuses moving a page the All City list sends visitors to (it would chain)', () => {
    const reservedTargets = new Map([['/all-city/storage-kennesaw', '/storage-kennesaw']])
    const { errors } = checkRedirects([{ from: '/all-city/storage-kennesaw/', to: '/elsewhere' }], { siteOrigin: SITE, reservedTargets })
    assert.match(errors.join('\n'), /sends \/storage-kennesaw to \/all-city\/storage-kennesaw/)
  })

  it('caps the list', () => {
    const many = Array.from({ length: REDIRECTS_MAX + 1 }, (_, i) => ({ from: `/old-${i}`, to: '/new' }))
    assert.match(checkRedirects(many, { siteOrigin: SITE }).errors.join('\n'), /At most 3000/)
  })

  it('reads a stored list back leniently: bad rows and repeats dropped, never throws', () => {
    assert.equal(conformRedirects('nope', SITE), null)
    assert.deepEqual(conformRedirects([rule('/a', '/b/'), rule('/a', '/c/'), rule('/x', 'javascript:alert(1)'), null, 'x'], SITE), [rule('/a', '/b/')])
  })
})

describe('the redirect the proxy sends', () => {
  const request = new URL('https://onsitestorage.com/old-page?gclid=abc&x=1&x=2')

  it('carries the query over, the destination’s own parameters winning', () => {
    assert.equal(redirectLocation(rule('/old-page', '/new-page/?x=keep'), request)?.href, 'https://onsitestorage.com/new-page/?x=keep&gclid=abc')
    assert.equal(redirectLocation(rule('/old-page', '/new-page/'), request)?.href, 'https://onsitestorage.com/new-page/?gclid=abc&x=1&x=2')
    assert.equal(redirectLocation(rule('/old-page', 'https://partner.example/p'), request)?.href, 'https://partner.example/p?gclid=abc&x=1&x=2')
  })

  it('never sends a path destination off this origin, even one written to Redis by hand', () => {
    assert.equal(redirectLocation(rule('/old-page', '//evil.example/x'), request), null)
  })
})

describe('CSV', () => {
  it('round-trips, and a formula-looking cell opens as text in a spreadsheet', () => {
    const rows = [
      { from: '/a', to: '/b/', status: 301, note: 'Moved, "for good"' },
      { from: '/c', to: 'https://partner.example/?a=1,2', status: 302, note: '=HYPERLINK("https://evil.example")' },
    ]
    const csv = redirectsToCsv(rows)
    assert.match(csv, /'=HYPERLINK/)
    assert.deepEqual(redirectRowsFromCsv(csv), rows.map((r) => ({ ...r, status: String(r.status) })))
  })

  it('takes a plain two-column paste, commas or tabs, without a header', () => {
    assert.deepEqual(redirectRowsFromCsv('/a,/b\n/c\thttps://x.example/\n\n'), [
      { from: '/a', to: '/b', status: '301', note: '' },
      { from: '/c', to: 'https://x.example/', status: '301', note: '' },
    ])
  })
})

describe('the default list', () => {
  it('is the old WordPress redirects, every one passing the rules with no chains', () => {
    assert.equal(REDIRECTS_DEFAULT.length, WP_REDIRECTS.length)
    const { rows, errors } = checkRedirects(REDIRECTS_DEFAULT, { siteOrigin: SITE })
    assert.deepEqual(errors, [])
    assert.equal(rows.length, REDIRECTS_DEFAULT.length)
  })
})

describe('the proxy’s lookup', () => {
  it('serves the default list until one is published, then the published one, a minute at a time', async () => {
    forgetRedirects()
    stored = null
    assert.equal((await redirectFor('/where-to-buy-shipping-containers/indianapolis-id', 1_000))?.to, '/where-to-buy-shipping-containers/indianapolis-in/')
    assert.equal((await redirectFor('/Where-To-Buy-Shipping-Containers/Indianapolis-ID/', 2_000))?.to, '/where-to-buy-shipping-containers/indianapolis-in/')

    stored = { data: [rule('/brand-new-old', '/new/'), rule('/sneaky', '//evil.example/')], updatedAt: '', updatedBy: 'x' }
    assert.equal(await redirectFor('/brand-new-old', 30_000), null, 'still the cached list')
    // Stale: answered from the last list at once, while the refresh runs in the background.
    const refreshing: Promise<unknown>[] = []
    assert.equal(await redirectFor('/brand-new-old', 61_000, (p) => refreshing.push(p)), null, 'the last list while it refreshes')
    assert.equal(refreshing.length, 1)
    await Promise.all(refreshing)
    assert.equal((await redirectFor('/brand-new-old', 62_000))?.to, '/new/')
    assert.equal(await redirectFor('/where-to-buy-shipping-containers/indianapolis-id', 62_000), null, 'the published list replaces the default')
    assert.equal(await redirectFor('/sneaky', 62_000), null, 'a hand-written unsafe row is dropped')
    assert.equal((await publishedRedirects(62_000)).length, 1)
  })

  it('keeps the last list when Redis fails, and reads again after a publish', async () => {
    stored = new Error('down')
    const refreshing: Promise<unknown>[] = []
    assert.equal((await redirectFor('/brand-new-old', 200_000, (p) => refreshing.push(p)))?.to, '/new/')
    await Promise.all(refreshing)
    assert.equal((await redirectFor('/brand-new-old', 200_001))?.to, '/new/', 'the failed read kept the last list')
    stored = { data: [rule('/after-publish', '/x/')] }
    forgetRedirects()
    const before = reads
    assert.equal((await redirectFor('/after-publish', 200_002))?.to, '/x/')
    assert.equal(reads, before + 1)
  })

  it('never holds a request on a read that does not settle (2026-12-23 outage)', async () => {
    const pending: Promise<unknown>[] = []
    const original = console.error
    console.error = () => {}
    try {
      stored = new Promise(() => {})
      const started = Date.now()
      assert.equal((await redirectFor('/after-publish', 400_000, (p) => pending.push(p)))?.to, '/x/')
      assert.equal(await redirectFor('/where-to-buy-shipping-containers/indianapolis-id', 400_001), null)
      assert.ok(Date.now() - started < 50, 'answered from the last list, not after the read')
      await Promise.all(pending)
      assert.equal((await redirectFor('/after-publish', 400_002))?.to, '/x/', 'the stalled read ended at its deadline and kept the list')
    } finally {
      console.error = original
      stored = null
    }
  })

  it('reads the key it is published under', () => {
    assert.equal(REDIRECTS_KEY, 'oss-next:onsite:site:redirects')
  })
})
