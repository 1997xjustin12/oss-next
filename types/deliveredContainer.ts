/**
 * "Recently Delivered Containers": one delivery as the site shows it.
 *
 * The records come from the backend, GET /api/delivered-containers/ (since
 * 2026-12-09; services/deliveredContainer.service.ts), turned into this shape
 * by lib/deliveredContainers.ts fromBackendRecord. Only what the card shows: no
 * customer, address or order detail is carried, whatever the backend sends.
 */
export type DeliveredContainer = {
  /** The backend's `reference` (e.g. `wp-2026-11-…`), stable across edits. */
  id: string
  /** Where the backend says it came from: `archive` (the WordPress records), `order`, … */
  source: string
  /** The card's first line: "Used 40' High Cube", "Shipping Containers Portland Oregon". */
  title: string
  /** The delivery date, `YYYY-MM-DD`. */
  deliveredOn: string
  /** The place as the card shows it: "Long Beach", "Atlanta, GA". */
  location: string
  /**
   * The depot it was delivered from (config/depotCoordinates.ts ids, the
   * backend's `depot.id`). Null when the backend has none: the record then
   * shows on no location page.
   */
  depotId: number | null
  /**
   * The photo, an https URL on the CDN. A record without one is never shown
   * on the site (hasDeliveredPhoto).
   */
  image: string | null
}
