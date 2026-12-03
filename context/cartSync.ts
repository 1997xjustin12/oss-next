import { cartItemsToLineItems, userProfileToCart } from '@/lib/cart'
import { getGuestEmail } from '@/lib/guestCapture'
import { getCustomFieldValue, isContainerHit } from '@/lib/pricing'
import type { Cart, CartItem } from '@/types/cart'
import type { ProductHit } from '@/types/product'
import type { User } from '@/types/user'
import type { Action } from './cartActions'

type SyncDispatch = (action: Action) => void

// ── Parsing the server's active-cart response ────────────────────────────────
// Confirmed against a real logged-in session (2026-07-14) — the backend does
// NOT echo back the ES hit we sent (no objectID/title/sale_price/images).
// It reshapes every item into its own schema: product_sku/product_title/
// unit_price/product_image_url/custom_fields. product_sku is the only stable
// cross-session identifier it gives back, so restored items are keyed by SKU
// instead of objectID — see the ADD_ITEM dedup fallback in CartContext.tsx.
// There's also no `reference_number` field at all (stays undefined below).

type ParsedServerCart = {
  items: CartItem[]
  cartId?: string
  referenceNumber?: string
  updatedAt?: string
  isAbandoned?: string | null
}

function lineItemToCartItem(raw: Record<string, unknown>): CartItem | null {
  const sku = raw.product_sku
  if (typeof sku !== 'string' || !sku) return null

  const quantity = typeof raw.quantity === 'number' ? raw.quantity : 1
  const title = typeof raw.product_title === 'string' && raw.product_title ? raw.product_title : sku
  const priceStr = typeof raw.unit_price === 'string' ? raw.unit_price : raw.product_price
  const price = typeof priceStr === 'string' ? parseFloat(priceStr) : 0
  const image = typeof raw.product_image_url === 'string' ? raw.product_image_url : undefined
  const customFields = Array.isArray(raw.custom_fields) ? raw.custom_fields : []

  // Not a faithful ES hit — just enough for cartItemsToLineItems() to still
  // include this item in future create/update payloads instead of silently
  // dropping it (it filters out items with no rawHit at all).
  const rawHit = {
    objectID: sku,
    title,
    sale_price: Number.isFinite(price) ? price : 0,
    images: image ? [{ src: image }] : [],
    custom_fields: customFields,
  }

  return {
    id: sku,
    name: title,
    price: Number.isFinite(price) ? price : 0,
    quantity,
    sku,
    image,
    rawHit,
  }
}

export function parseServerCart(data: unknown): ParsedServerCart | null {
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  const rawItems = Array.isArray(d.items) ? d.items : []

  const items = rawItems
    .filter((raw): raw is Record<string, unknown> => !!raw && typeof raw === 'object')
    .map(lineItemToCartItem)
    .filter((item): item is CartItem => !!item)

  return {
    items,
    cartId: typeof d.cart_id === 'string' ? d.cart_id : undefined,
    referenceNumber: typeof d.reference_number === 'string' ? d.reference_number : undefined,
    updatedAt: typeof d.updated_at === 'string' ? d.updated_at : undefined,
    isAbandoned: typeof d.is_abandoned === 'string' ? d.is_abandoned : null,
  }
}

// ── Rebuilding restored lines from the catalogue ─────────────────────────────
//
// parseServerCart can only give a restored line its SKU, so it stands the SKU
// in for the id — and every later save sent that SKU as `product_id`. The
// backend refused the whole request ("A valid integer is required"), so a
// signed-in customer whose cart had ever been restored could no longer save
// it, and their order total failed at checkout. Restored lines also lost
// `isContainer` and `location`, which let a restored container slip past the
// one-depot-per-order rule.
//
// Found by the e2e journeys (tests/e2e/registered.spec.ts), on the test
// account's own saved cart.

/** Does this line already carry a real catalogue product? */
function hasRealProduct(item: CartItem): boolean {
  const id = Number(item.rawHit?.product_id)
  return Number.isInteger(id) && id > 0
}

/**
 * Swap each restored line for the real catalogue product, found by SKU — built
 * exactly as a fresh add-to-cart builds it, so the line saves, totals and obeys
 * the location rule like any other. Quantity is kept from the saved cart.
 *
 * A line whose product is no longer in the catalogue is dropped: it cannot be
 * ordered, and one unresolvable line would make the backend refuse the rest.
 * If the lookup itself fails, the lines are returned untouched — no worse than
 * before, and the next restore tries again.
 */
