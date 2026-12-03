import type { CartLineItem } from '@/types/cart'

// Wire format for the backend's api/orders/checkout, sent server-side by
// /api/checkout/place-order — mirrors the snake_case convention used by
// CreateCartPayload (types/cart.ts) since it hits the same backend.
export interface CheckoutPayload {
  cart_id?: string
  items: CartLineItem[]
  billing_address: string
  billing_city: string
  billing_country: string
  billing_email: string
  billing_first_name: string
  billing_last_name: string
  billing_phone: string
  billing_province: string
  billing_zip_code: string
  shipping_address: string
  shipping_city: string
  shipping_country: string
  shipping_email: string
  shipping_first_name: string
  shipping_last_name: string
  shipping_phone: string
  shipping_province: string
  shipping_zip_code: string
  /** The delivery method chosen at checkout, for container orders. */
  shipping_method?: string
  /** Order notes, with the chosen door direction leading them. */
  notes?: string
  payment_method?: string
  /**
   * The backend's payment fields. It stores `payment_details` and
   * `payment_status`; the `transaction_id` sent until 2026-09-15 has no field
   * there, so every order was recorded with `payment_details: null` and
   * `payment_status: false`. Set only by the server, after a successful charge.
   */
  payment_status?: boolean
  /** The Braintree transaction id. */
  payment_details?: string
  store_domain?: string
  // An order is only created after a successful charge, so this is always
  // 'paid'. Typed to OrderStatus for consistency.
  status?: OrderStatus
}

/**
 * What checkout sends to /api/checkout/place-order.
 *
 * Nothing here decides payment. The server re-prices from `items`, charges,
 * and records the order with the verified transaction; `expectedAmount` only
 * lets it refuse to charge more than the page showed.
 */
export interface PlaceOrderRequest {
  /**
   * Braintree card nonce.
   *
   * Unused since payment moved to the backend's own page on 2026-10-12 — the
   * route ignores it and no caller sends one. Kept optional rather than
   * deleted so restoring the on-site card form is a revert rather than a
   * re-derivation of the whole request shape.
   */
  nonce?: string
  recaptchaToken?: string | null
  items: CartLineItem[]
  /** ISO country code and ZIP used to price delivery (the order keeps the form's own values). */
  shipping_zip_code?: string
  shipping_country?: string
  shipping_method?: string
  /**
   * The same address parts checkout priced with, so the re-price that decides
   * the charge asks the question the customer was shown an answer to. The
   * `order` block below carries the address the order is recorded with;
   * these are the pricing copy, exactly as `shipping_zip_code` already is.
   */
  shipping_address_1?: string
  shipping_address_2?: string
  shipping_city?: string
  shipping_state?: string
  expectedAmount?: string
  /** Braintree's copy of the payer. Unused alongside `nonce` — see above. */
  payer?: {
    customer?: Record<string, string | undefined>
    billing?: Record<string, string | undefined>
    shipping?: Record<string, string | undefined>
  }
  /** The order's customer fields, as the backend names them. */
  order: Omit<
    CheckoutPayload,
    'items' | 'status' | 'payment_method' | 'payment_status' | 'payment_details' | 'store_domain' | 'shipping_method'
  >
}

/**
 * The outcome of placing an order.
 *
 * Every failure is now safe to retry: no money moves on this site, so there is
 * no longer a case where a customer has been charged for an order that does
 * not exist. The `voided` and `transactionId` variants went with it.
 *
 * `paymentUrl` is optional on success and the distinction matters. With one,
 * the browser redirects to the backend's payment page. Without one the order
 * still exists — it was recorded before the link was looked for — so the
 * browser confirms it rather than failing, and the customer is told someone
 * will be in touch about payment.
 */
export type PlaceOrderResponse =
  | { ok: true; orderNumber?: string; paymentUrl?: string }
  | { ok: false; stage: 'validation' | 'total' | 'order'; error: string }

