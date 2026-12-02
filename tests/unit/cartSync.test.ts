// A signed-in customer's saved cart (2026-12-02). The backend identifies it by
// the login token alone, so the browser's cart_id is never a precondition: an
// emptied cart closes the saved one, edits reach it, and a new one is created
// only when there is none. Before, a missing cart_id left the saved cart as it
// was and the next page load merged its lines straight back.
import { beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { syncCartToBackend } from '@/context/cartSync'
import type { Cart } from '@/types/cart'
import type { User } from '@/types/user'

type Call = { url: string; method: string }
let calls: Call[] = []
let replies: Record<string, { status: number; body?: unknown }> = {}
const actions: { type: string; payload?: unknown }[] = []

globalThis.fetch = (async (url: string, init?: RequestInit) => {
  calls.push({ url, method: init?.method ?? 'GET' })
  const reply = replies[url] ?? { status: 200, body: {} }
  return new Response(JSON.stringify(reply.body ?? {}), { status: reply.status })
}) as typeof fetch

beforeEach(() => {
  calls = []
  replies = {}
  actions.length = 0
})

const dispatch = (action: { type: string; payload?: unknown }) => actions.push(action)
const user = { id: 1, username: 'u', email: 'u@example.com' } as unknown as User
const line = { id: '10541', name: 'Used 20ft', price: 1699, quantity: 1, isContainer: true }
const cart = (over: Partial<Cart> = {}) =>
  ({ items: [], totalItems: 0, totalPrice: 0, isAbandoned: null, ...over }) as unknown as Cart
const urls = () => calls.map((c) => `${c.method} ${c.url}`)

describe('an emptied cart', () => {
  it('closes the saved cart even when the browser lost its id', async () => {
    await syncCartToBackend(cart(), 't', user, dispatch, { emptied: true })
    assert.deepEqual(urls(), ['POST /api/cart/close'])
  })

  it('a page that merely starts empty does not close the saved cart it is about to restore', async () => {
    await syncCartToBackend(cart(), 't', user, dispatch)
    assert.deepEqual(urls(), [])
  })

  it('a known id still closes, as before', async () => {
    await syncCartToBackend(cart({ cartId: 'c1' }), 't', user, dispatch)
    assert.deepEqual(urls(), ['POST /api/cart/close'])
    assert.ok(actions.some((a) => a.type === 'RESET_SERVER_CART'))
  })
})

describe('a cart with lines', () => {
  it('updates the saved cart when the id is missing, and learns the id from the reply', async () => {
    replies['/api/cart/update'] = { status: 200, body: { message: 'ok', cart: { cart_id: 'saved-1' } } }
    await syncCartToBackend(cart({ items: [line] as never }), 't', user, dispatch)
    assert.deepEqual(urls(), ['PUT /api/cart/update'], 'no second cart is created')
    assert.deepEqual(actions, [{ type: 'SET_SERVER_META', payload: { cartId: 'saved-1' } }])
  })

  it('creates one only when the backend has none to update', async () => {
    replies['/api/cart/update'] = { status: 400, body: { error: 'No active cart found' } }
    replies['/api/cart/create'] = { status: 200, body: { cart_id: 'new-1' } }
    await syncCartToBackend(cart({ items: [line] as never }), 't', user, dispatch)
    assert.deepEqual(urls(), ['PUT /api/cart/update', 'POST /api/cart/create'])
  })

  it('with a known id, a failed update does not open a second cart', async () => {
    replies['/api/cart/update'] = { status: 500 }
    await syncCartToBackend(cart({ items: [line] as never, cartId: 'c1' }), 't', user, dispatch)
    assert.deepEqual(urls(), ['PUT /api/cart/update'])
  })

  it('a resumed abandoned cart starts fresh, or goes onto the saved one if no second cart is allowed', async () => {
    replies['/api/cart/create'] = { status: 400 }
    await syncCartToBackend(cart({ items: [line] as never, cartId: 'old', isAbandoned: '2026-12-01' }), 't', user, dispatch)
    assert.deepEqual(urls(), ['POST /api/cart/create', 'PUT /api/cart/update'])
  })
})
