// The merged blog list (docs/reference/blog-list-merge.md): merging WordPress's
// archive with the backend, and search, filters, sort and pages over the result.

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  blogIndexSearchParams,
  citiesOf,
  isPlainBlogIndexQuery,
  mergeBlogIndex,
  normalizeText,
  parseBlogIndexQuery,
  queryBlogIndex,
  topicsOf,
} from '@/lib/blogIndex'
import { BLOG_INDEX_HIDDEN } from '@/config/blogIndex'
import { WP_BLOG_LIST_ARCHIVE } from '@/lib/data/wpBlogListArchive'
import type { BlogSummary } from '@/types/blog'
import type { BlogIndexQuery } from '@/types/blogIndex'
import type { WpBlogListPost } from '@/types/wpBlogList'

let nextId = 1
function wp(path: string, title: string, date: string, extra: Partial<WpBlogListPost> = {}): WpBlogListPost {
  return { wpId: nextId++, path, title, excerpt: `About ${title}.`, date, ...extra }
}
function api(slug: string, title: string, date: string, extra: Partial<BlogSummary> = {}): BlogSummary {
  return { id: nextId++, slug, title, excerpt: `New: ${title}.`, date: `${date}T10:00:00Z`, updatedAt: `${date}T10:00:00Z`, imageUrl: `https://cdn.example/${slug}.webp`, imageAlt: '', author: 'Editor', ...extra }
}
const query = (over: Partial<BlogIndexQuery> = {}): BlogIndexQuery => ({ ...parseBlogIndexQuery({}), ...over })

const archive = [
  wp('/blogs/both-places', 'Published To Both', '2026-10-20', { image: 'https://cdn.example/old.webp' }),
  wp('/rent-to-own-storage-containers-guide', 'Rent to Own Storage Containers: Guide', '2026-06-10'),
  wp('/what-not-to-store-in-shipping-container', 'What Not to Store in a Shipping Container', '2025-03-01'),
  wp('/shipping-container-prices-houston', 'Shipping Container Prices Houston: What to Pay', '2026-09-01', { image: 'https://cdn.example/h.webp' }),
  wp('/chicago-container-bar', 'Chicago’s Container Bar Scene', '2024-02-02'),
  wp('/container-rental-vs-rent-to-own', 'Container Rental vs Rent to Own', '2025-05-05'),
  wp('/new-york-pools', 'Shipping Container Pools in New York', '2024-01-17'),
  wp('/same-day-a', 'Alpha Same Day', '2023-01-01'),
  wp('/same-day-b', 'Beta Same Day', '2023-01-01'),
]
const backend = [
  api('both-places', 'Published To Both (edited)', '2026-10-21'),
  api('what-not-to-store-in-shipping-container-safety-guide', 'What Not to Store in a Shipping Container', '2026-11-13'),
]
const list = mergeBlogIndex(archive, backend, BLOG_INDEX_HIDDEN)

describe('mergeBlogIndex', () => {
  it('lets the backend post replace the archive entry with the same path', () => {
    const both = list.filter((item) => item.path === '/blogs/both-places')
    assert.equal(both.length, 1)
    assert.equal(both[0].source, 'backend')
    assert.equal(both[0].title, 'Published To Both (edited)')
    assert.equal(both[0].date, '2026-10-21')
  })

  it('leaves out hidden duplicates, keeping the other copy', () => {
    assert.ok(!list.some((item) => item.path === '/what-not-to-store-in-shipping-container'))
    assert.ok(list.some((item) => item.path === '/blogs/what-not-to-store-in-shipping-container-safety-guide'))
  })

  it('sorts newest first, keeping WordPress’s order on equal dates', () => {
    assert.deepEqual(list.slice(0, 2).map((item) => item.date), ['2026-11-13', '2026-10-21'])
    const a = list.findIndex((item) => item.path === '/same-day-a')
    const b = list.findIndex((item) => item.path === '/same-day-b')
    assert.ok(a < b)
  })

  it('keeps an old post without a picture as a text-only card', () => {
    assert.equal(list.find((item) => item.path === '/chicago-container-bar')?.image, null)
  })

  it('on the real archive: no duplicate paths, nothing lost but the hidden ones', () => {
    const real = mergeBlogIndex(WP_BLOG_LIST_ARCHIVE, [], BLOG_INDEX_HIDDEN)
    assert.equal(new Set(real.map((item) => item.path)).size, real.length)
    assert.equal(real.length, WP_BLOG_LIST_ARCHIVE.length - BLOG_INDEX_HIDDEN.length)
  })
})

