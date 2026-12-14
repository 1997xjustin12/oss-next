import { RTO_APPLICATION } from '@/lib/data/rtoApplicationContent'
import { HOME_HEADING_DEFAULTS } from '@/config/homeContent'
import type { RtoApplicationProps, RtoChecksProps, RtoCompareProps, RtoConfiguratorProps, RtoReviewsProps, RtoNearMeProps, RtoTrustedByProps, RtoVideoProps, RtoHeroProps, RtoOfferProps, RtoStepsProps,RtoPageTemplate, RtoSectionProps, RtoSectionType } from '@/types/rtoPage'

/**
 * The rent-to-own page's template as the code ships it: what the page shows
 * until Admin → Rent-To-Own Page publishes changes, what "Reset" goes back to,
 * and what renders while Redis can't be read.
 * docs/reference/rent-to-own-financing-page.md §3.2, §4.
 */

/** The sections in the page's order, and what the admin calls them. */
export const RTO_SECTION_LABELS: Record<RtoSectionType, string> = {
  hero: 'Hero',
  checks: 'Check-mark strip',
  configurator: 'Configurator (pick a container)',
  offer: 'Offer banner (get approved)',
  process: 'How it works (steps)',
  paymentTable: 'Payment plan table (your depot’s prices)',
  application: 'Application form',
  compare: 'New vs. used',
  reviews: 'Reviews',
  nearMe: 'Rent-to-own near me',
  trustedBy: 'Trusted by (logos)',
  video: 'Video',
  faq: 'FAQ',
}

export const RTO_SECTION_ORDER = Object.keys(RTO_SECTION_LABELS) as RtoSectionType[]

/** §4.2, from the 2026 design. No photos until they are picked in Media: the grey shows. */
export const RTO_HERO_DEFAULT: RtoHeroProps = {
  images: [],
  fallbackColor: '#6B7280',
  overlay: 55,
  ribbon: { show: true, text: 'For as low as $49.95/mo', background: '#F4BE3C', color: '#1A1A1A' },
  heading: 'Rent-To-Own Shipping Containers',
  subheading:
    'Our Rent-To-Own shipping container option delivers your container upfront with fixed [[12, 24, 36, or 48 month payments]]—giving you 100% ownership once your final payment is complete.',
  headingColor: '#FFFFFF',
  textColor: '#FFFFFF',
  highlightColor: '#F4BE3C',
  align: 'center',
}

/** §4.3, from the 2026 design. */
export const RTO_CHECKS_DEFAULT: RtoChecksProps = {
  items: ['No credit checks.', 'No hidden fees.', 'Just easy monthly payments.'],
  background: '#333333',
  textColor: '#FFFFFF',
  iconColor: '#F4BE3C',
}

/** §4.5, from the 2026 design. The button goes up to the configurator, where approval starts. */
export const RTO_OFFER_DEFAULT: RtoOfferProps = {
  heading: 'Get Approved with Ease. Enjoy Affordable Monthly Payments + 33% Early Payoff Discount',
  footnote: '*Enjoy Affordable Monthly Payments. 33% early payoff applies to remaining balance prior to final 6 months.',
  points: [
    'Get the space you need with easy, hassle-free monthly payments.',
    '[[SAVE 33%]] on remaining balance if you pay off early (before final 6 mo.)',
  ],
  cta: { label: 'Get Approved In Minutes', href: '#rto-configurator' },
  background: '#F4BE3C',
  textColor: '#333333',
  iconColor: '#333333',
  buttonColor: '#BD112A',
  buttonTextColor: '#FFFFFF',
}

/** §4.6, from the 2026 design. */
export const RTO_STEPS_DEFAULT: RtoStepsProps = {
  eyebrow: 'Simple 4-step process',
  heading: 'How Rent-To-Own Works',
  steps: [
    { title: 'Select Size and Grade', body: 'Pick new or used 20ft, 40ft, or 40ft High Cube containers.' },
    { title: 'Pick Your Payment Plan', body: 'Choose 12, 24, 36, or 48-month terms' },
    {
      title: 'Set Up Autopay and Schedule Delivery',
      body: 'Autopay is required for all RTO container orders. We deliver your portable storage container straight to your property, and every payment builds equity.',
    },
    { title: 'Use It & Own It', body: 'We drop the shipping container at your location. After your final payment, it is 100% yours to keep.' },
  ],
  accentColor: '#BD112A',
  circleColor: '#444444',
  highlightFirst: true,
  headingColor: '#333333',
  textColor: '#444444',
}

/** §4.8: /rent-to-own-application's panel words, the paragraph naming this page's form's fields. */
export const RTO_APPLICATION_SECTION_DEFAULT: RtoApplicationProps = {
  heading: RTO_APPLICATION.panel.heading,
  body: 'Pick your container size and payment term, and tell us where it’s going. We reply the same day with an accurate, no-obligation price and delivery timeline from the nearest depot.',
  points: [...RTO_APPLICATION.panel.points],
  background: '#2B2B2B',
  textColor: '#FFFFFF',
}

