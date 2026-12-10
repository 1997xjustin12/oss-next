'use client'

import { createContext, useEffect, useReducer, useRef, useState } from 'react'
import { AddedToCartModal } from '@/components/cart/AddedToCartModal'
import { AddedToCartToast } from '@/components/cart/AddedToCartToast'
import type { CartNoticeMode } from '@/lib/cartNotice'
import { CartLocationConflictHost } from '@/components/cart/CartLocationConflictHost'
import { CartMergeNoticeHost } from '@/components/cart/CartMergeNoticeHost'
import { useAuth } from '@/hooks/useAuth'
import { isCartTimedOut } from '@/lib/cartAbandonment'
import { usePriceRefresh } from '@/hooks/usePriceRefresh'
import { fetchLinePrices, notifyAbandonedCart, parseServerCart, rebuildRestoredItems, sendAbandonedCartBeacon, syncCartToBackend } from './cartSync'
import { announceCartMergeRemovals, isOrderableLine, mergeGuestCartIntoSaved } from '@/lib/cart'
import type { Cart, CartItem } from '@/types/cart'

// ── Actions ───────────────────────────────────────────────────────────────────

// Defined in ./cartActions so cartSync can name it without importing this
// module back — see the note there. Imported for the reducer below and
// re-exported, because callers already reach for it here.
import type { Action } from './cartActions'
export type { Action }

// ── Context shape ─────────────────────────────────────────────────────────────

export interface CartContextValue {
  cart: Cart
  // `showModal` defaults to true — every add-to-cart triggers the global
  // "Added to Cart!" modal (components/cart/AddedToCartModal.tsx) unless a
  // caller explicitly opts out by passing `false`.
  addItem:    (item: CartItem, showModal?: boolean) => void
  removeItem: (id: string) => void
  updateQty:  (id: string, qty: number) => void
  clearCart:  () => void
}

export const CartContext = createContext<CartContextValue | null>(null)

// ── Reducer ───────────────────────────────────────────────────────────────────

function totals(items: CartItem[]) {
  return {
    totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
    totalPrice: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
  }
}

const EMPTY_CART: Cart = { items: [], totalItems: 0, totalPrice: 0 }
const STORAGE_KEY = 'oss-cart'
// Batches rapid mutations (repeated qty +/- clicks) into one backend sync
// call instead of firing one per click.
const SYNC_DEBOUNCE_MS = 800

function loadCart(): Cart {
  if (typeof window === 'undefined') return EMPTY_CART
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Cart) : EMPTY_CART
  } catch {
    return EMPTY_CART
  }
}

