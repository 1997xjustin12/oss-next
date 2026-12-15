'use client'

import { useMemo } from 'react'
import { ContainerCardGrid } from '@/components/product/ContainerCardGrid'
import { useConfiguratorProducts, type ConfiguratorData } from '@/hooks/useConfiguratorProducts'
import { useStoredZip } from '@/hooks/useStoredZip'
import { RENTAL_CARD_TERM, rentalCardHref, toRentalCardItems } from '@/lib/rentalCards'
import { rtoCardPrice } from '@/lib/rtoPriceTable'
import type { FeaturedCards } from '@/lib/featuredCards'
import type { RentalCard } from '@/types/rentalPage'

type Props = {
  cards: RentalCard[]
  /** The national rental listings' photos. */
  defaults: FeaturedCards
  /** The generic listing's rental products (the configurator's): the prices before a ZIP. */
  initial: ConfiguratorData | null
}

/**
 * The rental cards, priced: each card's container over 12 months (the lowest
 * monthly rental price) at the visitor's depot (`zipcode_depot`), "Starting at
 * $95/month". The prices come from the rental products the configurator
 * already loads (one shared request per depot); before a ZIP they are the
 * generic listing's, as in the configurator.
 */
export function RentalCardsGrid({ cards, defaults, initial }: Props) {
  const stored = useStoredZip()
  const { products, loading, location } = useConfiguratorProducts('rental', initial)
  const items = useMemo(() => toRentalCardItems(cards), [cards])

  const prices = useMemo(() => {
    const byKey = Object.fromEntries(items.map((item) => [item.depotSpec, rtoCardPrice(products, item.depotSpec, RENTAL_CARD_TERM)]))
    // Not until the saved ZIP has been read and its depot's prices are in: a
    // sample price would be the wrong one for a visitor with a depot.
    return { pending: !stored.resolved || loading || location === null, byKey }
  }, [items, products, loading, location, stored.resolved])

  return <ContainerCardGrid items={items} defaults={defaults} prices={prices} hrefFor={rentalCardHref} paymentType="rental" priceStyle="month" />
}