/** §4.9, from the 2026 design. The photos are the site's own (Admin → Media can replace them); none: the cheapest container's. */
export const RTO_COMPARE_DEFAULT: RtoCompareProps = {
  heading: 'Compare [[New]] Vs. [[Used]] Rent-To-Own Containers',
  accentColor: '#BD112A',
  newCard: {
    badge: 'NEW',
    badgeColor: '#444444',
    image: { src: 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2023/11/21050425/new-40-high-cube-655c38e5ebee3.webp', alt: 'New 40ft high cube shipping container', width: 626, height: 483 },
    title: 'New (One Trip) Containers',
    subtitle: 'A cleaner, better-preserved start',
    points: [
      { title: 'Shipping History', body: 'New One-Trip containers are manufactured overseas and used for just one cargo voyage.' },
      {
        title: 'Condition & Appearance',
        body: 'New One-Trip containers offer a cleaner, better-preserved appearance, with only minor dents or scratches from their single voyage. Plus, enjoy [[free paint modifications within the first 5 years]] for added value and long-term appeal.',
      },
      {
        title: 'Durability & Maintenance',
        body: 'Start with less wear and tear. New One-Trip containers have seen significantly less use, potentially reducing immediate maintenance concerns.',
      },
      { title: 'Long-Term Value', body: 'Minimal prior use, with more confidence in your RTO investment and no full purchase price upfront.' },
    ],
    buttonLabel: 'See New Pricing',
  },
  usedCard: {
    badge: 'USED',
    badgeColor: '#123D5F',
    image: { src: 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2022/10/21081641/used-high-cube-shipping-container-for-sale-1024x1024.webp', alt: 'Used 40ft high cube shipping container', width: 1024, height: 1024 },
    title: 'Used Containers',
    subtitle: 'The lowest monthly payment',
    points: [
      { title: 'Shipping History', body: 'Used containers typically have 5 to 15 years of heavy-duty shipping history, meaning more previous wear and use.' },
      { title: 'Condition & Appearance', body: 'Used containers often show visible wear, rust, scratches, and original shipping line markings.' },
      { title: 'Durability & Maintenance', body: 'Used containers may require more upkeep depending on their age and condition.' },
      { title: 'Cost', body: 'The most affordable way to own a container over time.' },
    ],
    buttonLabel: 'See Used Pricing',
  },
  buttonColor: '#E0E0E0',
  buttonTextColor: '#1A1A1A',
  readMore: { label: 'Read more: which container fits your site best?', href: '/new-vs-used-20-ft-containers-making-the-right-choice/' },
}

/** §4.10: the homepage's heading. */
export const RTO_REVIEWS_DEFAULT: RtoReviewsProps = { heading: HOME_HEADING_DEFAULTS['reviews.h2'] }

/** §4.11: the 2026 design's words. */
export const RTO_NEAR_ME_DEFAULT: RtoNearMeProps = {
  heading: '[[Rent-To-Own]] Shipping Containers [[Near Me]]',
  intro: 'Choose your rent-to-own payment term on our website: 12, 24, 36, or up to 48 months. No credit check is required; everyone qualifies based on valid public background information.',
  buttonLabel: 'View All Containers & Pricing',
}

/** §4.12: the 2026 design's heading; no line under it. */
export const RTO_TRUSTED_BY_DEFAULT: RtoTrustedByProps = {
  heading: 'On-Site Storage [[Trusted by Organizations]] Nationwide',
  intro: '',
}

/** §4.13: "5 FAQs Rent-To-Own" (3:23) from the company's YouTube channel. */
export const RTO_VIDEO_DEFAULT: RtoVideoProps = {
  heading: 'Shipping Container Rent-to-Own Frequently Asked Questions',
  youtubeId: 'waZEXjqYRxM',
  title: 'Shipping Container Rent-to-Own Process Explained | On-Site Storage Solutions',
}

/** §4.4: the design's option buttons. */
export const RTO_CONFIGURATOR_DEFAULT: RtoConfiguratorProps = { optionStyle: 'figma' }

/** The settings each editable section starts with (and "Reset" goes back to). */
export const RTO_SECTION_DEFAULTS: { [K in keyof RtoSectionProps]: RtoSectionProps[K] } = {
  hero: RTO_HERO_DEFAULT,
  checks: RTO_CHECKS_DEFAULT,
  configurator: RTO_CONFIGURATOR_DEFAULT,
  offer: RTO_OFFER_DEFAULT,
  process: RTO_STEPS_DEFAULT,
  application: RTO_APPLICATION_SECTION_DEFAULT,
  compare: RTO_COMPARE_DEFAULT,
  reviews: RTO_REVIEWS_DEFAULT,
  nearMe: RTO_NEAR_ME_DEFAULT,
  trustedBy: RTO_TRUSTED_BY_DEFAULT,
  video: RTO_VIDEO_DEFAULT,
}

export const hasRtoSettings = (type: RtoSectionType): type is keyof RtoSectionProps => type in RTO_SECTION_DEFAULTS

export const RTO_PAGE_DEFAULT: RtoPageTemplate = {
  sections: RTO_SECTION_ORDER.map((type) => ({
    id: type,
    type,
    enabled: true,
    ...(hasRtoSettings(type) ? { props: RTO_SECTION_DEFAULTS[type] } : {}),
  })),
}