describe('normalizeText', () => {
  it('folds case, accents, quotes, possessives and foot sizes', () => {
    assert.equal(normalizeText('Buyer’s Guide'), 'buyer guide')
    assert.equal(normalizeText("Chicago's Café"), 'chicago cafe')
    assert.equal(normalizeText('20ft vs 40-foot'), '20 ft vs 40 ft')
    assert.equal(normalizeText('Rent-to-Own!'), 'rent to own')
  })
})

describe('topics and cities', () => {
  it('rent-to-own is not renting, unless the title also says rental', () => {
    assert.deepEqual(topicsOf({ title: 'Rent to Own Storage Containers' }).filter((t) => t === 'renting' || t === 'rent-to-own'), ['rent-to-own'])
    assert.ok(topicsOf({ title: 'Container Rental vs Rent to Own' }).includes('renting'))
  })

  it('"New York" is a city, not a new container', () => {
    assert.ok(!topicsOf({ title: 'Shipping Container Pools in New York' }).includes('types'))
    assert.deepEqual(citiesOf({ title: 'Shipping Container Pools in New York' }), ['new-york'])
  })

  it('finds a city in a possessive', () => {
    assert.deepEqual(citiesOf({ title: 'Chicago’s Container Bar Scene' }), ['chicago'])
  })
})

describe('parseBlogIndexQuery', () => {
  it('drops unknown or malformed values instead of failing', () => {
    const q = parseBlogIndexQuery({ q: '  big   box ', topic: 'nope', city: 'atlantis', year: '99', sort: 'random', page: '-2', page_size: '1000' })
    assert.deepEqual(q, { q: 'big box', topic: '', city: '', year: '', sort: 'newest', page: 1, pageSize: 48 })
  })

  it('takes per_page as page_size, and the first of repeated values', () => {
    assert.equal(parseBlogIndexQuery({ per_page: '24' }).pageSize, 24)
    assert.equal(parseBlogIndexQuery({ topic: ['renting', 'buying'] }).topic, 'renting')
  })

  it('cuts a long search', () => {
    assert.equal(parseBlogIndexQuery({ q: 'x'.repeat(500) }).q.length, 100)
  })

  it('knows the plain list from a query, and round-trips to URL parameters', () => {
    assert.ok(isPlainBlogIndexQuery(query({ page: 5 })))
    assert.ok(!isPlainBlogIndexQuery(query({ sort: 'oldest' })))
    const q = query({ q: 'cost', topic: 'buying', sort: 'title', page: 2 })
    assert.equal(blogIndexSearchParams(q).toString(), 'q=cost&topic=buying&sort=title&page=2')
    assert.deepEqual(parseBlogIndexQuery(Object.fromEntries(blogIndexSearchParams(q))), q)
    assert.equal(blogIndexSearchParams(q, { topic: '', page: 1 }).toString(), 'q=cost&sort=title')
  })
})