// Confirmed field names via docs/reference/ORDER_HISTORY_ANSWER.md (extracted from a working
// reference implementation's OrdersPage.jsx, 2026-07-14) — not yet verified
// against a real populated order on this app's own backend (this test
// account has zero orders). `price` arrives as a string; parseFloat before
// doing math with it.
/**
 * `unpaid` is what checkout now creates: the order exists, nothing has been
 * taken for it, and the backend's payment page is where that changes. It is
 * deliberately distinct from `pending`, which reads as "received, being worked
 * on" — the wrong thing to tell someone who still owes money.
 */
export type OrderStatus =
  | 'unpaid'
  | 'pending'
  | 'paid'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'

export interface OrderListItem {
  product_id: string | number
  quantity: number
  price: string
}

export interface Order {
  order_number: string
  status: OrderStatus
  total_price: string | number
  items: OrderListItem[]
}

// The order/item record only carries product_id/quantity/price — title,
// image, and URL are NOT part of the backend response and must be joined in
// separately via a product lookup (see getProductsByIds in search.service.ts).
export interface EnrichedOrderItem extends OrderListItem {
  title?: string
  image?: string
  handle?: string
}

export interface GetOrderTotalPayload {
  items: CartLineItem[]
  shipping_zip_code?: string
  shipping_country?: string
  /** A `ShippingOption.id`. Accepted by the backend (checked 2026-09-15); only sent for container carts. */
  shipping_method?: string
  /**
   * The delivery address in the backend's own field names, sent by every
   * caller that has one — checkout and the order re-price.
   *
   * These are read, not decoration: with `shipping_city` + `shipping_state`
   * and no ZIP at all the backend still quotes, and geocodes to a different
   * distance than the ZIP does (5.15 mi against 5.75 mi for the same Atlanta
   * depot, checked 2026-09-22). Its own refusal names them — "a shipping zip
   * code (or city + state) is required for a delivery quote". Unprefixed
   * `city`/`state` are rejected.
   *
   * They are sent so sales tax can be worked out from the real address.
   * **Today that returns 0 regardless** — see the note above OrderTotal.
   */
  shipping_address_1?: string
  shipping_address_2?: string
  shipping_city?: string
  shipping_state?: string
}

/** One delivery method in a quote, as the backend returns it (seen 2026-09-15). */
export interface ShippingOption {
  /** `tilt_bed`, `flat_bed`, `pickup`, `additional`; `free_shipping` for accessory-only carts. */
  id: string
  /** Includes the distance, e.g. "Tilt Bed (5.75 mi)". */
  label: string
  plain_label: string
  cost: number
  per_truck: number
  trucks: number
  available: boolean
  hidden_reason: string
  tooltip: string
}

/** The `shipping` object in a get-total reply. Only the fields the storefront reads. */
export interface ShippingQuote {
  accessories_only: boolean
  /** A rental is priced for two trips: delivery and pickup. */
  is_rental?: boolean
  is_rto?: boolean
  trucks_needed: number
  distance_miles: number | null
  depot: { id: number; title: string; address: string } | null
  options: ShippingOption[]
  can_deliver: boolean
  restriction: string
  need_to_call: boolean
  /** `estimate_only` (live today: delivery billed after the order) or `charge_at_checkout`. */
  charge_mode: string
  selected_method?: string
}

// Confirmed live against the real backend (2026-07-15) with a real ES hit as
// a line item: `{ items }` alone returns sub_total with tax/shipping at 0;
// adding shipping_zip_code + shipping_country computes real tax off that
// location (10.5% for a 90210/US test — not a flat rate). Since 2026-09-15 a
// container cart with a ZIP also returns a delivery quote in `shipping`; in
// `estimate_only` mode that quote is not in total_shipping or total_price.
//
// **total_tax is 0 for every address as of 2026-09-22.** Re-checked against the
// live backend with a full street address, city and state supplied, on a
// purchase, a rent-to-own and the 90210 case that once returned 10.5%: all
// zero. So the storefront now sends everything the backend would need, and the
// remaining work is rates being loaded on the backend — not a missing field
// here. Re-run docs/reference when that lands; nothing in this app should need
// to change.
export interface OrderTotal {
  sub_total: number
  total_tax: number
  total_shipping: number
  total_price: number
  items_count: number
  message: string
  shipping?: ShippingQuote
}