function reducer(state: Cart, action: Action): Cart {
  switch (action.type) {
    case 'ADD_ITEM': {
      // Falls back to matching by sku because an item restored from the
      // backend is keyed by sku (product_sku is the only stable identifier
      // it echoes back — see context/cartSync.ts), while a freshly-added
      // item from a PDP/PLP is keyed by its ES objectID. Without this,
      // re-adding a product already in a restored cart would create a
      // duplicate line instead of incrementing the existing one.
      const exists = state.items.find(i =>
        i.id === action.payload.id || (!!i.sku && !!action.payload.sku && i.sku === action.payload.sku),
      )
      // `guestQuantity` records how much was added while signed out, so the
      // login merge adds exactly that on top of the saved cart — see
      // mergeGuestCartIntoSaved. Additions made while signed in are not
      // counted: those already sync to the saved cart.
      const added = action.guest ? action.payload.quantity : 0
      const items = exists
        ? state.items.map(i =>
            i === exists
              ? {
                  ...i,
                  quantity: i.quantity + action.payload.quantity,
                  guestQuantity: added ? (i.guestQuantity ?? 0) + added : i.guestQuantity,
                }
              : i,
          )
        : [...state.items, { ...action.payload, guestQuantity: added || undefined }]
      return { ...state, items, ...totals(items), updatedAt: new Date().toISOString() }
    }
    case 'REMOVE_ITEM': {
      const items = state.items.filter(i => i.id !== action.id)
      return { ...state, items, ...totals(items), updatedAt: new Date().toISOString() }
    }
    case 'UPDATE_QTY': {
      // Never below one, and never a removal. The steppers decrement by one, so
      // "quantity 0 removes the line" meant a second press at 1 emptied the
      // cart — the same click that had been harmless every press before it,
      // with no warning and no undo. Removing is what Remove is for.
      const qty = Math.max(1, Math.floor(action.qty))
      const items = state.items.map(i => {
            if (i.id !== action.id) return i
            const delta = qty - i.quantity
            // Raised while signed out: the extra counts as a guest addition.
            // Lowered: the guest portion can never exceed what is left.
            const guestQuantity =
              delta > 0 && action.guest
                ? (i.guestQuantity ?? 0) + delta
                : i.guestQuantity !== undefined
                  ? Math.min(i.guestQuantity, qty)
                  : undefined
            return { ...i, quantity: qty, guestQuantity }
          })
      return { ...state, items, ...totals(items), updatedAt: new Date().toISOString() }
    }
    case 'CLEAR_CART':
      // Keeps the saved cart's id so it can still be closed. Dropping it meant
      // the sync never closed the backend's saved cart, and the next load put
      // the cleared items straight back — right after an order (2026-09-15).
      return {
        ...EMPTY_CART,
        cartId: state.cartId,
        referenceNumber: state.referenceNumber,
        updatedAt: new Date().toISOString(),
      }
    case 'RESTORE_CART':
      return action.payload
    case 'REPAIR_LINES': {
      // Only lines that still lack their product are touched, so whatever
      // changed while the lookup ran is kept. A line the catalogue says it no
      // longer has is taken out: it can never be ordered, and left in, the
      // backend refused every total and every saved-cart update over it
      // (2026-12-10) — the same rule a restored saved cart already follows.
      const gone = new Set(action.payload.gone)
      const broken = (i: CartItem) => !isOrderableLine(i) && !!i.sku
      const changed = state.items.some((i) => broken(i) && (gone.has(i.sku!.toLowerCase()) || action.payload.lines[i.sku!.toLowerCase()]))
      if (!changed) return state
      const items = state.items.flatMap((i) => {
        if (!broken(i)) return [i]
        const sku = i.sku!.toLowerCase()
        if (gone.has(sku)) return []
        const line = action.payload.lines[sku]
        return [line ? { ...line, quantity: i.quantity } : i]
      })
      return { ...state, items, ...totals(items) }
    }
    case 'REFRESH_PRICES': {
      const changed = state.items.some((i) => (action.payload[i.id] ?? i.price) !== i.price)
      if (!changed) return state
      const items = state.items.map((i) => ({ ...i, price: action.payload[i.id] ?? i.price }))
      // updatedAt stays: the visitor did nothing.
      return { ...state, items, ...totals(items) }
    }
    case 'SET_SERVER_META':
      return { ...state, ...action.payload }
    case 'SET_ABANDONED':
      return { ...state, isAbandoned: action.payload }
    case 'RESET_SERVER_CART':
      return { ...state, cartId: undefined, referenceNumber: undefined, isAbandoned: null }
    default:
      return state
  }
}