describe('queryBlogIndex', () => {
  it('searches title and excerpt, every word, any order, partial words', () => {
    const r = queryBlogIndex(list, query({ q: 'houston PRICE' }))
    assert.deepEqual(r.items.map((item) => item.path), ['/shipping-container-prices-houston'])
    assert.equal(queryBlogIndex(list, query({ q: 'contain bar' })).total, 1)
    assert.equal(queryBlogIndex(list, query({ q: 'houston nothing-like-this' })).total, 0)
  })

  it('finds both old and new posts', () => {
    const sources = new Set(queryBlogIndex(list, query({ q: 'store' })).items.map((item) => item.source))
    assert.ok(sources.has('backend'))
    assert.ok(queryBlogIndex(list, query({ q: 'rent' })).items.some((item) => item.source === 'wordpress'))
  })

  it('puts title matches before excerpt-only matches', () => {
    // "edited" is in one title; "new" is in every backend excerpt ("New: …").
    const r = queryBlogIndex(list, query({ q: 'new' }))
    assert.equal(r.items[0].path, '/new-york-pools')
  })

  it('filters by topic, city and year, together', () => {
    assert.ok(queryBlogIndex(list, query({ topic: 'rent-to-own' })).items.every((item) => topicsOf(item).includes('rent-to-own')))
    assert.deepEqual(queryBlogIndex(list, query({ city: 'houston' })).items.map((item) => item.path), ['/shipping-container-prices-houston'])
    assert.ok(queryBlogIndex(list, query({ year: '2023' })).items.every((item) => item.date.startsWith('2023')))
    assert.equal(queryBlogIndex(list, query({ city: 'houston', year: '2023' })).total, 0)
  })

  it('sorts newest, oldest and by title both ways', () => {
    const dates = (sort: BlogIndexQuery['sort']) => queryBlogIndex(list, query({ sort, pageSize: 48 })).items.map((item) => item.date)
    assert.deepEqual(dates('newest'), [...dates('newest')].sort().reverse())
    assert.deepEqual(dates('oldest'), [...dates('oldest')].sort())
    const titles = queryBlogIndex(list, query({ sort: 'title', pageSize: 48 })).items.map((item) => item.title)
    assert.equal(titles[0], 'Alpha Same Day')
    assert.equal(queryBlogIndex(list, query({ sort: '-title', pageSize: 48 })).items.at(-1)?.title, 'Alpha Same Day')
  })

  it('pages, and says when a page is past the end', () => {
    const p1 = queryBlogIndex(list, query({ pageSize: 3 }))
    const p2 = queryBlogIndex(list, query({ pageSize: 3, page: 2 }))
    assert.equal(p1.total, list.length)
    assert.equal(p1.totalPages, Math.ceil(list.length / 3))
    assert.equal(p1.items.length, 3)
    assert.ok(!p2.items.some((item) => p1.items.includes(item)))
    const past = queryBlogIndex(list, query({ page: 99 }))
    assert.deepEqual(past.items, [])
    assert.equal(past.page, 99)
  })

  it('counts each filter option against the rest of the query', () => {
    const r = queryBlogIndex(list, query({ city: 'houston' }))
    assert.equal(r.facets.topic.find((f) => f.value === 'buying')?.count, 1)
    assert.equal(r.facets.topic.find((f) => f.value === 'reefer')?.count, 0)
    // The city counts ignore the chosen city, so the others stay pickable.
    assert.equal(r.facets.city.find((f) => f.value === 'chicago')?.count, 1)
    assert.ok(r.facets.year.every((f) => /^\d{4}$/.test(f.value)))
    // Only cities some post names are listed.
    assert.ok(!r.facets.city.some((f) => f.value === 'winnipeg'))
  })
})

describe('listing page URLs', async () => {
  const { BLOG_LIST_PAGE_PATH, isNativePath } = await import('@/config/routes')

  it('claims page 1 and any numbered page, past the archive too', () => {
    for (const path of ['/shipping-containers-blogs', '/shipping-containers-blogs/', '/shipping-containers-blogs/2', '/shipping-containers-blogs/46/', '/shipping-containers-blogs/47', '/shipping-containers-blogs/120']) {
      assert.ok(isNativePath(path), path)
    }
  })

  it('does not claim a second spelling of a page, or anything else under it', () => {
    for (const path of ['/shipping-containers-blogs/1', '/shipping-containers-blogs/02', '/shipping-containers-blogs/0', '/shipping-containers-blogs/page/2', '/shipping-containers-blogs/x']) {
      assert.ok(!BLOG_LIST_PAGE_PATH.test(path), path)
    }
  })
})

describe('the old /blogs list redirect', async () => {
  const { oldBlogsListTarget } = await import('@/lib/blogIndex')
  const to = (qs: string) => oldBlogsListTarget(new URLSearchParams(qs))

  it('sends the plain list to the listing, keeping its page', () => {
    assert.equal(to(''), '/shipping-containers-blogs/')
    assert.equal(to('page=3'), '/shipping-containers-blogs/3/')
    assert.equal(to('category=news'), '/shipping-containers-blogs/', 'no post had a category')
  })

  it('turns a search, sort or page size into the search page', () => {
    assert.equal(to('search=reefer&page=2'), '/shipping-containers-blogs/search/?q=reefer&page=2')
    assert.equal(to('ordering=title'), '/shipping-containers-blogs/search/?sort=title')
    assert.equal(to('ordering=published_at'), '/shipping-containers-blogs/search/?sort=oldest')
    assert.equal(to('ordering=-published_at'), '/shipping-containers-blogs/')
    assert.equal(to('per_page=24'), '/shipping-containers-blogs/search/?page_size=24')
  })

  it('ignores junk', () => {
    assert.equal(to('ordering=evil&page=abc&search=%20%20'), '/shipping-containers-blogs/')
  })
})
