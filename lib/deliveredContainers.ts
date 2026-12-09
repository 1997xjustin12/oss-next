import type { Depot } from '@/types/depot'
import type { DeliveredContainer } from '@/types/deliveredContainer'

/**
 * "Recently Delivered Containers": the backend's records
 * (GET /api/delivered-containers/, since 2026-12-09) in the shape the cards
 * show, and filtered to a depot. Pure; the read is in
 * services/deliveredContainer.service.ts. The records, their depots and photos
 * are managed in the backend's admin.
 */

/** The depot fields this needs, so tests can pass a few records. */
type DepotLike = Pick<Depot, 'id'> & { satellites?: readonly { id: number }[] }

/** Where a photo may live: the hosts next.config.ts lets next/image load. */
export const DELIVERED_IMAGE_HOSTS = ['onsite-cdn.sfo3.cdn.digitaloceanspaces.com', 'bbq-spaces.sfo3.cdn.digitaloceanspaces.com'] as const

type Raw = Record<string, unknown>

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)
const obj = (v: unknown): Raw | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : null)

/** A photo next/image can load (https, on a CDN in DELIVERED_IMAGE_HOSTS), or null. */
function deliveredImage(v: unknown): string | null {
  const s = text(v)
  if (!s) return null
  try {
    const url = new URL(s)
    return url.protocol === 'https:' && (DELIVERED_IMAGE_HOSTS as readonly string[]).includes(url.hostname) ? s : null
  } catch {
    return null
  }
}

/**
 * One backend record → the card's shape, or null when it lacks an id, a
 * title or a real date. The backend's fields:
 *
 *   { id, reference, source, title, delivered_on: "YYYY-MM-DD", location,
 *     depot: { id, external_id, title } | null, image }
 *
 * `depot.id` is the depot id the site uses (config/depotCoordinates.ts).
 * `reference` (e.g. `wp-2026-11-…`) is the stable id; the numeric `id` is the
 * fallback. Only these fields are read, so nothing else a record may carry
 * reaches the page.
 */
export function fromBackendRecord(raw: Raw): DeliveredContainer | null {
  const id = text(raw.reference) ?? (typeof raw.id === 'number' ? `dc-${raw.id}` : text(raw.id))
  const title = text(raw.title)
  const deliveredOn = text(raw.delivered_on)
  if (!id || !title || !deliveredOn || !/^\d{4}-\d{2}-\d{2}$/.test(deliveredOn)) return null
  if (Number.isNaN(new Date(`${deliveredOn}T00:00:00Z`).getTime())) return null

  const depotId = obj(raw.depot)?.id
  return {
    id,
    source: text(raw.source) ?? 'backend',
    title,
    deliveredOn,
    location: text(raw.location) ?? '',
    depotId: typeof depotId === 'number' && Number.isInteger(depotId) ? depotId : null,
    image: deliveredImage(raw.image),
  }
}

/** Newest first; a repeated id is kept once. */
export function sortDelivered(list: readonly DeliveredContainer[]): DeliveredContainer[] {
  const byId = new Map<string, DeliveredContainer>()
  for (const r of list) if (!byId.has(r.id)) byId.set(r.id, r)
  return [...byId.values()].sort((a, b) => b.deliveredOn.localeCompare(a.deliveredOn) || a.id.localeCompare(b.id))
}

/**
 * Whether a delivery may be shown on the site: only with a photo (since
 * 2026-11-18; a card without one was an empty grey square). Applied where the
 * site reads the list (getDeliveredContainers), so every section follows.
 */
export function hasDeliveredPhoto(record: Pick<DeliveredContainer, 'image'>): boolean {
  return !!record.image?.trim()
}

/** A depot and the virtual depots it serves: what a location page's deliveries are filtered to. */
export function depotFamily(depotId: number, depots: readonly DepotLike[]): Set<number> {
  const depot = depots.find((d) => d.id === depotId)
  return new Set([depotId, ...(depot?.satellites ?? []).map((s) => s.id)])
}

/** Only the records delivered from these depots. */
export function filterByDepots(list: readonly DeliveredContainer[], depotIds: ReadonlySet<number>): DeliveredContainer[] {
  return list.filter((r) => r.depotId !== null && depotIds.has(r.depotId))
}

/** "2026-11-09" → "November 9, 2026", as the WordPress cards read. */
export function formatDeliveredOn(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}
