#!/usr/bin/env node
/**
 * Image audit (docs/reference/image-migration.md, part E). Read-only.
 *
 * Opens one page of each kind at phone and desktop width, scrolls so lazy
 * images load, and lists image problems: missing or file-name alt text, image
 * links and buttons with no name, broken images, files much bigger than shown,
 * `sizes` that says full width for a small image, missing width/height, the
 * top (LCP) image not loading first, more than one image loading first, and
 * layout shift.
 *
 *   node scripts/audit-images.mjs [baseUrl] [outDir]
 *
 * baseUrl defaults to http://localhost:3000. Writes image-audit.json and
 * image-audit.md to outDir (default: the current folder). Every request that
 * is not a GET is blocked, so nothing is submitted anywhere.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/+$/, '')
const OUT = process.argv[3] ?? '.'
const WIDTHS = [360, 1366]

/** One page of each kind. Product, blog and location samples come from the sitemap. */
const FIXED = [
  ['Home', '/'],
  ['Products for sale', '/shipping-containers-for-sale/'],
  ['Rental', '/shipping-container-rental/'],
  ['Rent-to-own', '/shipping-container-rent-to-own-financing/'],
  ['Types', '/types-of-shipping-containers/'],
  ['Conditions', '/shipping-container-conditions/'],
  ['Dimensions', '/shipping-container-dimensions/'],
  ['FAQs', '/shipping-container-faqs/'],
  ['Why OnSite', '/why-onsite-storage/'],
  ['Special promotions', '/special-promotions/'],
  ['Refurbished', '/refurbished-shipping-container/'],
  ['Reefer', '/reefer-refrigerated-container/'],
  ['Cargo worthy', '/cargo-worthy-shipping-container/'],
  ['Office', '/shipping-container-office/'],
  ['Restaurant', '/shipping-container-restaurant/'],
  ['Accessories', '/shipping-container-accessory-products/'],
  ['Where to buy', '/where-to-buy-shipping-containers/'],
  ['Blog list', '/shipping-containers-blogs/'],
  ['Quote', '/shipping-container-quote/'],
  ['Thank you', '/thank-you/'],
  ['Cart', '/cart/'],
  ['GBP page', '/shipping-containers-for-sale-in-chicago-il/'],
  ['All City (depot city)', '/all-city/cargo-containers-for-sale-houston/'],
  ['All City', '/all-city/abbeville-storage-unit/'],
]
const FROM_SITEMAP = [
  ['Product', /\/product\/[^/]+\/$/],
  ['Blog post', /\/blogs\/[^/]+\/$/],
  ['Location page', /\/where-to-buy-shipping-containers\/[^/]+\/$/],
]

async function sitemapSamples() {
  const found = []
  try {
    const index = await (await fetch(`${BASE}/sitemap.xml`)).text()
    let locs = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
    // A sitemap index: read the child sitemaps too.
    const children = locs.filter((l) => l.endsWith('.xml'))
    for (const child of children.slice(0, 20)) {
      const body = await (await fetch(child.replace(/^https?:\/\/[^/]+/, BASE))).text().catch(() => '')
      locs = locs.concat([...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]))
    }
    for (const [name, re] of FROM_SITEMAP) {
      const hit = locs.find((l) => re.test(new URL(l).pathname))
      if (hit) found.push([name, new URL(hit).pathname])
      else console.warn(`No sitemap sample for ${name}`)
    }
  } catch (e) {
    console.warn('Sitemap not read:', e.message)
  }
  return found
}

/** Runs in the page: every <img> and what is wrong with it. */
function inspect() {
  const vw = innerWidth
  const vh = innerHeight
  const fileName = /(^|\/)[\w.-]+\.(jpe?g|png|webp|gif|svg|avif)$/i
  const sluggy = /^[a-z0-9]+([-_][a-z0-9]+){2,}$/i
  const out = []
  const lcp = window.__lcp
  for (const img of document.querySelectorAll('img')) {
    const rect = img.getBoundingClientRect()
    const style = getComputedStyle(img)
    const shown = rect.width > 1 && rect.height > 1 && style.visibility !== 'hidden' && style.display !== 'none'
    if (!shown) continue
    const src = img.currentSrc || img.src
    const alt = img.getAttribute('alt')
    const issues = []
    if (alt === null) issues.push('error: no alt attribute')
    else if (fileName.test(alt.trim()) || sluggy.test(alt.trim())) issues.push(`error: alt looks like a file name ("${alt}")`)
    else if (/^(image|photo|picture|img|banner|logo)$/i.test(alt.trim())) issues.push(`warn: alt says nothing ("${alt}")`)
    // An image that is the only content of a link or button needs alt text: it is the control's name.
    const control = img.closest('a,button')
    if (control && (alt ?? '').trim() === '') {
      const otherText = (control.textContent ?? '').trim() || control.getAttribute('aria-label') || control.getAttribute('title')
      if (!otherText) issues.push('error: link or button with only this image has no name')
    }
    if (img.complete && img.naturalWidth === 0) issues.push('error: broken image')
    // Much bigger than shown (allowing 2x screens).
    if (img.naturalWidth > 0 && rect.width > 0 && img.naturalWidth > rect.width * 2 * 1.5 && img.naturalWidth - rect.width * 2 > 300) {
      issues.push(`warn: file ${img.naturalWidth}px wide, shown at ${Math.round(rect.width)}px`)
    }
    const srcset = img.getAttribute('srcset') ?? ''
    const sizes = img.getAttribute('sizes')
    if (/\d+w/.test(srcset) && (!sizes || sizes.trim() === '100vw') && rect.width < vw * 0.6) {
      issues.push(`warn: sizes is ${sizes ? '"100vw"' : 'missing'} but shown at ${Math.round(rect.width)}px of ${vw}px`)
    }
    const filled = style.position === 'absolute' && (img.getAttribute('data-nimg') === 'fill' || style.inset === '0px')
    if (!filled && !(img.getAttribute('width') && img.getAttribute('height'))) issues.push('warn: no width/height attributes (layout can shift)')
    const first = img.getAttribute('fetchpriority') === 'high'
    const isLcp = lcp && lcp === img
    // Fine when it isn't lazy: next/image's `preload` or loading="eager" fetches it early.
    if (isLcp && img.getAttribute('loading') === 'lazy') issues.push('error: top image (LCP) waits to load (loading="lazy")')
    if (first && rect.top > vh * 1.5) issues.push('warn: loads first but sits far below the top')
    out.push({ src: src.slice(0, 200), alt, w: Math.round(rect.width), h: Math.round(rect.height), natural: img.naturalWidth, lcp: !!isLcp, first, issues })
  }
  const firstCount = out.filter((i) => i.first).length
  return {
    images: out,
    firstCount,
    lcpIsImage: !!lcp && lcp.tagName === 'IMG',
    lcpTag: lcp ? lcp.tagName : null,
    cls: Math.round((window.__cls ?? 0) * 1000) / 1000,
    hScroll: document.documentElement.scrollWidth > vw,
    rawImgCount: document.querySelectorAll('img:not([data-nimg])').length,
  }
}