export async function rebuildRestoredItems(items: CartItem[]): Promise<CartItem[]> {
  const pending = items.filter((item) => !hasRealProduct(item) && item.sku)
  if (pending.length === 0) return items

  let products: ProductHit[]
  try {
    const skus = pending.map((item) => item.sku!).join(',')
    const res = await fetch(`/api/products/by-skus?skus=${encodeURIComponent(skus)}`)
    if (!res.ok) return items
    products = ((await res.json()) as { products?: ProductHit[] }).products ?? []
  } catch {
    return items
  }

  const bySku = new Map<string, ProductHit>()
  for (const product of products) {
    for (const variant of product.variants ?? []) {
      if (variant?.sku) bySku.set(String(variant.sku).toLowerCase(), product)
    }
  }

  const rebuilt: CartItem[] = []
  for (const item of items) {
    if (hasRealProduct(item)) {
      rebuilt.push(item)
      continue
    }
    const product = item.sku ? bySku.get(item.sku.toLowerCase()) : undefined
    if (!product) {
      console.warn('[cart] dropped a restored line no longer in the catalogue:', item.sku)
      continue
    }
    const isContainer = isContainerHit(product)
    rebuilt.push({
      id: product.objectID,
      name: product.title,
      price: product.sale_price,
      quantity: item.quantity,
      sku: item.sku,
      image: product.images?.[0]?.src ?? item.image,
      rawHit: product,
      ...(isContainer
        ? {
            isContainer: true,
            location: getCustomFieldValue(product, 'location'),
            size: getCustomFieldValue(product, 'length_width'),
            condition: getCustomFieldValue(product, 'condition'),
          }
        : {}),
    })
  }
  return rebuilt
}

/** Today's catalogue price for each line, by line id. Empty when it cannot be read. */
export async function fetchLinePrices(items: CartItem[]): Promise<Record<string, number>> {
  const lines = cartItemsToLineItems(items) as unknown as { objectID?: string; product_id: number | string }[]
  const idOf = new Map<string, string>()
  items.filter((item) => item.rawHit).forEach((item, i) => idOf.set(String(lines[i].product_id), item.id))
  if (idOf.size === 0) return {}
  try {
    const res = await fetch(`/api/products/by-ids?ids=${encodeURIComponent([...idOf.keys()].join(','))}`)
    if (!res.ok) return {}
    const { products = [] } = (await res.json()) as { products?: ProductHit[] }
    const prices: Record<string, number> = {}
    for (const product of products) {
      const lineId = idOf.get(String((product as unknown as { product_id?: unknown }).product_id))
      const price = Number(product.sale_price)
      if (lineId && Number.isFinite(price) && price > 0) prices[lineId] = price
    }
    return prices
  } catch {
    return {}
  }
}

// ── Core create/update/close sync ────────────────────────────────────────────

async function createServerCart(cart: Cart, token: string, user: User, dispatch: SyncDispatch): Promise<boolean> {
  const res = await fetch('/api/cart/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...userProfileToCart(user), items: cartItemsToLineItems(cart.items) }),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) return false

  dispatch({
    type: 'SET_SERVER_META',
    payload: { cartId: data?.cart_id, referenceNumber: data?.reference_number },
  })
  return true
}

/** Replace the saved cart's lines. True when the backend had a cart to update. */
async function updateServerCart(cart: Cart, token: string, dispatch: SyncDispatch): Promise<boolean> {
  const res = await fetch('/api/cart/update', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ items: cartItemsToLineItems(cart.items) }),
  })
  if (!res.ok) return false
  // `{ message, cart: { cart_id, … } }`: learn the id when the browser had lost it.
  const data = (await res.json().catch(() => null)) as { cart?: { cart_id?: unknown } } | null
  const cartId = data?.cart?.cart_id
  if (!cart.cartId && typeof cartId === 'string') dispatch({ type: 'SET_SERVER_META', payload: { cartId } })
  return true
}

