import { Fragment, Suspense, type ReactNode } from 'react'
import { AnnouncementBar, TopBarMarker } from '@/components/layout/TopBar'
import { LocationFeaturedContainers } from '@/components/product/LocationFeaturedContainers'
import { RtoChecks } from '@/components/rentToOwn/RtoChecks'
import { RtoHero } from '@/components/rentToOwn/RtoHero'
import { RtoVideo } from '@/components/rentToOwn/RtoVideo'
import { HomeReviews } from '@/components/shared/HomeReviews'
import { StatesSection } from '@/components/shared/StatesSection'
import { TrustedBySection } from '@/components/shared/TrustedBySection'
import { LandingFaqSection } from '@/components/shared/LandingFaqSection'
import { LandingInstantPricing } from '@/components/shared/LandingInstantPricing'
import { LandingSocialProof } from '@/components/shared/LandingSocialProof'
import { LandingThreeSteps } from '@/components/shared/LandingThreeSteps'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { FOR_SALE_FAQS, FOR_SALE_FEATURED_SPECS } from '@/lib/data/forSaleContent'
import { ForSaleConfigurator } from './ForSaleConfigurator'
import { ForSaleGuarantee } from './ForSaleGuarantee'
import { ForSaleIntro } from './ForSaleIntro'
import { ForSaleOptions } from './ForSaleOptions'
import { ForSaleSpecials } from './ForSaleSpecials'
import { ForSaleHowToBuy } from './ForSaleHowToBuy'
import { ForSaleAccessories } from './ForSaleAccessories'
import { ForSaleCards } from './ForSaleCards'
import { ForSaleQuote } from './ForSaleQuote'
import { ForSaleSizes } from './ForSaleSizes'
import { ForSaleWhy } from './ForSaleWhy'
import type { Review } from '@/config/reviews'
import type { ConfiguratorProduct } from '@/lib/configurator'
import type { SizeOffer } from '@/lib/sizeCompare'
import type { ForSaleAccessoriesProps, ForSaleHowToBuyProps, ForSalePageTemplate, ForSaleQuoteProps, ForSaleSectionInstance, ForSaleSizesProps, ForSaleCardsProps, ForSaleSpecialsProps, ForSaleStatesProps } from '@/types/forSalePage'
import type { RtoChecksProps, RtoConfiguratorProps, RtoHeroProps, RtoReviewsProps, RtoTrustedByProps, RtoVideoProps } from '@/types/rtoPage'

type Props = {
  template: ForSalePageTemplate
  reviews: Review[]
  /** The configurator's first purchase products (null: it fetches them in the browser). */
  initialProducts: ConfiguratorProduct[] | null
  /** The size table's prices before a ZIP: the default depot's (null: it waits for the visitor's). */
  sizeOffer: SizeOffer | null
  /**
   * The top bar: the real page leaves it to the site layout (`layout`, which
   * reads the published bar); the admin preview draws the draft's itself
   * (`inline`), under the menu, since a page can't reach above it.
   */
  topBar: 'layout' | 'inline'
}

/**
 * The for-sale page's sections in the order Admin → For-Sale Page sets,
 * hidden ones left out. Shared by the page and its admin preview, so the
 * preview is the page. docs/reference/shipping-containers-for-sale-page.md.
 *
 * The hero, the check-mark strip and the configurator are the rent-to-own page's components
 * with this page's settings (as on the rental page); the sections not
 * redesigned yet are today's.
 */
export function ForSalePageBody({ template, reviews, initialProducts, sizeOffer, topBar }: Props) {
  // The generic listing's purchase products: the configurator's prices before a ZIP.
  const initial = initialProducts && { location: DEFAULT_LOCATION, products: initialProducts }

  const render = (section: ForSaleSectionInstance): ReactNode => {
    switch (section.type) {
      case 'hero':
        return <RtoHero hero={section.props as RtoHeroProps} />
      case 'checks':
        return <RtoChecks checks={section.props as RtoChecksProps} />
      case 'configurator':
        return <ForSaleConfigurator optionStyle={(section.props as RtoConfiguratorProps).optionStyle} initial={initial} />
      case 'specials':
        return <ForSaleSpecials section={section.props as ForSaleSpecialsProps} />
      case 'quote':
        return <ForSaleQuote section={section.props as ForSaleQuoteProps} />
      case 'sizes':
        return <ForSaleSizes section={section.props as ForSaleSizesProps} initial={sizeOffer} />
      case 'conditions':
        return <ForSaleCards section={section.props as ForSaleCardsProps} headingId="for-sale-conditions" />
      case 'accessories':
        return (
          // Its products are a cached read; the fallback keeps the space while it streams.
          <Suspense fallback={<div aria-hidden className="h-[560px] bg-[#F4F4F4] sm:h-[600px] lg:h-[540px] dark:bg-neutral-900" />}>
            <ForSaleAccessories section={section.props as ForSaleAccessoriesProps} />
          </Suspense>
        )
      case 'reviews':
        // The rental page's carousel: only the marked words red.
        return <HomeReviews heading={(section.props as RtoReviewsProps).heading} reviews={reviews} scale="section" accentOnly />
      case 'states': {
        // The homepage's band, with this page's words.
        const states = section.props as ForSaleStatesProps
        return <StatesSection heading={states.heading} eyebrow={states.eyebrow} text={states.text} />
      }
      case 'trustedBy': {
        const trusted = section.props as RtoTrustedByProps
        // The rental page's band, in colour; the heading on the left, as in the design.
        return <TrustedBySection heading={trusted.heading} intro={trusted.intro} colour headingId="for-sale-trusted-by" />
      }
      case 'video':
        return <RtoVideo video={section.props as RtoVideoProps} headingId="for-sale-video" />
      case 'intro':
        return <ForSaleIntro />
      case 'featured':
        return <LocationFeaturedContainers specs={FOR_SALE_FEATURED_SPECS} className="pb-12 sm:pb-16" />
      case 'instantPricing':
        return <LandingInstantPricing bg="red" ptype="buy" />
      case 'howToBuy':
        return <ForSaleHowToBuy section={section.props as ForSaleHowToBuyProps} />
      case 'steps':
        return <LandingThreeSteps ptype="buy" />
      case 'socialProof':
        return <LandingSocialProof reviews={reviews} />
      case 'why':
        return <ForSaleWhy />
      case 'types':
        return <ForSaleCards section={section.props as ForSaleCardsProps} headingId="for-sale-types" />
      case 'options':
        return <ForSaleOptions />
      case 'guarantee':
        return <ForSaleGuarantee />
      case 'faq':
        return (
          // As the rental and rent-to-own pages' FAQ: no heading (the video above introduces it), so less space on top.
          <div className="bg-white px-[5%] pb-12 pt-6 sm:pb-16 sm:pt-8 dark:bg-neutral-950">
            <LandingFaqSection faqs={FOR_SALE_FAQS} heading={null} bare />
          </div>
        )
    }
  }

  return (
    <>
      {topBar === 'layout' ? (
        <TopBarMarker bar="for-sale" />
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
