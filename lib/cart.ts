import type { Cart, CartItem, CartLineItem, CreateCartPayload } from '@/types/cart'
import type { User } from '@/types/user'

// Shipping containers ship from a physical depot — mixing two locations in
// one order breaks the single-delivery flow, so only one location may be in
// the cart's container line items at a time.
export function findLocationConflict(
  cart: Cart,
  candidate: { isContainer?: boolean; location?: string },
): CartItem | undefined {
  if (!candidate.isContainer || !candidate.location) return undefined
  return cart.items.find(
    (item) => item.isContainer && item.location && item.location !== candidate.location,
  )
}

// ── Location conflict prompt ─────────────────────────────────────────────────
//
// One modal, mounted once inside CartProvider, answers every attempt to break
// the rule above — adding a container from another depot, or moving the
// visitor's ZIP to another depot while the cart holds one. Triggered by event
// rather than rendered per page, so nothing that can cause a conflict has to
// know how to show one: the ZIP inputs never did, and two add-to-cart surfaces
// each carried their own copy of the modal.

export const CART_LOCATION_CONFLICT_EVENT = 'oss:cart-location-conflict'

export type CartLocationConflictRequest = {
  /** The depot the cart's containers ship from. */
  currentLocation: string
  /** The depot the blocked action would have moved to. */
  newLocation: string
  /** What was blocked — the modal words itself, and offers actions, to fit. */
  reason: 'add' | 'zip'
  /**
   * Finish the blocked action once the cart has been cleared. The prompt runs
   * it only after the cleared cart has actually rendered, so a guard that reads
   * the cart sees it empty rather than the stale copy that blocked it.
   */
  retry?: () => void
}

export function requestCartLocationConflict(request: CartLocationConflictRequest): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CART_LOCATION_CONFLICT_EVENT, { detail: request }))
}

// The product's real numeric id. This used to send `objectID`, which is only
// the same number by coincidence — for a line rebuilt from the saved cart it
// was the SKU, and the backend refused the entire request over it ("A valid
// integer is required"). `objectID` stays as the fallback for the lines that
// have no `product_id` field, and only when it is a whole number.
function lineProductId(rawHit: NonNullable<CartItem['rawHit']>): number | string {
  const productId = Number(rawHit.product_id)
  if (Number.isInteger(productId) && productId > 0) return productId
  const objectId = Number(rawHit.objectID)
  if (Number.isInteger(objectId) && objectId > 0) return objectId
  return rawHit.objectID
}

// ── Guest cart merge at login ────────────────────────────────────────────────

export const CART_MERGE_NOTICE_EVENT = 'oss:cart-merge-notice'

export type CartMergeNotice = {
  /** Saved containers taken out because they ship from another depot. */
  removed: CartItem[]
  /** The depot of the containers the visitor added while signed out. */
  keptLocation: string
}

/** Tell the visitor which saved lines the login merge removed — see CartMergeNoticeHost. */
export function announceCartMergeRemovals(notice: CartMergeNotice): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CART_MERGE_NOTICE_EVENT, { detail: notice }))
}

const isSameProduct = (a: CartItem, b: CartItem) =>
  a.id === b.id || (!!a.sku && !!b.sku && a.sku.toLowerCase() === b.sku.toLowerCase())

/**
 * Combine the account's saved cart with what the visitor added while signed out.
 *
 * Replaces "the saved cart wins", which silently threw away a container chosen
 * as a guest at exactly the moment they signed in to buy it (decision
 * 2026-09-14):
 *
 * - Nothing added while signed out (every reload of a signed-in page): the saved
 *   cart, unchanged — the local cart already mirrors it.
 * - Saved cart empty: the local cart, as it is.
 * - Otherwise: every saved line, plus each line's `guestQuantity` on top of it
 *   (same product: quantities add), plus any guest line the saved cart lacks.
 * - One depot per order: the guest's containers are the current intent, so
 *   saved containers from another depot are removed and returned in `removed`
 *   so the visitor can be told. Accessories are never removed.
 *
 * Always returns lines with `guestQuantity` cleared, so the merge happens once.
 */