/**
 * Shipment tracking for one order, as our own `/api/auth/orders/tracking` returns it.
 *
 * - `available`: the backend returned tracking. `tracking` is its response passed
 *   through untouched — no order has had a tracking number yet, so the shape is
 *   unconfirmed and deliberately left untyped until a real one is seen.
 * - `none`: the order exists but has no tracking number yet (the normal state for
 *   most orders). `orderStatus` is the backend's status for it.
 * - `not_found`: not one of this customer's orders. Our route answers this without
 *   ever asking the backend, which does not check ownership itself.
 * - `error`: the backend lookup failed.
 */
export type OrderTracking =
  | { state: 'available'; tracking: unknown }
  | { state: 'none'; orderStatus?: string }
  | { state: 'not_found' }
  /** The backend's per-customer limit: wait `retryAfter` seconds, do not retry at once. */
  | { state: 'rate_limited'; retryAfter: number | null; message: string }
  | { state: 'error' }

/**
 * One line of a guest order. The backend's order items carry only
 * `product_id`, `quantity` and `price`; `title`, `image` and `handle` are
 * filled from the product index when the backend leaves them out.
 */
export interface GuestOrderItem extends OrderListItem {
  title?: string
  image?: string
  handle?: string
}

/**
 * One order as the order card shows it — on the order-status page and in the
 * account's order history.
 *
 * The order-status page fills it from GET api/orders/status/{order_uuid} via
 * `toOrder` in services/order.service.ts, which reads the backend's field
 * names. Only `order_number`, `status`, `total_price` and `items` are
 * required; every other field is shown when present and skipped when not.
 *
 * Deliberately no street address, phone, email or payment details: whoever
 * holds the link sees everything here.
 */
export interface GuestOrder {
  order_number: string
  status: OrderStatus
  /** ISO 8601. */
  created_at?: string
  items: GuestOrderItem[]
  sub_total?: string | number
  total_shipping?: string | number
  total_tax?: string | number
  total_price: string | number
  /** e.g. "Tilt-bed delivery". */
  shipping_method?: string
  shipping_city?: string
  shipping_province?: string
  shipping_zip_code?: string
  /** ISO 8601 date. */
  estimated_delivery?: string
  /** ISO 8601. */
  delivered_at?: string
  tracking_carrier?: string
  tracking_number?: string
  /** Shown as a link only when it is https. */
  tracking_url?: string
  /** The backend's payment page for an `unpaid` order. Shown only when https. */
  payment_url?: string
}

/**
 * Every outcome of looking up one order by its uuid
 * (GET api/orders/status/{order_uuid}).
 *
 * `not_found` covers a malformed uuid and an unknown one alike. `error` is
 * everything that is our fault or the backend's — including a missing or
 * refused API key — so the page says "try again later" rather than blaming
 * the customer's link.
 */
export type OrderStatusResult =
  | { state: 'ok'; order: GuestOrder }
  | { state: 'not_found' }
  | { state: 'error' }

/**
 * One record of the backend's delivered-product list
 * (GET api/orders/delivered-products). The fields are not known yet: the list
 * was empty when this was written (2026-11-10), so records are passed through
 * as the backend sends them. Narrow this once a real record has been seen.
 */
export type DeliveredProduct = Record<string, unknown>

/** The backend's page of delivered products, Django REST pagination. */
export interface DeliveredProductList {
  count: number
  next: string | null
  previous: string | null
  results: DeliveredProduct[]
}
