import { NextRequest, NextResponse } from 'next/server'
import { currentPath } from '@/lib/currentPath'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { ROUTES } from '@/config/routes'

type Entry = Record<string, unknown> & { path?: unknown; handle?: unknown }

/**
 * The backend's answer, with this site's addresses. It is shared by several
 * storefronts, so its patterns don't describe this one: products as
 * `/{brand_slug}/product/{handle}` with no brand (this site: `/product/{handle}/`),
 * and pages by addresses some of which the site now redirects. llms.txt points
 * agents here, so a wrong pattern was a broken link to every product (found
 * 2026-12-14). Every entry now carries its real `path`, slash included; pages
 * listed twice under an old and a new address appear once.
 */
async function toSiteUrls(data: unknown): Promise<unknown> {
  if (!data || typeof data !== 'object') return data
  const body = { ...(data as Record<string, unknown>) }

  if (Array.isArray(body.products)) {
    body.products = (body.products as Entry[]).map((product) =>
      typeof product.handle === 'string' && product.handle ? { ...product, path: ROUTES.PRODUCT(product.handle) } : product,
    )
  }

  if (Array.isArray(body.pages)) {
    const seen = new Set<string>()
    const pages: Entry[] = []
    for (const page of body.pages as Entry[]) {
      if (typeof page.path !== 'string' || !page.path) {
        pages.push(page)
        continue
      }
      const path = withTrailingSlash(await currentPath(page.path))
      if (seen.has(path)) continue
      seen.add(path)
      pages.push({ ...page, path })
    }
    body.pages = pages
    if (body.counts && typeof body.counts === 'object') body.counts = { ...(body.counts as object), pages: pages.length }
  }

  body.patterns = { page: '{path}', product: '/product/{handle}/' }
  return body
}

/**
 * Public proxy for the backend sitemap endpoint
 * (`{BACKEND}/api/sitemap/?type=...`).
 *
 *   GET /api/sitemap?type=products   → the backend JSON (URLs + lastmod)
 *
 * The backend route is key-protected; this attaches the Api-Key server-side so
 * the key never reaches the browser, and returns the data unauthenticated so it
 * can be shared / consumed by external tools. It's sitemap data (public URLs),
 * not sensitive.
 *
 * NOTE: this is a URL/lastmod feed, NOT a Google Merchant product feed —
 * Merchant needs price/image/availability per item, which this doesn't carry.
 */

const BACKEND = (process.env.NEXT_OSS_BACKEND_URL ?? '').replace(/\/+$/, '')
const API_KEY = process.env.NEXT_OSS_BACKEND_KEY
const STORE_DOMAIN = process.env.NEXT_PUBLIC_STORE_DOMAIN

// Types the backend understands. Guards against forwarding arbitrary values.
const ALLOWED_TYPES = new Set(['products', 'page'])
const CACHE_SECONDS = 3600

export async function GET(request: NextRequest) {
  const type = request.nextUrl.searchParams.get('type') ?? 'products'
  if (!ALLOWED_TYPES.has(type)) {
    return NextResponse.json(
      { error: `Unknown type "${type}". Allowed: ${[...ALLOWED_TYPES].join(', ')}.` },
      { status: 400 },
    )
  }

  try {
    const res = await fetch(`${BACKEND}/api/sitemap/?type=${encodeURIComponent(type)}`, {
      headers: {
        Authorization: `Api-Key ${API_KEY}`,
        'X-Store-Domain': STORE_DOMAIN ?? '',
      },
      signal: AbortSignal.timeout(20_000),
      // Cache the upstream fetch — sitemap data changes slowly.
      next: { revalidate: CACHE_SECONDS },
    })

    if (!res.ok) {
      console.error(`[/api/sitemap] upstream ${res.status} for type=${type}`)
      return NextResponse.json({ error: `Upstream returned ${res.status}.` }, { status: 502 })
    }

    const data = await toSiteUrls(await res.json())
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': `public, max-age=${CACHE_SECONDS}, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=86400`,
      },
    })
  } catch (err) {
    console.error('[/api/sitemap] fetch failed:', err)
    return NextResponse.json({ error: 'Sitemap source is unavailable.' }, { status: 502 })
  }
}
