// The product page, quote page, cart and checkout show one delivery price for
// one order (2026-12-03). Each row below is a real case that once differed.
import { beforeEach, describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

const saved = new Map<string, unknown>()
const calls: { keyParts: string[]; options: { revalidate?: number; tags?: string[] } }[] = []
mock.module('next/cache', {
  namedExports: {
    cacheLife: () => {},
    cacheTag: () => {},
    unstable_cache:
      (fn: (...a: unknown[]) => Promise<unknown>, keyParts: string[], options: (typeof calls)[number]['options']) =>
      async (...args: unknown[]) => {
        calls.push({ keyParts, options })
        const key = JSON.stringify([keyParts, args])
        if (!saved.has(key)) saved.set(key, await fn(...args))
        return saved.get(key)
      },
  },
})
mock.module('@/lib/backendAuth', { namedExports: { visitorAuthHeaders: async () => ({}) } })

type Option = { id: string; cost: number; available: boolean; hidden_reason: string; label: string; plain_label: string; trucks: number }
const opt = (id: string, cost: number, hidden = ''): Option => ({ id, cost, available: !hidden, hidden_reason: hidden, label: id, plain_label: id, trucks: 1 })
const EXTRAS = [opt('pickup', 0), opt('additional', 0)]
let reply: { options: Option[]; is_rental?: boolean; charge_mode?: string } = { options: [] }
let money = { sub: 1000, tax: 0 }
let catalogue: unknown[] = []
const sent: Record<string, unknown>[] = []
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  if (String(url).startsWith('/api/products/by-ids')) return new Response(JSON.stringify({ products: catalogue }))
  const body = JSON.parse(String(init?.body))
  sent.push(body)
  return new Response(JSON.stringify({
    sub_total: money.sub, total_tax: money.tax, total_shipping: 0, total_price: money.sub + money.tax,
    shipping: { can_deliver: true, accessories_only: false, charge_mode: 'estimate_only', distance_miles: 9, depot: { title: 'Newark' }, ...reply },
  }))
}) as typeof fetch

const product = (payment: string) => ({
  objectID: '10541', product_id: 10541, handle: 'box', title: 'Used 20ft', sale_price: 1000, images: [], product_category: [],
  custom_fields: [{ name: 'payment_type', key: 'payment_type', value: payment }],
})
let hit = product('buy')
mock.module('@/services/search.service', { namedExports: { getProductByHandle: async () => ({ product: hit }) } })
mock.module('@/services/geoapify.service', { namedExports: { cachedGeoapifyAutocomplete: async () => [] } })
mock.module('@/services/pdpMedia.service', { namedExports: { getPdpMediaOverrides: async () => ({}) } })

const { deliveryDisplay, displayedDeliveryOption } = await import('@/lib/delivery')
const { deliveryQuestion, pricingLines } = await import('@/lib/deliveryQuestion')
const { orderAmounts } = await import('@/lib/orderAmounts')
const { fetchLinePrices } = await import('@/context/cartSync')
const { getDeliveryRates } = await import('@/services/delivery.service')
const { getOrderTotalWithSharedDelivery } = await import('@/services/order.service')
const { resolveDeliveryQuote } = await import('@/lib/deliveryQuote')

beforeEach(() => {
  saved.clear()
  calls.length = 0
  sent.length = 0
  hit = product('buy')
  money = { sub: 1000, tax: 0 }
})

const text = (amount: number | null | undefined) => (amount == null ? 'Call for Rates' : `$${amount.toFixed(2)}`)
const line = (quantity: number) => ({ ...hit, quantity })

