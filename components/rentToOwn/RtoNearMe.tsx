import { AccentText } from '@/components/shared/AccentText'
import { ViewAllContainersLink } from '@/components/shared/ViewAllContainersLink'
import { FEATURED_CONTAINERS } from '@/config/featuredContainers'
import { ROUTES } from '@/config/routes'
import { toFeaturedCards } from '@/lib/featuredCards'
import { getNationalFeaturedContainers } from '@/services/search.service'
import { RtoNearMeCards } from './RtoNearMeCards'
import type { ConfiguratorData } from '@/hooks/useConfiguratorProducts'
import type { RtoNearMeProps } from '@/types/rtoPage'

type Props = {
  nearMe: RtoNearMeProps
  /** The generic listing's rent-to-own products (the configurator's first prices). */
  initial: ConfiguratorData | null
}

/**
 * "Rent-To-Own Shipping Containers Near Me" (2026 redesign,
 * docs/reference/rent-to-own-financing-page.md §4.11): the homepage's four
 * container cards, priced for rent-to-own at the visitor's depot, and "View All
 * Containers & Pricing" to the rent-to-own listing. Heading, line and button
 * text from Admin → Rent-To-Own Page.
 */
export async function RtoNearMe({ nearMe, initial }: Props) {
  // The homepage's cached lookup (photos). Down: the cards use their own photos.
  const defaults = await getNationalFeaturedContainers(FEATURED_CONTAINERS.map((item) => item.depotSpec)).catch((err) => {
    console.error('[RtoNearMe] featured lookup failed:', err)
    return []
  })

  return (
    <section aria-labelledby="rto-near-me" className="bg-white px-[5%] py-12 sm:py-16 dark:bg-neutral-950">
      <div className="mx-auto flex max-w-370 flex-col items-center">
        <h2 id="rto-near-me" className="text-center text-2xl font-bold leading-tight text-theme-dark sm:text-[28px] dark:text-white">
          <AccentText text={nearMe.heading} accentClassName="text-theme-primary dark:text-red-400" />
        </h2>
        {nearMe.intro && (
          <p className="mt-3 max-w-4xl text-center text-[15px] leading-relaxed text-theme-dark sm:text-base dark:text-neutral-300">{nearMe.intro}</p>
        )}
        <RtoNearMeCards defaults={toFeaturedCards(defaults)} initial={initial} />
        <ViewAllContainersLink href={`${ROUTES.PLP}?ptype=rto`} label={nearMe.buttonLabel} />
      </div>
    </section>
  )
}
