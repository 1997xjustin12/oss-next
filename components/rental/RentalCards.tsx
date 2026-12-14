import { AccentText } from '@/components/shared/AccentText'
import { ViewAllContainersLink } from '@/components/shared/ViewAllContainersLink'
import { ROUTES } from '@/config/routes'
import { toFeaturedCards } from '@/lib/featuredCards'
import { getNationalFeaturedContainers } from '@/services/search.service'
import { RentalCardsGrid } from './RentalCardsGrid'
import type { ConfiguratorData } from '@/hooks/useConfiguratorProducts'
import type { RentalCardsProps } from '@/types/rentalPage'

type Props = {
  section: RentalCardsProps
  /** The generic listing's rental products (the configurator's first prices). */
  initial: ConfiguratorData | null
}

/**
 * "Choose the Right Container Rental For Your Needs" (2026 redesign,
 * docs/reference/shipping-container-rental-page.md §4.11): the homepage's card
 * grid with the rental page's cards, each priced at its container's 12-month
 * rental price at the visitor's depot, and "View All Containers & Pricing" to
 * the rental listing. Words and photos from Admin → Rental Page.
 */
export async function RentalCards({ section, initial }: Props) {
  // The national rental listings' photos (cached). Down: the cards use their own photos.
  const defaults = await getNationalFeaturedContainers(
    section.cards.map((card) => card.spec),
    'rental',
  ).catch((err) => {
    console.error('[RentalCards] featured lookup failed:', err)
    return []
  })

  return (
    <section aria-labelledby="rental-cards" className="bg-neutral-100 px-[5%] py-12 sm:py-16 dark:bg-neutral-900">
      <div className="mx-auto flex max-w-6xl flex-col items-center">
        <h2 id="rental-cards" className="text-center text-2xl font-bold leading-tight text-theme-dark sm:text-[28px] dark:text-white">
          <AccentText text={section.heading} accentClassName="text-theme-primary dark:text-red-400" />
        </h2>
        {section.intro && (
          <p className="mt-3 max-w-4xl text-center text-[15px] leading-relaxed text-theme-dark sm:text-base dark:text-neutral-300">{section.intro}</p>
        )}
        <RentalCardsGrid cards={section.cards} defaults={toFeaturedCards(defaults)} initial={initial} />
        <ViewAllContainersLink href={`${ROUTES.PLP}?ptype=rental`} label={section.buttonLabel} className="mt-2" />
      </div>
    </section>
  )
}