// ── Provider ──────────────────────────────────────────────────────────────────

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, token, isAuthenticated } = useAuth()
  // Which confirmation an add to cart shows (Admin → Cart Notice). Fetched
  // after mount from a CDN-cached route rather than read in the root layout,
  // which tied every page shell to Redis. Until it arrives the modal, the
  // default, is what an add would show; the switch only matters at that moment.
  const [addedNotice, setAddedNotice] = useState<CartNoticeMode>('modal')
  useEffect(() => {
    let cancelled = false
    fetch('/api/cart-notice')
      .then((res) => (res.ok ? (res.json() as Promise<{ mode?: unknown }>) : null))
      .then((data) => {
        if (!cancelled && (data?.mode === 'toast' || data?.mode === 'modal')) setAddedNotice(data.mode)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  const [cart, dispatch] = useReducer(reducer, EMPTY_CART)
  // Drives the global AddedToCartModal — set on every addItem() call unless
  // the caller passes showModal=false. Rendered once here so it's available
  // on every page without each call site mounting its own modal.
  const [addedItem, setAddedItem] = useState<CartItem | null>(null)

  // Effects below read the *latest* cart without needing to be torn down
  // and rebuilt every time it changes (same pattern as AuthContext's
  // sessionRef) — the debounce/interval/listener setups only need to run
  // once per relevant dependency change, not on every keystroke of cart state.
  const cartRef = useRef(cart)
  useEffect(() => { cartRef.current = cart }, [cart])
  const tokenRef = useRef(token)
  useEffect(() => { tokenRef.current = token }, [token])
  // Bumped by clearCart, so a saved-cart load that started before a clear
  // cannot put the cleared items back when it lands.
  const clearVersionRef = useRef(0)
  const hadItemsRef = useRef(false)

  const wasAuthenticatedRef = useRef(isAuthenticated)
  const beaconSentRef = useRef(false)
  // AuthContext clears `user` in the same update that flips `isAuthenticated`
  // to false, so the logout-triggered abandon notify below needs this to
  // still have the billing/shipping info at the moment it fires.
  const lastUserRef = useRef(user)
  useEffect(() => { if (user) lastUserRef.current = user }, [user])

  // ── restore local cart on mount ──
  useEffect(() => {
    const stored = loadCart()
    if (stored.items.length === 0) return
    dispatch({ type: 'RESTORE_CART', payload: stored })
    // A cart can hold lines without their catalogue product (isOrderableLine):
    // saved by an older version of the site, or restored from the saved cart
    // while the catalogue lookup failed. Those can't be priced or ordered, and checkout
    // sat on "Checking delivery…" over one (2026-12-10). Rebuild them from the
    // catalogue by SKU, as a restored saved cart already is; drop the ones it
    // no longer has.
    const broken = stored.items.filter((item) => !isOrderableLine(item) && item.sku)
    if (broken.length === 0) return
    // Not cancelled on unmount: dev mode mounts twice, and the second mount
    // finds the cart already restored and would never repair it.
    rebuildRestoredItems(broken).then((rebuilt) => {
      if (rebuilt === broken) return
      // A lookup that failed returns the lines untouched (above), so a SKU
      // missing from an answer is one the catalogue really no longer has.
      // Applied in the reducer, to the cart as it is then: read from here,
      // the cart could still be the empty one this page started with.
      const lines = Object.fromEntries(rebuilt.filter(isOrderableLine).map((item) => [item.sku!.toLowerCase(), item]))
      const gone = broken.map((item) => item.sku!.toLowerCase()).filter((sku) => !lines[sku])
      dispatch({ type: 'REPAIR_LINES', payload: { lines, gone } })
    })
  }, [])

  // ── take today's prices ──
  // A line keeps the price it was added at, for as long as this browser keeps
  // the cart. The backend charges today's, so the line must show it too.
  const lineIds = cart.items.map((i) => i.id).join(',')
  const priceRefresh = usePriceRefresh()
  useEffect(() => {
    if (!lineIds) return
    let cancelled = false
    fetchLinePrices(cartRef.current.items).then((prices) => {
      if (!cancelled && Object.keys(prices).length) dispatch({ type: 'REFRESH_PRICES', payload: prices })
    })
    return () => { cancelled = true }
  }, [lineIds, priceRefresh])

  // ── persist to localStorage ──
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart))
  }, [cart])

  // ── load the server's active cart once the user is authenticated ──
  // The saved cart and what was added while signed out are merged — see
  // mergeGuestCartIntoSaved. This used to be "server cart wins" (carried over
  // from the reference app), which discarded a container chosen as a guest the
  // moment they signed in to buy it. Runs on every signed-in page load too;
  // with nothing added while signed out the merge is just the saved cart. If
  // the saved cart is empty the local cart is kept, and the sync effect below
  // creates the saved cart from it.
  //
  // Keyed by who is signed in, not by the token. The token rotates every ten
  // minutes (AuthContext), and reloading on each rotation merged the saved cart
  // back in at a random moment — which is how an order's items reappeared some
  // minutes after checkout had emptied the cart.
  const signedInUserKey = isAuthenticated ? (user?.id ?? user?.username ?? 'signed-in') : null
  useEffect(() => {
    const authToken = tokenRef.current
    if (!signedInUserKey || !authToken) return
    let cancelled = false
    const clearVersion = clearVersionRef.current
    const stale = () => cancelled || clearVersionRef.current !== clearVersion

    fetch('/api/cart/active', { headers: { Authorization: `Bearer ${authToken}` } })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data: unknown) => {
        if (stale() || !data) return
        const server = parseServerCart(data)
        if (!server) return

        // The saved cart only records each line's SKU; rebuild the lines as
        // real catalogue products before they become the cart — see
        // rebuildRestoredItems for what breaking this cost.
        const saved = server.items.length > 0 ? await rebuildRestoredItems(server.items) : []
        if (stale()) return

        const { items, removed, keptLocation } = mergeGuestCartIntoSaved(saved, cartRef.current.items)

        if (items.length > 0) {
          dispatch({ type: 'RESTORE_CART', payload: { ...server, items, ...totals(items) } })
        } else {
          dispatch({ type: 'SET_SERVER_META', payload: { cartId: server.cartId, referenceNumber: server.referenceNumber } })
          dispatch({ type: 'SET_ABANDONED', payload: server.isAbandoned ?? null })
        }
        if (removed.length > 0 && keptLocation) announceCartMergeRemovals({ removed, keptLocation })
      })
      .catch(() => {
        // Best-effort — the local cart still works even if this fails.
      })

    return () => { cancelled = true }
  }, [signedInUserKey])

  // ── sync mutations to the backend (debounced, logged-in only) ──
  // Depends on cart.items (not the whole cart) so this doesn't re-fire from
  // its own SET_SERVER_META/SET_ABANDONED/RESET_SERVER_CART dispatches below,
  // none of which produce a new items array reference.
  // `hadItemsRef`: whether this session's cart has had lines since it was last
  // synced empty, so an emptied cart closes the saved one and a cart that
  // merely starts empty does not (see syncCartToBackend).
  useEffect(() => {
    if (cart.items.length > 0) hadItemsRef.current = true
  }, [cart.items])

  useEffect(() => {
    if (!isAuthenticated || !token || !user) return

    const handle = setTimeout(() => {
      const emptied = cartRef.current.items.length === 0 && hadItemsRef.current
      if (emptied) hadItemsRef.current = false
      syncCartToBackend(cartRef.current, token, user, dispatch, { emptied })
    }, SYNC_DEBOUNCE_MS)

    return () => clearTimeout(handle)
  }, [cart.items, isAuthenticated, token, user])

  // ── abandoned-cart: "forced" trigger on logout ──
  useEffect(() => {
    const wasAuthenticated = wasAuthenticatedRef.current
    wasAuthenticatedRef.current = isAuthenticated

    if (wasAuthenticated && !isAuthenticated && cartRef.current.items.length > 0) {
      notifyAbandonedCart(cartRef.current, lastUserRef.current, 'forced')
      dispatch({ type: 'RESET_SERVER_CART' })
    }
  }, [isAuthenticated])

  // ── abandoned-cart: debounced activity ("timed") + tab hide/close ("beacon") ──
  useEffect(() => {
    if (cart.items.length === 0) return

    let debounceHandle: ReturnType<typeof setTimeout> | undefined

    function onActivity() {
      clearTimeout(debounceHandle)
      debounceHandle = setTimeout(() => {
        const current = cartRef.current
        if (current.items.length === 0 || current.isAbandoned) return
        if (isCartTimedOut(current.updatedAt, isAuthenticated)) {
          notifyAbandonedCart(current, user, 'timed').then((abandonedAt) => {
            if (abandonedAt) dispatch({ type: 'SET_ABANDONED', payload: abandonedAt })
          })
        }
      }, 2000)
    }

    function onVisibilityOrUnload() {
      if (document.visibilityState !== 'hidden' && document.visibilityState !== undefined) {
        // Tab became visible again — allow another beacon next time it hides.
        if (document.visibilityState === 'visible') beaconSentRef.current = false
        return
      }
      const current = cartRef.current
      if (beaconSentRef.current || current.items.length === 0 || current.isAbandoned) return
      beaconSentRef.current = true
      sendAbandonedCartBeacon(current, user)
    }

    document.addEventListener('click', onActivity)
    document.addEventListener('keydown', onActivity)
    document.addEventListener('scroll', onActivity)
    document.addEventListener('visibilitychange', onVisibilityOrUnload)
    window.addEventListener('beforeunload', onVisibilityOrUnload)

    return () => {
      clearTimeout(debounceHandle)
      document.removeEventListener('click', onActivity)
      document.removeEventListener('keydown', onActivity)
      document.removeEventListener('scroll', onActivity)
      document.removeEventListener('visibilitychange', onVisibilityOrUnload)
      window.removeEventListener('beforeunload', onVisibilityOrUnload)
    }
  }, [cart.items.length, isAuthenticated, user])

  const value: CartContextValue = {
    cart,
    addItem: (item, showModal = true) => {
      dispatch({ type: 'ADD_ITEM', payload: item, guest: !isAuthenticated })
      if (showModal) setAddedItem(item)
    },
    removeItem: (id)   => dispatch({ type: 'REMOVE_ITEM', id }),
    updateQty:  (id, qty) => dispatch({ type: 'UPDATE_QTY', id, qty, guest: !isAuthenticated }),
    clearCart: () => {
      clearVersionRef.current += 1

      /**
       * Applied synchronously, not left to the next render.
       *
       * Checkout calls this and then immediately leaves for the payment page.
       * The effects that would normally follow the dispatch — saving to
       * localStorage, updating cartRef — run after React's next commit, which
       * a navigation can beat. When it did, the customer came back to a full
       * cart, and the unload beacon (which reads cartRef) reported the cart
       * they had just ordered as abandoned. Doing both here closes that race;
       * the dispatch below still drives the render.
       */
      const cleared = reducer(cartRef.current, { type: 'CLEAR_CART' })
      cartRef.current = cleared
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleared))
      } catch {
        // Storage full or blocked — the effect will try again on render.
      }
      dispatch({ type: 'CLEAR_CART' })

      // Signed in: close the saved cart now, not after the sync's debounce, so
      // a reload or navigation in between cannot bring the cleared items back.
      // If this fails, the debounced sync still closes it (CLEAR_CART keeps the
      // cart id for exactly that). `keepalive` so the request survives the
      // redirect to the payment page that usually follows straight after.
      const authToken = tokenRef.current
      if (!isAuthenticated || !authToken) return
      fetch('/api/cart/close', { method: 'POST', keepalive: true, headers: { Authorization: `Bearer ${authToken}` } })
        .then((res) => {
          if (!res.ok) return
          dispatch({ type: 'RESET_SERVER_CART' })
          // Something was added straight after the clear (the location
          // conflict's "clear and add"): give it a new saved cart, since the
          // one it may have synced to has just been closed.
          const current = cartRef.current
          if (current.items.length > 0 && user) {
            syncCartToBackend({ ...current, cartId: undefined, referenceNumber: undefined, isAbandoned: null }, authToken, user, dispatch)
          }
        })
        .catch(() => {})
    },
  }

  return (
    <CartContext value={value}>
      {children}
      {addedNotice === 'toast' ? (
        <AddedToCartToast
          item={addedItem}
          items={value.cart.items}
          onClose={() => setAddedItem(null)}
        />
      ) : (
        <AddedToCartModal
          item={addedItem}
          onClose={() => setAddedItem(null)}
          // Silently: an accessory added from inside the confirmation must not
          // replace the confirmation it was added from.
          onAddAccessory={(accessory) => value.addItem(accessory, false)}
        />
      )}
      {/* The location-conflict prompt for every page — see CartLocationConflictHost. */}
      <CartLocationConflictHost />
      {/* Explains saved containers removed by the login merge. */}
      <CartMergeNoticeHost />
    </CartContext>
  )
}