// Bearer token alone identifies "the" active cart server-side — no cart_id
// needs to travel in the update/close request bodies (confirmed against the
// reference app's own frontend call sites, not from reading Django source).
//
// So the browser's copy of the cart_id is never a precondition (2026-12-02).
// It can be missing while the backend still holds a saved cart: a create that
// failed, a reset on sign-out, an id never learned. Requiring it meant an
// emptied cart never closed the saved one, and edits never reached it, so the
// next page load merged the old lines straight back ("the same 4 containers
// from Atlanta keep returning"). Now: emptying always closes; edits update the
// saved cart, and create one only when there is none.
//
// `emptied`: the cart had lines in this session and now has none (removed, or
// cleared after an order). Only then is an empty cart a reason to close: a page
// that merely starts empty (a new device, before the saved cart has loaded)
// must not close the saved cart it is about to restore.
export async function syncCartToBackend(
  cart: Cart,
  token: string,
  user: User,
  dispatch: SyncDispatch,
  { emptied = false }: { emptied?: boolean } = {},
): Promise<void> {
  try {
    if (cart.items.length === 0) {
      if (!emptied && !cart.cartId) return
      // No saved cart to close is an answer too (the backend says so with a 4xx); either way it is gone.
      await fetch('/api/cart/close', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
      if (cart.cartId || cart.referenceNumber || cart.isAbandoned) dispatch({ type: 'RESET_SERVER_CART' })
      return
    }

    if (cart.isAbandoned) {
      // Resuming a previously abandoned cart — drop the old cart_id and
      // create fresh rather than reviving/updating the flagged one, same as
      // the reference app's resetAbandonedCart. If the backend will not open
      // a second cart, the lines still go onto the one it holds.
      dispatch({ type: 'RESET_SERVER_CART' })
      if (!(await createServerCart(cart, token, user, dispatch))) await updateServerCart(cart, token, dispatch)
      return
    }

    // The saved cart first: create only when the backend has none to update.
    if (!(await updateServerCart(cart, token, dispatch)) && !cart.cartId) {
      await createServerCart(cart, token, user, dispatch)
    }
  } catch {
    // Best-effort — the local cart already reflects the user's intent
    // regardless of whether the backend call succeeded.
  }
}

// ── Abandoned-cart notify ────────────────────────────────────────────────────

// Guests never get a Django cart_id (/api/cart/* is logged-in only), so
// there's no name/address on file for them the way there is for a logged-in
// user's profile — the captured guest email (see components/layout/
// GuestCartCapture.tsx) is the only contact info a guest notify can carry.
function buildAbandonedCartPayload(cart: Cart, user: User | null) {
  const guestEmail = user ? undefined : getGuestEmail()

  return {
    cart_id: cart.cartId,
    abandoned_cart_id: cart.cartId,
    items: cartItemsToLineItems(cart.items),
    updated_at: cart.updatedAt,
    ...(user
      ? userProfileToCart(user)
      : guestEmail
        ? { billing_email: guestEmail, shipping_email: guestEmail }
        : {}),
  }
}

// Used for the "timed" (inactivity) and "forced" (logout) triggers — awaited,
// regular fetch. Returns the Redis-recorded abandoned-at timestamp on
// success, or null (network/backend failure, or nothing to notify).
export async function notifyAbandonedCart(
  cart: Cart,
  user: User | null,
  trigger: 'timed' | 'forced',
): Promise<string | null> {
  if (cart.items.length === 0) return null
  // Same early-exit the reference app uses ("no billing email yet" skips) —
  // a guest notify with no way to follow up isn't worth sending.
  if (!user && !getGuestEmail()) return null

  try {
    const res = await fetch('/api/abandoned-carts/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...buildAbandonedCartPayload(cart, user), trigger }),
    })
    const data = await res.json().catch(() => null)
    return data?.abandonedAt ?? null
  } catch {
    return null
  }
}

// Used for the tab-hide/close trigger — fire-and-forget via sendBeacon so it
// survives page unload. No response is read (or readable).
export function sendAbandonedCartBeacon(cart: Cart, user: User | null): void {
  if (cart.items.length === 0) return
  if (!user && !getGuestEmail()) return
  if (typeof navigator === 'undefined' || !navigator.sendBeacon) return

  const body = JSON.stringify({ ...buildAbandonedCartPayload(cart, user), trigger: 'beacon' })
  const blob = new Blob([body], { type: 'application/json' })
  navigator.sendBeacon('/api/abandoned-carts/create', blob)
}