async function fourPages(quantity: number) {
  const rates = await getDeliveryRates({ zipcode: '07002', slug: 'box', quantity }, null)
  assert.ok(rates.ok)
  const pdp = text(displayedDeliveryOption(rates.rates)?.rate)
  const quote = (await resolveDeliveryQuote({ handle: 'box', zip: '07002', qty: String(quantity) }, null)).deliveryCharge
  const show = async (extra: Record<string, unknown>, token?: string) => {
    const total = await getOrderTotalWithSharedDelivery(
      { items: [line(quantity)] as never, shipping_zip_code: '07002', shipping_country: 'US', shipping_method: 'tilt_bed', ...extra },
      { token, ip: null },
      null,
    )
    assert.equal(total.status, 200)
    const d = deliveryDisplay((total.body as { shipping?: never }).shipping)
    return d?.kind === 'price' ? text(d.amount) : 'Call for Rates'
  }
  const cart = await show({})
  const checkout = await show({ shipping_address_1: '630 Avenue C', shipping_city: 'Bayonne', shipping_state: 'NJ' })
  const signedIn = await show({}, 'token')
  return { pdp, quote, cart, checkout, signedIn }
}
const all = (value: string) => ({ pdp: value, quote: value, cart: value, checkout: value, signedIn: value })

describe('one order, one delivery price on every page', () => {
  it('tilt bed, even when flat bed is cheaper', async () => {
    reply = { options: [opt('tilt_bed', 820), opt('flat_bed', 800), ...EXTRAS] }
    assert.deepEqual(await fourPages(1), all('$820.00'))
  })
  it('two containers on one truck are not doubled', async () => {
    reply = { options: [opt('tilt_bed', 450), opt('flat_bed', 800), ...EXTRAS] }
    assert.deepEqual(await fourPages(2), all('$450.00'))
  })
  it('flat bed when tilt bed is withheld', async () => {
    reply = { options: [opt('tilt_bed', 1120, 'call_for_quote'), opt('flat_bed', 800), ...EXTRAS] }
    assert.deepEqual(await fourPages(1), all('$800.00'))
  })
  it('"Call for Rates" when both are withheld, never free pickup', async () => {
    reply = { options: [opt('tilt_bed', 1640, 'call_for_quote'), opt('flat_bed', 1600, 'call_for_quote'), ...EXTRAS] }
    assert.deepEqual(await fourPages(3), all('Call for Rates'))
  })
  it('a rental shows its two-trip price, named for both', async () => {
    hit = product('rental')
    reply = { is_rental: true, options: [opt('tilt_bed', 900, 'rto_rental'), opt('flat_bed', 1600, 'rto_rental'), opt('additional', 0)] }
    assert.deepEqual(await fourPages(1), all('$900.00'))
    const quote = await resolveDeliveryQuote({ handle: 'box', zip: '07002' }, null)
    assert.equal(quote.deliveryRowLabel, 'Delivery and Pickup')
    assert.equal(quote.total, '$1,000.00/mo', 'a one-time charge never joins a monthly total')
    assert.equal(deliveryDisplay({ accessories_only: false, can_deliver: true, ...reply } as never)?.rowLabel, 'Delivery and Pickup')
  })
})

