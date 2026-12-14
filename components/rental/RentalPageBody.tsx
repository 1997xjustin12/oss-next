import { Fragment, type ReactNode } from 'react'
import { AnnouncementBar, TopBarMarker } from '@/components/layout/TopBar'
import { LocationFeaturedContainers } from '@/components/product/LocationFeaturedContainers'
import { YouTubeEmbed } from '@/components/product/YouTubeEmbed'
import { RtoChecks } from '@/components/rentToOwn/RtoChecks'
import { RtoHero } from '@/components/rentToOwn/RtoHero'
import { LandingFaqSection } from '@/components/shared/LandingFaqSection'
import { LandingInstantPricing } from '@/components/shared/LandingInstantPricing'
import { LandingSocialProof } from '@/components/shared/LandingSocialProof'
import { LandingThreeSteps } from '@/components/shared/LandingThreeSteps'
import { RENTAL_FAQS, RENTAL_FEATURED_SPECS, RENTAL_VIDEO } from '@/lib/data/rentalContent'
import { RentalFinancing } from './RentalFinancing'
import { RentalIntro } from './RentalIntro'
import { RentalProducts } from './RentalProducts'
import { RentalWhy } from './RentalWhy'
import type { Review } from '@/config/reviews'
import type { RentalPageTemplate, RentalSectionInstance } from '@/types/rentalPage'
import type { RtoChecksProps, RtoHeroProps } from '@/types/rtoPage'

type Props = {
  template: RentalPageTemplate
  reviews: Review[]
  /**
   * The top bar: the real page leaves it to the site layout (`layout`, which
   * reads the published bar); the admin preview draws the draft's itself
   * (`inline`), under the menu, since a page can't reach above it.
   */
  topBar: 'layout' | 'inline'
}

/**
 * The rental page's sections in the order Admin → Rental Page sets, hidden
 * ones left out. Shared by the page and its admin preview, so the preview is
 * the page. docs/reference/shipping-container-rental-page.md.
 *
 * The hero and the check-mark strip are the rent-to-own page's components
 * with this page's settings; the sections not redesigned yet are today's.
 */
export function RentalPageBody({ template, reviews, topBar }: Props) {
  const render = (section: RentalSectionInstance): ReactNode => {
    switch (section.type) {
      case 'hero':
        return <RtoHero hero={section.props as RtoHeroProps} />
      case 'checks':
        return <RtoChecks checks={section.props as RtoChecksProps} />
      case 'intro':
        return <RentalIntro />
      case 'featured':
        return <LocationFeaturedContainers specs={RENTAL_FEATURED_SPECS} paymentType="rental" className="pb-12 sm:pb-16" />
      case 'instantPricing':
        return <LandingInstantPricing bg="blue" ptype="rental" />
      case 'why':
        return <RentalWhy />
      case 'steps':
        return <LandingThreeSteps ptype="rental" />
      case 'socialProof':
        return <LandingSocialProof reviews={reviews} />
      case 'video':
        return (
          <section aria-label={RENTAL_VIDEO.title} className="bg-white px-[5%] pb-12 sm:pb-16 dark:bg-neutral-950">
            <div className="mx-auto max-w-4xl">
              <YouTubeEmbed video={RENTAL_VIDEO} />
            </div>
          </section>
        )
      case 'products':
        return <RentalProducts />
      case 'financing':
        return <RentalFinancing />
      case 'faq':
        return <LandingFaqSection faqs={RENTAL_FAQS} />
    }
  }

  return (
    <>
      {topBar === 'layout' ? (
        <TopBarMarker bar="rental" />
      ) : (
        <>
          <TopBarMarker bar="none" />
          <AnnouncementBar {...template.topBar} />
        </>
      )}
      {template.sections
        .filter((s) => s.enabled)
        .map((s) => (
          <Fragment key={s.id}>{render(s)}</Fragment>
        ))}
    </>
  )
}
