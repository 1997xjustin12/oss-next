import type { RtoChecksProps, RtoHeroProps, RtoPageTemplate, RtoSectionProps, RtoSectionType } from '@/types/rtoPage'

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
  offer: 'Offer banner ($99 to start)',
  whyChoose: 'Why choose rent-to-own',
  process: 'How it works + payment table',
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

/** The settings each editable section starts with (and "Reset" goes back to). */
export const RTO_SECTION_DEFAULTS: { [K in keyof RtoSectionProps]: RtoSectionProps[K] } = {
  hero: RTO_HERO_DEFAULT,
  checks: RTO_CHECKS_DEFAULT,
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
