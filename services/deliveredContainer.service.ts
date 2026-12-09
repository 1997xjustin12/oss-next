import { cacheLife, cacheTag } from 'next/cache'
import { CACHE_TAGS, SHELL_OUTAGE_CACHE_LIFE } from '@/config/cache'
import { DEPOT_SNAPSHOT } from '@/config/depotCoordinates'
import { visitorAuthHeaders } from '@/lib/backendAuth'
import { depotFamily, filterByDepots, fromBackendRecord, hasDeliveredPhoto, sortDelivered } from '@/lib/deliveredContainers'
import type { DeliveredContainer } from '@/types/deliveredContainer'

/**
 * "Recently Delivered Containers", from the backend (since 2026-12-09):
 * `GET /api/delivered-containers/`, managed in the backend's admin. It holds
 * the 616 WordPress deliveries the site used to keep itself (identical titles,
 * dates, places, photos and depots, checked 2026-12-09) and whatever the
 * backend adds.
 *
 * The backend pages the Django REST way (`{ count, next, previous, results }`,
 * at most 100 a page) and needs the API key and the store (`X-Store-Domain`).
 * Store-wide, not per visitor: sent with no visitor address (`ip: null`).
 *
 * One list for the whole site, filtered per depot here: a location page shows
 * its depot's deliveries and those of the virtual depots it serves
 * (config/depotCoordinates.ts), which the backend's `?depot=` filter does not.
 */

const BACKEND = (process.env.NEXT_OSS_BACKEND_URL ?? '').replace(/\/+$/, '')
const STORE_DOMAIN = process.env.NEXT_PUBLIC_STORE_DOMAIN ?? ''
const TIMEOUT_MS = 10_000
const PAGE_SIZE = 100
/** Pages walked at most (5,000 records): a guard against a `next` that never ends. */
const MAX_PAGES = 50

/** Every record the backend lists, as cards. Throws when it can't be read, so a failure is never cached as an empty list. */
async function readDeliveredRecords(): Promise<DeliveredContainer[]> {
  if (!BACKEND) throw new Error('NEXT_OSS_BACKEND_URL is not set')
  const headers = { Accept: 'application/json', 'X-Store-Domain': STORE_DOMAIN, ...(await visitorAuthHeaders({ ip: null })) }

  const out: DeliveredContainer[] = []
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = new URL(`${BACKEND}/api/delivered-containers/`)
    url.searchParams.set('page', String(page))
    url.searchParams.set('page_size', String(PAGE_SIZE))
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' })
    // Django answers a page past the end with 404 "Invalid page": the end, not a failure.
    if (res.status === 404 && page > 1) break
    if (!res.ok) throw new Error(`delivered containers: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`)

    const body = (await res.json()) as { next?: unknown; results?: unknown }
    if (!Array.isArray(body.results)) throw new Error('delivered containers: unexpected answer')
    for (const raw of body.results) {
      const card = raw && typeof raw === 'object' ? fromBackendRecord(raw as Record<string, unknown>) : null
      if (card) out.push(card)
    }
    if (!body.next || !body.results.length) break
  }
  return out
}

/**
 * Every delivery to show, newest first, photo only. Cached for hours and
 * shared by every visitor; Admin → Cache's "Delivered Containers" (or the
 * backend, POST /api/revalidate {"tag":"delivered"}) refreshes it at once.
 * When the backend can't be read the sections hide, and the empty list is kept
 * only briefly so they return soon.
 */
export async function getDeliveredContainers(): Promise<DeliveredContainer[]> {
  'use cache'
  cacheTag(CACHE_TAGS.ALL, CACHE_TAGS.DELIVERED)

  try {
    const list = await readDeliveredRecords()
    cacheLife('hours')
    // Only deliveries with a photo reach the site; every section reads them from here.
    return sortDelivered(list).filter(hasDeliveredPhoto)
  } catch (err) {
    console.error('[delivered] backend delivered containers unavailable:', err)
    cacheLife(SHELL_OUTAGE_CACHE_LIFE)
    return []
  }
}

/** The deliveries for a location page: its depot's, and those of the virtual depots it serves. */
export async function getDeliveredForDepot(depotId: number): Promise<DeliveredContainer[]> {
  return filterByDepots(await getDeliveredContainers(), depotFamily(depotId, DEPOT_SNAPSHOT))
}
