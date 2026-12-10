'use client'

import { useMemo } from 'react'
import { ContainerCardGrid } from '@/components/product/ContainerCardGrid'
import { FEATURED_CONTAINERS, featuredListingHref, type FeaturedContainer } from '@/config/featuredContainers'
import { useConfiguratorProducts, type ConfiguratorData } from '@/hooks/useConfiguratorProducts'
import { useStoredZip } from '@/hooks/useStoredZip'
import { rtoCardPrice } from '@/lib/rtoPriceTable'
import type { FeaturedCards } from '@/lib/featuredCards'

type Props = {
  /** The listings' photos (the homepage's national lookup). */
  defaults: FeaturedCards
  /** The generic listing's rent-to-own products: the prices before a ZIP. */
  initial: ConfiguratorData | null
}

/** The term the cards quote: the longest, so the lowest monthly price. */
const TERM = '48'

/** A card's rent-to-own listing, at the term it quotes (PlpLink adds the visitor's ZIP and depot). */
function rtoHref(item: FeaturedContainer): string {
  return `${featuredListingHref({ ...item.spec, paymentType: 'rto' })}&term=${TERM}`
}

/**
 * The homepage's four container cards (titles, words, photos), priced for
 * rent-to-own: each card's own container over 48 months at the visitor's
 * depot, "Starts at $61.36/mo". The prices come from the products the
 * configurator and table already load (one shared request per depot); the
 * photos from the cards' own listing lookup, as on the homepage.
 */
export function RtoNearMeCards({ defaults, initial }: Props) {
  const stored = useStoredZip()
  const { products, loading, location } = useConfiguratorProducts('rto', initial)

  const prices = useMemo(() => {
    const byKey = Object.fromEntries(FEATURED_CONTAINERS.map((item) => [item.depotSpec, rtoCardPrice(products, item.depotSpec, TERM)]))
    // Not until the saved ZIP has been read and its depot's prices are in: a
    // sample price would be the wrong one for a visitor with a depot.
    return { pending: !stored.resolved || loading || location === null, byKey }
  }, [products, loading, location, stored.resolved])

  return <ContainerCardGrid defaults={defaults} prices={prices} hrefFor={rtoHref} />
}
