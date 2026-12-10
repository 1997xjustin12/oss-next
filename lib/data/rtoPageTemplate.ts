import { RTO_APPLICATION } from '@/lib/data/rtoApplicationContent'
import type { RtoApplicationProps, RtoChecksProps, RtoHeroProps, RtoOfferProps, RtoStepsProps,RtoPageTemplate, RtoSectionProps, RtoSectionType } from '@/types/rtoPage'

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
  whyChoose: 'Why choose rent-to-own',
  reviews: 'Reviews',
  nearMe: 'Rent-to-own near me',
  trustedBy: 'Trusted by (logos)',
  ownBanner: 'Own-it banner',
  faq: 'FAQ',
  readyBanner: 'Ready banner',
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
  headingColor: '#333333',
  textColor: '#444444',
}

/** §4.8: the same words as /rent-to-own-application's panel. */
export const RTO_APPLICATION_SECTION_DEFAULT: RtoApplicationProps = {
  heading: RTO_APPLICATION.panel.heading,
  body: RTO_APPLICATION.panel.body,
  points: [...RTO_APPLICATION.panel.points],
  background: '#2B2B2B',
  textColor: '#FFFFFF',
}

/** The settings each editable section starts with (and "Reset" goes back to). */
export const RTO_SECTION_DEFAULTS: { [K in keyof RtoSectionProps]: RtoSectionProps[K] } = {
  hero: RTO_HERO_DEFAULT,
  checks: RTO_CHECKS_DEFAULT,
  offer: RTO_OFFER_DEFAULT,
  process: RTO_STEPS_DEFAULT,
  application: RTO_APPLICATION_SECTION_DEFAULT,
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
