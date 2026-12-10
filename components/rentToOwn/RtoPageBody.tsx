import { Fragment, type ReactNode } from 'react'
import { FaqAccordion } from '@/components/shared/FaqAccordion'
import { HomeReviews } from '@/components/shared/HomeReviews'
import { TrustedBySection } from '@/components/shared/TrustedBySection'
import { DEFAULT_LOCATION } from '@/lib/constants'
import {
  RTO_FAQS,
  RTO_OWN_BANNER,
  RTO_READY_BANNER,
} from '@/lib/data/rentToOwnContent'
import { RtoApplicationPanel } from './RtoApplicationPanel'
import { RtoBanner } from './RtoBanner'
import { RtoChecks } from './RtoChecks'
import { RtoCompare } from './RtoCompare'
import { RtoConfigurator } from './RtoConfigurator'
import { RtoHero } from './RtoHero'
import { RtoNearMe } from './RtoNearMe'
import { RtoOffer } from './RtoOffer'
import { RtoPriceTable } from './RtoPriceTable'
import { RtoSteps } from './RtoSteps'
import { RtoVideo } from './RtoVideo'
import { RtoWhyChoose } from './RtoWhyChoose'
import type { Review } from '@/config/reviews'
import type { ConfiguratorProduct } from '@/lib/configurator'
import type { RtoApplicationProps, RtoChecksProps, RtoCompareProps, RtoReviewsProps, RtoNearMeProps, RtoTrustedByProps, RtoVideoProps, RtoHeroProps, RtoOfferProps, RtoPageTemplate, RtoSectionInstance, RtoStepsProps } from '@/types/rtoPage'

type Props = {
  template: RtoPageTemplate
  reviews: Review[]
  /** The configurator's first results (null: it fetches them in the browser). */
  initialProducts: ConfiguratorProduct[] | null
}

/**
 * The rent-to-own page's sections in the order Admin → Rent-To-Own Page sets,
 * hidden ones left out. Shared by the page and its admin preview, so the
 * preview is the page.
 */
export function RtoPageBody({ template, reviews, initialProducts }: Props) {
  const render = (section: RtoSectionInstance): ReactNode => {
    switch (section.type) {
      case 'hero':
        return <RtoHero hero={section.props as RtoHeroProps} />
      case 'checks':
        return <RtoChecks checks={section.props as RtoChecksProps} />
      case 'configurator':
        return <RtoConfigurator initial={initialProducts && { location: DEFAULT_LOCATION, products: initialProducts }} />
      case 'offer':
        return <RtoOffer offer={section.props as RtoOfferProps} />
      case 'application': {
        const panel = section.props as RtoApplicationProps
        return (
          <section aria-label="Rent-to-own application" className="bg-white px-[5%] py-8 sm:py-10 dark:bg-neutral-950">
            <RtoApplicationPanel {...panel} headingId="rto-application-panel" large />
          </section>
        )
      }
      case 'compare':
        return <RtoCompare compare={section.props as RtoCompareProps} initial={initialProducts && { location: DEFAULT_LOCATION, products: initialProducts }} />
      case 'whyChoose':
        return <RtoWhyChoose />
      case 'process':
        return <RtoSteps process={section.props as RtoStepsProps} />
      case 'paymentTable':
        return <RtoPriceTable initial={initialProducts && { location: DEFAULT_LOCATION, products: initialProducts }} />
      case 'reviews':
        return <HomeReviews heading={(section.props as RtoReviewsProps).heading} reviews={reviews} />
      case 'nearMe':
        return <RtoNearMe nearMe={section.props as RtoNearMeProps} initial={initialProducts && { location: DEFAULT_LOCATION, products: initialProducts }} />
      case 'trustedBy':
        {
        const trusted = section.props as RtoTrustedByProps
        // The homepage's band, centred and in colour as in the design.
        return <TrustedBySection heading={trusted.heading} intro={trusted.intro} align="center" colour headingId="rto-trusted-by" />
      }
      case 'ownBanner':
        return <RtoBanner tone="dark" heading={RTO_OWN_BANNER.heading} cta={RTO_OWN_BANNER.cta} sideImage={RTO_OWN_BANNER.image} />
      case 'video':
        return <RtoVideo video={section.props as RtoVideoProps} />
      case 'faq':
        return (
          // pt-6: no heading now, the video above introduces it. lg:pb-32: room for a banner below whose side image stands above its band.
          <div className="bg-white px-[5%] pb-12 pt-6 sm:pb-16 sm:pt-8 lg:pb-32 dark:bg-neutral-950">
            {/* No heading of its own (2026 design): the video above introduces it. */}
            <FaqAccordion
              id="rto-faq"
              heading={null}
              items={RTO_FAQS.map((faq) => ({ question: faq.question, answer: <p>{faq.answer}</p> }))}
            />
          </div>
        )
      case 'readyBanner':
        return (
          <RtoBanner tone="light" heading={RTO_READY_BANNER.heading} cta={RTO_READY_BANNER.cta} sideImage={RTO_READY_BANNER.image} sideImageAlign="bottom" />
        )
    }
  }

  return (
    <>
      {template.sections
        .filter((s) => s.enabled)
        .map((s) => (
          <Fragment key={s.id}>{render(s)}</Fragment>
        ))}
    </>
  )
}
