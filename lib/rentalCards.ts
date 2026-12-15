import { featuredListingHref, type FeaturedContainer } from '@/config/featuredContainers'
import type { RentalCard, RentalCardSpec } from '@/types/rentalPage'

/** The term the rental cards quote: the longest, so the lowest monthly price. */
export const RENTAL_CARD_TERM = '12'

/** What each container a card can stand for is in the catalogue, and the photo to fall back to. */
const SPEC: Record<RentalCardSpec, Pick<FeaturedContainer, 'spec' | 'image'>> = {
  used_20s_wwt: { spec: { paymentType: 'rental', size: "20'", height: 'standard', condition: 'Used' }, image: '/images/containers/used-20ft-standard.webp' },
  used_40s_wwt: { spec: { paymentType: 'rental', size: "40'", height: 'standard', condition: 'Used' }, image: '/images/containers/used-40ft-standard.webp' },
  used_40h_wwt: { spec: { paymentType: 'rental', size: "40'", height: 'high-cube', condition: 'Used' }, image: '/images/containers/used-40ft-hc.webp' },
}

/** The rental page's cards (Admin → Rental Page) as the homepage grid's items. A chosen photo is the card's own. */
export function toRentalCardItems(cards: readonly RentalCard[]): FeaturedContainer[] {
  return cards.map((card) => ({
    key: card.spec,
    type: card.title,
    desc: card.body,
    ctaLabel: card.buttonLabel,
    depotSpec: card.spec,
    ...SPEC[card.spec],
    ...(card.image ? { cardImage: card.image.src } : {}),
  }))
}

/** A card's rental listing at the term it quotes (PlpLink adds the visitor's ZIP and depot). */
export function rentalCardHref(item: FeaturedContainer): string {
  return `${featuredListingHref(item.spec)}&term=${RENTAL_CARD_TERM}`
}