export function mergeGuestCartIntoSaved(
  saved: CartItem[],
  local: CartItem[],
): { items: CartItem[]; removed: CartItem[]; keptLocation: string | null } {
  const strip = (items: CartItem[]) => items.map((item) => ({ ...item, guestQuantity: undefined }))
  const guest = local.filter((item) => (item.guestQuantity ?? 0) > 0)

  if (guest.length === 0) return { items: saved, removed: [], keptLocation: null }
  if (saved.length === 0) return { items: strip(local), removed: [], keptLocation: null }

  const merged: CartItem[] = saved.map((line) => {
    const match = guest.find((g) => isSameProduct(g, line))
    return match ? { ...line, quantity: line.quantity + (match.guestQuantity ?? 0) } : line
  })
  for (const g of guest) {
    if (!saved.some((line) => isSameProduct(g, line))) merged.push(g)
  }

  const keptLocation = guest.find((g) => g.isContainer && g.location)?.location ?? null
  const removed = keptLocation
    ? merged.filter((line) => line.isContainer && !!line.location && line.location !== keptLocation)
    : []

  return { items: strip(merged.filter((line) => !removed.includes(line))), removed, keptLocation }
}

/**
 * Can this line be priced and ordered? Only with its catalogue product: a
 * whole-number product id the backend accepts. A line saved by an older
 * version of the site has no product at all, and a saved-cart line whose
 * catalogue lookup failed carries only its SKU, over which the backend refuses
 * the whole request ("A valid integer is required"). Checkout asks for such a
 * line to be removed rather than waiting on, or sending, a total it can't get.
 */
export function isOrderableLine(item: CartItem): boolean {
  return !!item.rawHit && typeof lineProductId(item.rawHit) === 'number'
}

/** What cart, quote and checkout say instead of a total while such a line is in the cart. */
export const UNORDERABLE_LINE_NOTICE = 'An item in your cart is no longer available. Please remove it to continue.'

// Backend create/update expect the full raw hit + quantity per item
// (CartLineItem), not the simplified shape CartContext keeps for display.
// Items missing rawHit (legacy localStorage carts saved before that field
// existed) are dropped — they sync correctly once removed and re-added.
//
// `product_id` is required by /api/cart/update specifically — confirmed
// against a real 400 ("This field is required.") on 2026-07-14; /api/cart/create
// doesn't enforce it, but sending it on both keeps the two payloads consistent.
export function cartItemsToLineItems(items: CartItem[]): CartLineItem[] {
  return items
    .filter((item): item is CartItem & { rawHit: NonNullable<CartItem['rawHit']> } => !!item.rawHit)
    .map((item) => ({ ...item.rawHit, product_id: lineProductId(item.rawHit), quantity: item.quantity }))
}

// Maps a normalized User (with its nested profile) onto /api/cart/create's
// billing_*/shipping_* fields — same field mapping as the reference app's
// own userProfileToCart, just reading from our already-normalized
// User/UserProfile shape instead of the raw backend object directly.
// Client-safe (no server-only env vars) since CartContext calls this too.
export function userProfileToCart(user: User): Omit<CreateCartPayload, 'items'> {
  const profile = user.profile ?? {}

  return {
    billing_address: profile.billingAddress ?? '',
    billing_city: profile.billingCity ?? '',
    billing_country: profile.billingCountry ?? '',
    billing_email: user.email,
    billing_first_name: user.firstName ?? '',
    billing_last_name: user.lastName ?? '',
    billing_phone: profile.phone ?? '',
    billing_province: profile.billingState ?? '',
    billing_zip_code: profile.billingZip ?? '',
    shipping_address: profile.shippingAddress ?? '',
    shipping_city: profile.shippingCity ?? '',
    shipping_country: profile.shippingCountry ?? '',
    shipping_email: user.email,
    shipping_first_name: user.firstName ?? '',
    shipping_last_name: user.lastName ?? '',
    shipping_phone: profile.phone ?? '',
    shipping_province: profile.shippingState ?? '',
    shipping_zip_code: profile.shippingZip ?? '',
  }
}