const browser = await chromium.launch()
const pages = [...FIXED, ...(await sitemapSamples())]
const report = []
for (const width of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 800 ? 780 : 900 } })
  await ctx.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 204, body: '' })))
  // Record the LCP element and layout shift before the page's own scripts run.
  await ctx.addInitScript(() => {
    window.__cls = 0
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__lcp = e.element ?? window.__lcp
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  for (const [name, route] of pages) {
    const page = await ctx.newPage()
    let status = 0
    try {
      const res = await page.goto(BASE + route, { waitUntil: 'load', timeout: 180000 })
      status = res?.status() ?? 0
      await page.waitForTimeout(1500)
      // LCP is final once the visitor interacts, so read it before scrolling.
      const lcpSrc = await page.evaluate(() => (window.__lcp?.tagName === 'IMG' ? window.__lcp.currentSrc : null))
      // Scroll down in steps so lazy images load, then back up.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) {
          scrollTo(0, y)
          await new Promise((r) => setTimeout(r, 150))
        }
        scrollTo(0, 0)
      })
      await page.waitForTimeout(1500)
      const result = await page.evaluate(inspect)
      report.push({ name, route, width, status, lcpSrc, ...result })
      const problems = result.images.filter((i) => i.issues.length).length
      console.log(`${width} ${route} ${status} images=${result.images.length} withIssues=${problems} first=${result.firstCount} cls=${result.cls}`)
    } catch (e) {
      report.push({ name, route, width, status, error: e.message.slice(0, 200), images: [] })
      console.log(`${width} ${route} FAILED ${e.message.slice(0, 120)}`)
    }
    await page.close()
  }
  await ctx.close()
}
await browser.close()

// Summary: one line per distinct problem, with every page and width it shows on.
const byIssue = new Map()
for (const p of report) {
  for (const img of p.images) {
    for (const issue of img.issues) {
      const key = `${issue} | ${img.src.replace(/[?&](w|q|url)=[^&]*/g, '').slice(0, 140)}`
      const where = byIssue.get(key) ?? new Set()
      where.add(`${p.route} @${p.width}`)
      byIssue.set(key, where)
    }
  }
  if (p.firstCount > 1) {
    const key = `warn: ${p.firstCount} images load first (priority) | page`
    byIssue.set(key, (byIssue.get(key) ?? new Set()).add(`${p.route} @${p.width}`))
  }
  if (p.cls > 0.1) byIssue.set(`warn: layout shift ${p.cls} | page`, (byIssue.get(`warn: layout shift ${p.cls} | page`) ?? new Set()).add(`${p.route} @${p.width}`))
}
const lines = [...byIssue].sort(([a], [b]) => a.localeCompare(b))
const md = [
  `# Image audit`,
  ``,
  `${new Date().toISOString()} · ${BASE} · ${new Set(report.map((p) => p.route)).size} pages × ${WIDTHS.join(' and ')} px`,
  ``,
  `| Page | Width | Status | Images | With issues | LCP element | Layout shift |`,
  `|---|---|---|---|---|---|---|`,
  ...report.map((p) => `| ${p.name} \`${p.route}\` | ${p.width} | ${p.status}${p.error ? ' (failed)' : ''} | ${p.images.length} | ${p.images.filter((i) => i.issues.length).length} | ${p.lcpTag ?? '–'} | ${p.cls ?? '–'} |`),
  ``,
  `## Issues (${lines.length})`,
  ``,
  ...lines.map(([key, where]) => `- ${key}\n  - ${[...where].join(', ')}`),
  ``,
].join('\n')
fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, 'image-audit.json'), JSON.stringify(report, null, 1))
fs.writeFileSync(path.join(OUT, 'image-audit.md'), md)
console.log(`\n${lines.length} distinct issues → ${path.join(OUT, 'image-audit.md')}`)
