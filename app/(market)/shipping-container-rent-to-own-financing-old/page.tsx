import type { Metadata } from 'next'
import { ROUTES } from '@/config/routes'
import { FaqAccordion } from '@/components/shared/FaqAccordion'
import { ReviewsSection } from '@/components/shared/ReviewsSection'
import { TrustedBySection } from '@/components/shared/TrustedBySection'
import {
  RTO_FAQS,
  RTO_OFFER,
  RTO_OWN_BANNER,
  RTO_READY_BANNER,
  RTO_REVIEWS_HEADING,
  RTO_TRUSTED_HEADING,
} from '@/lib/data/rentToOwnContentOld'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { getConfiguratorProducts } from '@/services/configurator.service'
import { getReviews } from '@/services/review.service'
import { RtoBanner } from './_components/RtoBanner'
import { RtoConfigurator } from './_components/RtoConfigurator'
import { RtoHero } from './_components/RtoHero'
import { RtoNearMe } from './_components/RtoNearMe'
import { RtoProcess } from './_components/RtoProcess'
import { RtoWhyChoose } from './_components/RtoWhyChoose'

/**
 * Kept out of search: a reference copy, not a page for visitors. The canonical
 * points at the real page in case anything links here.
 */
export const metadata: Metadata = {
  title: 'Rent-To-Own (previous design, reference only)',
  robots: { index: false, follow: false },
  alternates: { canonical: ROUTES.RENT_TO_OWN },
}

/**
 * TEMPORARY (2026-12-10): the rent-to-own page as it was before the 2026
 * redesign (docs/reference/rent-to-own-financing-page.md), kept for reference
 * while the new one is built at /shipping-container-rent-to-own-financing.
 * Delete this folder, lib/data/rentToOwnContentOld.ts and RENT_TO_OWN_OLD
 * (config/routes.ts) once the new page is done.
 *
 * A frozen copy: its own components and its own copy file, so work on the new
 * page cannot change it. No JSON-LD, page scripts or Page Configurator entry,
 * not in the sitemap, noindex.
 */
export default async function RentToOwnOldPage() {
  const [reviews, initialProducts] = await Promise.all([
    getReviews(),
    // A failed search renders the configurator empty; it fetches in the browser.
    getConfiguratorProducts(DEFAULT_LOCATION, 'rto').catch(() => null),
  ])

  // The (market) layout provides <main>. `page-fill` and the background: every
  // section paints its own, and this covers any gap above the footer.
  return (
    <div className="page-fill bg-white dark:bg-neutral-950">

      <RtoHero />
      <RtoConfigurator initial={initialProducts && { location: DEFAULT_LOCATION, products: initialProducts }} />
      <RtoBanner tone="light" ribbon={RTO_OFFER.ribbon} heading={RTO_OFFER.heading} cta={RTO_OFFER.cta} />
      <RtoWhyChoose />
      <RtoProcess />
      <ReviewsSection heading={RTO_REVIEWS_HEADING} reviews={reviews} />
      <RtoNearMe products={initialProducts ?? []} />
      <TrustedBySection heading={RTO_TRUSTED_HEADING} />
      <RtoBanner tone="dark" heading={RTO_OWN_BANNER.heading} cta={RTO_OWN_BANNER.cta} sideImage={RTO_OWN_BANNER.image} />

      {/* lg:pb-32: room for the banner below, whose side image stands above its band. */}
      <div className="bg-white px-[5%] py-12 sm:py-16 lg:pb-32 dark:bg-neutral-950">
        <FaqAccordion
          id="rto-faq"
          heading="Frequently Asked Questions"
          items={RTO_FAQS.map((faq) => ({ question: faq.question, answer: <p>{faq.answer}</p> }))}
        />
      </div>

      <RtoBanner tone="light" heading={RTO_READY_BANNER.heading} cta={RTO_READY_BANNER.cta} sideImage={RTO_READY_BANNER.image} sideImageAlign="bottom" />
    </div>
  )
}
