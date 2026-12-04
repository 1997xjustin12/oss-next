// Images inside WordPress / blog HTML get a srcset, so phones download phone-sized copies.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

// Next checks hosts against next.config.ts, which tests don't load. It skips that check under NODE_ENV=test.
;(process.env as Record<string, string>).NODE_ENV = 'test'
const { responsiveHtmlImages } = await import('@/lib/responsiveHtmlImages')

const CDN = 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2022/08/Blog-1024x577.png'

describe('responsiveHtmlImages', () => {
  it('adds srcset and sizes to a CDN image with a size, keeping everything else', () => {
    const html = `<p>Hi</p><img src="${CDN}" alt="Container sizes" width="1024" height="577" loading="lazy">`
    const out = responsiveHtmlImages(html)
    assert.match(out, /srcset="[^"]*640w[^"]*"/)
    assert.match(out, /sizes="\(max-width: 768px\) 92vw, 800px"/)
    assert.ok(out.includes(`src="${CDN}"`), 'the original src stays')
    assert.ok(out.includes('alt="Container sizes"') && out.includes('loading="lazy"'))
    assert.ok(out.startsWith('<p>Hi</p>'))
    // `&` is escaped inside the attribute.
    assert.ok(!/srcset="[^"]*&(?!amp;)/.test(out))
  })

  it('handles site paths and self-closing tags', () => {
    const out = responsiveHtmlImages('<img src="/images/a.webp" width="800" height="400" />')
    assert.match(out, /srcset="[^"]+" sizes="[^"]+" \/>$/)
  })

  it('leaves alone what the optimizer cannot or should not handle', () => {
    for (const tag of [
      `<img src="https://example.com/a.jpg" width="800" height="400">`, // host not allowed
      `<img src="${CDN}">`, // no size
      `<img src="/images/logo.svg" width="80" height="40">`, // svg
      `<img src="${CDN}" srcset="x.jpg 1x" width="1" height="1">`, // already responsive
    ]) {
      assert.equal(responsiveHtmlImages(tag), tag)
    }
  })
})
