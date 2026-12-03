'use client'

import { useEffect, useMemo, useState } from 'react'
import { cartItemsToLineItems } from '@/lib/cart'
import { deliveryDisplay } from '@/lib/delivery'
import { deliveryQuestion } from '@/lib/deliveryQuestion'
import type { DeliveryDisplay } from '@/lib/delivery'
import type { CartItem } from '@/types/cart'
import type { OrderTotal } from '@/types/order'

type CartDelivery = {
  delivery: DeliveryDisplay | null
  /** The backend's reason it can't deliver to this ZIP. */
  refusal: string | null
  loading: boolean
}

type Settled = { key: string; delivery: DeliveryDisplay | null; refusal: string | null }

/** Delivery for a whole cart to one ZIP: the cart and checkout's own question and answer. */
export function useCartDelivery(items: CartItem[], zip: string): CartDelivery {
  const [settled, setSettled] = useState<Settled | null>(null)
  // As text, so a re-render with the same cart asks nothing again.
  const key = useMemo(() => {
    const question = items.some((item) => item.isContainer) ? deliveryQuestion(cartItemsToLineItems(items), zip) : null
    return question ? JSON.stringify(question) : ''
  }, [items, zip])

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    fetch('/api/orders/get-total', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: key,
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => null)) as (OrderTotal & { code?: string; error?: string }) | null
        setSettled({
          key,
          delivery: res.ok ? deliveryDisplay(body?.shipping) : null,
          refusal: body?.code === 'undeliverable' ? (body.error ?? null) : null,
        })
      })
      .catch(() => {
        if (!controller.signal.aborted) setSettled({ key, delivery: null, refusal: null })
      })
    return () => controller.abort()
  }, [key])

  const current = key && settled?.key === key ? settled : null
  return { delivery: current?.delivery ?? null, refusal: current?.refusal ?? null, loading: !!key && !current }
}
