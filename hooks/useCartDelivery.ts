'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { usePriceRefresh } from '@/hooks/usePriceRefresh'
import { UNORDERABLE_LINE_NOTICE, cartItemsToLineItems, isOrderableLine } from '@/lib/cart'
import { deliveryDisplay } from '@/lib/delivery'
import { deliveryQuestion } from '@/lib/deliveryQuestion'
import { orderAmounts } from '@/lib/orderAmounts'
import type { OrderAmounts } from '@/lib/orderAmounts'
import type { DeliveryDisplay } from '@/lib/delivery'
import type { CartItem } from '@/types/cart'
import type { OrderTotal } from '@/types/order'

type CartDelivery = {
  delivery: DeliveryDisplay | null
  /** The whole cart's subtotal, tax and total. */
  amounts: OrderAmounts | null
  /** Monthly lines: a one-time delivery charge does not join the total. */
  monthly: boolean
  /** The backend's reason it can't deliver to this ZIP. */
  refusal: string | null
  loading: boolean
}

type Settled = { key: string } & Omit<CartDelivery, 'loading'>

/** Delivery and amounts for a whole cart to one ZIP: the cart and checkout's own question and answer. */
export function useCartDelivery(items: CartItem[], zip: string): CartDelivery {
  const [settled, setSettled] = useState<Settled | null>(null)
  const refresh = usePriceRefresh()
  const { token } = useAuth()
  const tokenRef = useRef(token)
  useEffect(() => {
    tokenRef.current = token
  }, [token])
  // As text, so a re-render with the same cart asks nothing again.
  // A line without its catalogue product makes the backend refuse the whole
  // cart, so it is not asked: the refusal says why instead (see isOrderableLine).
  const unorderable = items.some((item) => !isOrderableLine(item))
  const key = useMemo(() => {
    if (items.some((item) => !isOrderableLine(item))) return ''
    const question = items.some((item) => item.isContainer) ? deliveryQuestion(cartItemsToLineItems(items), zip) : null
    return question ? JSON.stringify(question) : ''
  }, [items, zip])

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    fetch('/api/orders/get-total', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(tokenRef.current ? { Authorization: `Bearer ${tokenRef.current}` } : {}),
      },
      body: key,
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => null)) as (OrderTotal & { code?: string; error?: string }) | null
        setSettled({
          key,
          delivery: res.ok ? deliveryDisplay(body?.shipping) : null,
          amounts: res.ok ? orderAmounts(body) : null,
          monthly: !!(body?.shipping?.is_rental || body?.shipping?.is_rto),
          refusal: body?.code === 'undeliverable' ? (body.error ?? null) : null,
        })
      })
      .catch(() => {
        if (!controller.signal.aborted) setSettled({ key, delivery: null, amounts: null, monthly: false, refusal: null })
      })
    return () => controller.abort()
  }, [key, refresh])

  if (unorderable) {
    return { delivery: null, amounts: null, monthly: false, refusal: UNORDERABLE_LINE_NOTICE, loading: false }
  }
  const current = key && settled?.key === key ? settled : null
  return {
    delivery: current?.delivery ?? null,
    amounts: current?.amounts ?? null,
    monthly: current?.monthly ?? false,
    refusal: current?.refusal ?? null,
    loading: !!key && !current,
  }
}
