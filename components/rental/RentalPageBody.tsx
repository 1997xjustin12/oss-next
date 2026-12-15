import { Fragment, type ReactNode } from 'react'
import { AnnouncementBar, TopBarMarker } from '@/components/layout/TopBar'
import { RtoChecks } from '@/components/rentToOwn/RtoChecks'
import { RtoApplicationPanel } from '@/components/rentToOwn/RtoApplicationPanel'
import { RtoHero } from '@/components/rentToOwn/RtoHero'
import { RtoSteps } from '@/components/rentToOwn/RtoSteps'
import { RtoVideo } from '@/components/rentToOwn/RtoVideo'
import { LandingFaqSection } from '@/components/shared/LandingFaqSection'
import { LandingInstantPricing } from '@/components/shared/LandingInstantPricing'
import { HomeReviews } from '@/components/shared/HomeReviews'
import { LandingSocialProof } from '@/components/shared/LandingSocialProof'
import { LocationSearch } from '@/components/shared/LocationSearch'
import { TrustedBySection } from '@/components/shared/TrustedBySection'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { RENTAL_FAQS } from '@/lib/data/rentalContent'
import { RentalCards } from './RentalCards'
import { RentalCompare } from './RentalCompare'
import { RentalSelfStorage } from './RentalSelfStorage'
import { RentalConfigurator } from './RentalConfigurator'
import { RentalFinancing } from './RentalFinancing'
import { RentalFormPlaceholder } from './RentalFormPlaceholder'
import { RentalIntro } from './RentalIntro'
import { RentalOffer } from './RentalOffer'
import { RentalProducts } from './RentalProducts'
import { RentalWhy } from './RentalWhy'
import type { Review } from '@/config/reviews'
import type { ConfiguratorProduct } from '@/lib/configurator'
import type { CompareOffer } from '@/lib/rentalCompare'
import type { RentalCardsProps, RentalCompareProps, RentalSelfStorageProps, RentalOfferProps, RentalPageTemplate, RentalSectionInstance, RentalStepsProps } from '@/types/rentalPage'
import type { RtoApplicationProps, RtoChecksProps, RtoConfiguratorProps, RtoHeroProps, RtoReviewsProps, RtoTrustedByProps, RtoVideoProps } from '@/types/rtoPage'

type Props = {
  template: RentalPageTemplate
  reviews: Review[]
  /** The configurator's first rental products (null: it fetches them in the browser). */
  initialProducts: ConfiguratorProduct[] | null
  /** The comparison table's prices before the visitor gives a ZIP: the cheapest depot's (null: the search failed). */
  lowestOffer: CompareOffer | null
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
export function RentalPageBody({ template, reviews, initialProducts, lowestOffer, topBar }: Props) {
  // The generic listing's rental products: the configurator's and the cards' prices before a ZIP.
  const initial = initialProducts && { location: DEFAULT_LOCATION, products: initialProducts }

  const render = (section: RentalSectionInstance): ReactNode => {
    switch (section.type) {
      case 'hero':
        return <RtoHero hero={section.props as RtoHeroProps} />
      case 'checks':
        return <RtoChecks checks={section.props as RtoChecksProps} />
      case 'configurator':
        return (
          <RentalConfigurator
            optionStyle={(section.props as RtoConfiguratorProps).optionStyle}
            initial={initial}
          />
        )
      case 'offer':
        return <RentalOffer offer={section.props as RentalOfferProps} />
      case 'steps': {
        const steps = section.props as RentalStepsProps
        return (
          <RtoSteps process={steps} headingId="rental-steps">
            {steps.zip.show && (
              // The old page's "Get Instant Local Pricing" box: a pick opens the rental listing at that depot.
              <LocationSearch
                ptype="rental"
                tone="onLight"
                placeholder={steps.zip.placeholder}
                submitLabel={steps.zip.buttonLabel}
                className="mx-auto mt-10 w-full max-w-3xl"
              />
            )}
          </RtoSteps>
        )
      }
      case 'form': {
        const panel = section.props as RtoApplicationProps
        return (
          <section aria-label="Rental quote" className="bg-white px-[5%] py-8 sm:py-10 dark:bg-neutral-950">
            <RtoApplicationPanel {...panel} headingId="rental-form-panel" large>
              {/* Until the rental form is chosen: sends nothing (§4.0.2). */}
              <RentalFormPlaceholder />
            </RtoApplicationPanel>
          </section>
        )
      }
      case 'compare':
        return <RentalCompare compare={section.props as RentalCompareProps} initial={lowestOffer} />
      case 'selfStorage':
        return <RentalSelfStorage section={section.props as RentalSelfStorageProps} />
      case 'reviews':
        return <HomeReviews heading={(section.props as RtoReviewsProps).heading} reviews={reviews} scale="section" accentOnly />
      case 'featured':
        return <RentalCards section={section.props as RentalCardsProps} initial={initial} />
      case 'trustedBy': {
        const trusted = section.props as RtoTrustedByProps
        // The rent-to-own page's band, in colour; the heading on the left, as in the design.
        return <TrustedBySection heading={trusted.heading} intro={trusted.intro} colour headingId="rental-trusted-by" />
      }
      case 'video':
        // The player stays full width once playing (YouTubeEmbed, 1226edc).
        return <RtoVideo video={section.props as RtoVideoProps} headingId="rental-video" />
      case 'intro':
        return <RentalIntro />
      case 'instantPricing':
        return <LandingInstantPricing bg="blue" ptype="rental" />
      case 'why':
        return <RentalWhy />
      case 'socialProof':
        return <LandingSocialProof reviews={reviews} />
      case 'products':
        return <RentalProducts />
      case 'financing':
        return <RentalFinancing />
      case 'faq':
        return (
          // As the rent-to-own page's FAQ: no heading bar (the video above introduces it), so less space on top.
          <div className="bg-white px-[5%] pb-12 pt-6 sm:pb-16 sm:pt-8 dark:bg-neutral-950">
            <LandingFaqSection faqs={RENTAL_FAQS} heading={null} bare />
          </div>
        )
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
