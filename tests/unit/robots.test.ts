// Admin → Robots.txt (2026-12-23): building the file from the code's crawler
// policy plus the admin's settings, checking those settings, and the guard
// against a file that keeps search engines out (lib/robots.ts).
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { CRAWLERS, DISALLOWED_PATHS } from '@/config/crawlers'
import { GUARDED_PATHS, ROBOTS_DEFAULT, agentToken, blockKey, blockedForSearch, buildRobotsTxt, checkRobotsSettings, conformRobotsSettings, robotsAllows, type RobotsSettings } from '@/lib/robots'

const SITE = 'https://onsitestorage.com'
const settings = (patch: Partial<RobotsSettings>): RobotsSettings => ({ ...ROBOTS_DEFAULT, ...patch })

describe('the default file', () => {
  const text = buildRobotsTxt(ROBOTS_DEFAULT, SITE)

  it('is the code’s policy in the shape app/robots.ts served', () => {
    assert.ok(text.startsWith(`User-Agent: Googlebot\nAllow: /\n${DISALLOWED_PATHS.map((p) => `Disallow: ${p}`).join('\n')}\n\nUser-Agent: Bingbot\n`))
    assert.ok(text.endsWith(`User-Agent: *\nAllow: /\n${DISALLOWED_PATHS.map((p) => `Disallow: ${p}`).join('\n')}\n\nHost: ${SITE}\nSitemap: ${SITE}/sitemap.xml\n`))
    for (const crawler of CRAWLERS) assert.ok(text.includes(`User-Agent: ${crawler.userAgent}\n${crawler.allow ? 'Allow: /' : 'Disallow: /'}`), crawler.userAgent)
  })

  it('lets search engines in and keeps the private pages out', () => {
    assert.deepEqual(blockedForSearch(text), [])
    assert.equal(robotsAllows(text, 'Googlebot', '/checkout/'), false)
    assert.equal(robotsAllows(text, 'SomeNewBot', '/cart'), false)
    assert.equal(robotsAllows(text, 'SomeNewBot', '/product/x/'), true)
  })

  it('passes its own checks', () => {
    assert.deepEqual(checkRobotsSettings(ROBOTS_DEFAULT, SITE), { value: ROBOTS_DEFAULT, errors: [] })
  })
})

describe('the admin’s settings', () => {
  const blocked = CRAWLERS.find((c) => !c.allow)!

  it('switch a crawler, add one, add paths and lines', () => {
    const { value, errors } = checkRobotsSettings(
      settings({
        overrides: { [blocked.userAgent]: true, Googlebot: true },
        custom: [{ userAgent: 'ExampleBot', allow: false, note: 'Scrapes prices' }],
        disallow: ['/internal-search', '', '/cart', '/*?filter='],
        extra: 'Crawl-delay: 5\n\n# a comment\nSitemap: https://onsitestorage.com/other.xml',
      }),
      SITE,
    )
    assert.deepEqual(errors, [])
    assert.deepEqual(value?.overrides, { [blocked.userAgent]: true }, 'a switch matching the code is not stored')
    assert.deepEqual(value?.disallow, ['/internal-search', '/*?filter='], 'blank and locked paths dropped')
    const text = buildRobotsTxt(value!, SITE)
    assert.ok(text.includes(`User-Agent: ${blocked.userAgent}\nAllow: /`))
    assert.ok(text.includes('User-Agent: ExampleBot\nDisallow: /'))
    assert.ok(text.includes('Disallow: /internal-search'))
    assert.ok(text.includes('Disallow: /order-status\nDisallow: /internal-search\nDisallow: /*?filter=\nCrawl-delay: 5\n# a comment\nSitemap: https://onsitestorage.com/other.xml\n\nHost:'))
    assert.equal(robotsAllows(text, 'Googlebot', '/products?filter=1'), false)
  })

  it('refuses what is not a robots.txt line, or too much of it', () => {
    const bad = [
      settings({ overrides: { NotAListedBot: false } }),
      settings({ overrides: { Googlebot: 'yes' as unknown as boolean } }),
      settings({ custom: [{ userAgent: 'Bad Bot', allow: false, note: '' }] }),
      settings({ custom: [{ userAgent: 'googlebot', allow: false, note: '' }] }),
      settings({ custom: [{ userAgent: 'X', allow: false, note: '' }, { userAgent: 'x', allow: true, note: '' }] }),
      settings({ disallow: ['no-slash'] }),
      settings({ disallow: ['/with space'] }),
      settings({ extra: 'Noindex: /' }),
      settings({ extra: 'Disallow: no-slash' }),
      settings({ extra: 'User-agent: Bad Bot' }),
      settings({ extra: 'Sitemap: /relative.xml' }),
      settings({ extra: 'Crawl-delay: soon' }),
      settings({ extra: 'just words' }),
      settings({ extra: 'Disallow: /a\u0000b' }),
      settings({ extra: 'x'.repeat(5001) }),
      settings({ disallow: Array.from({ length: 201 }, (_, i) => `/p${i}`) }),
      { overrides: [], custom: 'x', disallow: {}, extra: 5 },
      null,
    ]
    for (const input of bad) assert.equal(checkRobotsSettings(input, SITE).value, null, JSON.stringify(input)?.slice(0, 80))
  })
})