describe('order amounts come from the backend', () => {
  it('subtotal, tax and total match on every page, whatever price a page remembers', async () => {
    // The catalogue says $1,000 each; the backend has just moved to $1,325.
    money = { sub: 2650, tax: 175.56 }
    reply = { options: [opt('tilt_bed', 820), ...EXTRAS] }
    const rates = await getDeliveryRates({ zipcode: '07002', slug: 'box', quantity: 2 }, null)
    assert.ok(rates.ok)
    const want = { subTotal: 2650, tax: 175.56, total: 2825.56 }
    assert.deepEqual(rates.rates.amounts, want, 'product page')
    const cart = await getOrderTotalWithSharedDelivery({ items: [{ ...line(2), sale_price: 1, price: 1 }] as never, shipping_zip_code: '07002', shipping_country: 'US', shipping_method: 'tilt_bed' }, { ip: null }, null)
    assert.deepEqual(orderAmounts(cart.body as never), want, 'cart and checkout')
    const quote = await resolveDeliveryQuote({ handle: 'box', zip: '07002', qty: '2' }, null)
    assert.deepEqual([quote.subtotal, quote.salesTax, quote.deliveryCharge, quote.total], ['$2,650.00', '$175.56', '$820.00', '$3,645.56'], 'quote page')
    assert.equal(quote.lines[0].value, '$2,650.00')
  })

  it('an answer with a part missing is no answer, not a zero', () => {
    assert.equal(orderAmounts({ sub_total: 10, total_tax: 1 }), null)
    assert.equal(orderAmounts(null), null)
  })

  it('a saved cart line takes today’s price, and keeps its own when it cannot be read', async () => {
    const items = [{ id: 'a', name: 'x', price: 1, quantity: 1, rawHit: { product_id: 7, objectID: '7' } }, { id: 'old', name: 'y', price: 2, quantity: 1 }] as never
    catalogue = [{ product_id: 7, sale_price: 1325 }]
    assert.deepEqual(await fetchLinePrices(items), { a: 1325 })
    catalogue = [{ product_id: 7, sale_price: 0 }]
    assert.deepEqual(await fetchLinePrices(items), {})
  })
})

describe('one saved price', () => {
  it('the product page, quote page and guest cart ask the backend once', async () => {
    reply = { options: [opt('tilt_bed', 820), ...EXTRAS] }
    await getDeliveryRates({ zipcode: '07002', slug: 'box', quantity: 1 }, null)
    await resolveDeliveryQuote({ handle: 'box', zip: '07002' }, null)
    await getOrderTotalWithSharedDelivery({ items: [line(1)] as never, shipping_zip_code: '07002', shipping_country: 'US', shipping_method: 'tilt_bed' }, { ip: null }, null)
    assert.equal(sent.length, 1)
    assert.ok(calls.every((c) => c.keyParts[0] === 'order-total-v2' && c.options.revalidate === 900 && c.options.tags?.includes('pricing')))
  })

  it('a rate changed half-way cannot split the pages', async () => {
    reply = { options: [opt('tilt_bed', 450), ...EXTRAS] }
    await getDeliveryRates({ zipcode: '07002', slug: 'box', quantity: 1 }, null)
    reply = { options: [opt('tilt_bed', 999), ...EXTRAS] }
    assert.deepEqual(await fourPages(1), all('$450.00'))
  })

  it('once the backend charges delivery at checkout, the charged quote is kept', async () => {
    reply = { options: [opt('tilt_bed', 450), ...EXTRAS] }
    await getDeliveryRates({ zipcode: '07002', slug: 'box', quantity: 1 }, null)
    reply = { charge_mode: 'charge_at_checkout', options: [opt('tilt_bed', 470), ...EXTRAS] }
    const total = await getOrderTotalWithSharedDelivery({ items: [line(1)] as never, shipping_zip_code: '07002', shipping_country: 'US', shipping_city: 'Bayonne' }, { ip: null }, null)
    assert.equal((total.body as { shipping: { options: Option[] } }).shipping.options[0].cost, 470)
  })

  it('the question is the same however the lines arrive', () => {
    const a = deliveryQuestion([{ product_id: 2, quantity: 1, junk: 1 }, { product_id: 10, quantity: 2 }], '07002-1234')
    const b = deliveryQuestion([{ quantity: 2, product_id: 10 }, { product_id: 2, quantity: 1 }], ' 07002 ')
    assert.equal(JSON.stringify(a), JSON.stringify(b))
    assert.deepEqual(pricingLines([{ product_id: 5, quantity: 1 }, { product_id: 5, quantity: 2 }]), [{ product_id: 5, quantity: 3 }])
    assert.equal(deliveryQuestion([{ product_id: 1, quantity: 1 }], '070'), null)
    assert.equal(deliveryQuestion([{ product_id: 1, quantity: 1 }], 'm5v2t6')?.shipping_zip_code, 'M5V 2T6')
  })
})