describe('the guard', () => {
  it('stops a file that blocks Googlebot unless confirmed, and names what it blocks', () => {
    const off = settings({ overrides: { Googlebot: false } })
    const refused = checkRobotsSettings(off, SITE)
    assert.equal(refused.value, null)
    assert.match(refused.errors.join(' '), /Googlebot out of \//)
    const keys = GUARDED_PATHS.map((path) => `Googlebot ${path}`)
    assert.deepEqual(checkRobotsSettings({ ...off, confirmedBlocks: keys }, SITE).value?.confirmedBlocks, keys)
  })

  it('asks again when a confirmed file is edited to block more', () => {
    const product = checkRobotsSettings(settings({ disallow: ['/product/'], confirmedBlocks: ['Googlebot /product/any-product/', 'Bingbot /product/any-product/'] }), SITE)
    assert.deepEqual(product.errors, [])
    const wider = checkRobotsSettings({ ...product.value!, disallow: ['/product/', '/all-city/'] }, SITE)
    assert.equal(wider.value, null)
    assert.match(wider.errors.join(' '), /Googlebot out of \/all-city\/any-city\//)
    assert.doesNotMatch(wider.errors.join(' '), /product/)
  })

  it('reads crawler names as Google does, so a look-alike cannot block Googlebot unasked', () => {
    assert.equal(agentToken('Googlebot2'), 'googlebot')
    assert.equal(agentToken('Googlebot/2.1'), 'googlebot')
    assert.equal(agentToken('*'), '*')
    for (const extra of ['User-agent: Googlebot2\nDisallow: /*', 'User-agent: Googlebot.x\nDisallow: /*', 'User-agent: GOOGLEBOT\nDisallow: /*']) {
      const { value, errors } = checkRobotsSettings(settings({ extra }), SITE)
      assert.equal(value, null, extra)
      assert.match(errors.join(' '), /Googlebot out of \//, extra)
    }
    assert.equal(checkRobotsSettings(settings({ custom: [{ userAgent: 'Googlebot2', allow: false, note: '' }] }), SITE).value, null)
  })

  it('stays fast whatever wildcards an admin types', () => {
    const started = Date.now()
    const { value } = checkRobotsSettings(settings({ disallow: [`/${'*'.repeat(290)}x`], extra: `Disallow: /${'*'.repeat(400)}y` }), SITE)
    assert.ok(value)
    assert.ok(Date.now() - started < 500, `${Date.now() - started} ms`)
  })

  it('catches a path that hides a main section from every crawler', () => {
    const { value, errors } = checkRobotsSettings(settings({ disallow: ['/product/'] }), SITE)
    assert.equal(value, null)
    assert.match(errors.join(' '), /Googlebot out of \/product\/any-product\//)
  })

  it('reads the groups as Google does: a named group wins over *, and its Allow wins a tie', () => {
    // Extra lines join the catch-all group: they reach crawlers not named, never Googlebot, which has its own group.
    const extra = checkRobotsSettings(settings({ extra: 'Disallow: /x\nDisallow: /' }), SITE)
    assert.deepEqual(extra.errors, [])
    const text = buildRobotsTxt(extra.value!, SITE)
    assert.equal(robotsAllows(text, 'Googlebot', '/x'), true)
    assert.equal(robotsAllows(text, 'SomeNewBot', '/x'), false)
    // Their Disallow: / ties with the group's Allow: / and loses (the editor says so).
    assert.equal(robotsAllows(text, 'SomeNewBot', '/'), true)
    // A second Googlebot group is merged; Allow: / and Disallow: / tie, and Allow wins.
    assert.equal(robotsAllows('User-agent: Googlebot\nAllow: /\n\nUser-agent: Googlebot\nDisallow: /\n', 'Googlebot', '/'), true)
  })

  it('matches * and $ the standard way, longest rule first', () => {
    const text = 'User-agent: *\nDisallow: /a\nAllow: /a/b\nDisallow: /*.pdf$\n'
    assert.equal(robotsAllows(text, 'X', '/a/c'), false)
    assert.equal(robotsAllows(text, 'X', '/a/b/c'), true)
    assert.equal(robotsAllows(text, 'X', '/files/x.pdf'), false)
    assert.equal(robotsAllows(text, 'X', '/files/x.pdf?v=1'), true)
  })

  it('drops a stale confirmation once nothing is blocked', () => {
    assert.deepEqual(checkRobotsSettings(settings({ confirmedBlocks: ['Googlebot /'] }), SITE).value?.confirmedBlocks, [])
  })

  it('reads a stored record leniently about crawlers the code added or removed since', () => {
    const stored = { overrides: { RemovedBot: true, GPTBot: true }, custom: [{ userAgent: 'Googlebot', allow: false, note: '' }, { userAgent: 'ExampleBot', allow: false, note: '' }], disallow: ['/x'], extra: '', confirmedBlocks: [] }
    const read = conformRobotsSettings(stored, SITE)
    assert.ok(read)
    assert.deepEqual(read.custom.map((c) => c.userAgent), ['ExampleBot'])
    assert.deepEqual(read.disallow, ['/x'])
    assert.equal(conformRobotsSettings({ ...stored, extra: 'Noindex: /' }, SITE), null, 'anything else still fails the record')
    assert.equal(blockKey({ agent: 'Googlebot', path: '/' }), 'Googlebot /')
  })
})
