import type { RentalCompareProps, RentalOfferProps, RentalPageTemplate, RentalSectionProps, RentalSectionType, RentalStepsProps, RentalTopBarProps } from '@/types/rentalPage'
import type { RtoApplicationProps, RtoChecksProps, RtoConfiguratorProps, RtoHeroProps } from '@/types/rtoPage'

/**
 * The rental page's template as the code ships it: what the page shows until
 * Admin → Rental Page publishes changes, what "Reset" goes back to, and what
 * renders while Redis can't be read.
 * docs/reference/shipping-container-rental-page.md §3.2, §4.
 *
 * No imports beyond types: the top bar's default is read by the site layout,
 * so whatever this file imports ships with every page.
 */

/** The sections in the page's order, and what the admin calls them. */
export const RENTAL_SECTION_LABELS: Record<RentalSectionType, string> = {
  hero: 'Hero',
  checks: 'Check-mark strip',
  configurator: 'Configurator (pick a rental container)',
  offer: 'Offer banner (first month on us)',
  steps: 'Three steps + ZIP box',
  form: 'Quote form (placeholder)',
  compare: 'Rent vs. buy vs. rent-to-own',
  intro: 'Intro',
  featured: 'Featured rentals (your depot’s prices)',
  instantPricing: 'Instant pricing (ZIP box)',
  why: 'Why rent from us',
  socialProof: 'Reviews and logos',
  video: 'Video',
  products: 'Rental products',
  financing: 'Financing',
  faq: 'FAQ',
}

export const RENTAL_SECTION_ORDER = Object.keys(RENTAL_SECTION_LABELS) as RentalSectionType[]

/** §4.1, from the 2026 design: the rent-to-own page's yellow, the rental offer. */
export const RENTAL_TOP_BAR_DEFAULT: RentalTopBarProps = {
  text: 'Rent A Shipping Container For As Low As $95/month',
  background: '#F4BE3C',
  textColor: '#1A1A1A',
}

/** §4.2, from the 2026 design. No photos until they are picked in Media: the grey shows. */
export const RENTAL_HERO_DEFAULT: RtoHeroProps = {
  images: [],
  fallbackColor: '#6B7280',
  overlay: 55,
  ribbon: { show: true, text: 'For as low as $95.00/mo', background: '#F4BE3C', color: '#1A1A1A' },
  heading: '[[Best Prices]] On Shipping Containers For Rent',
  subheading:
    'Our shipping containers for rent option delivers a storage container straight to your property at affordable monthly rates, giving you convenient on-site space for residential, commercial, or job-site storage.',
  headingColor: '#FFFFFF',
  textColor: '#FFFFFF',
  highlightColor: '#F4BE3C',
  align: 'center',
}

/** §4.3, from the 2026 design. */
export const RENTAL_CHECKS_DEFAULT: RtoChecksProps = {
  items: ['Delivery & pickup included.', 'Flexible rental terms.', 'No hidden fees.', 'Just easy monthly payments.'],
  background: '#333333',
  textColor: '#FFFFFF',
  iconColor: '#F4BE3C',
}

/** §4.4: the design's option buttons, as on the rent-to-own page. */
export const RENTAL_CONFIGURATOR_DEFAULT: RtoConfiguratorProps = { optionStyle: 'figma' }

/**
 * §4.5, from the 2026 design. The phone is written out: this file is read by
 * the site layout, so it imports nothing (CONTACT_NUMBER is the same number).
 */
export const RENTAL_OFFER_DEFAULT: RentalOfferProps = {
  heading: 'YOUR FIRST MONTH IS ON US!',
  subheading: 'Call Us To See If You Qualify.',
  cta: { label: '(888) 977-9085', href: 'tel:+18889779085' },
  background: '#F4BE3C',
  textColor: '#333333',
  buttonColor: '#BD112A',
  buttonTextColor: '#FFFFFF',
}

/** §4.6, from the 2026 design: every circle grey, the ZIP box under the steps. */
export const RENTAL_STEPS_DEFAULT: RentalStepsProps = {
  eyebrow: 'Simple process',
  heading: 'Purchase Or Rent Your Shipping Container In 3 Easy Steps',
  steps: [
    { title: 'Enter Your ZIP Code', body: 'Enter zip/postal code for container prices near you.' },
    { title: 'Choose Your Option', body: 'Affordable pricing options based on your type, size, and condition preferences.' },
    { title: 'Get It Delivered', body: 'Wait for your delivery! Delivery takes 3-7 days after checkout.' },
  ],
  accentColor: '#BD112A',
  circleColor: '#444444',
  highlightFirst: false,
  headingColor: '#333333',
  textColor: '#444444',
  zip: { show: true, placeholder: 'Enter Zip Code', buttonLabel: 'Get Instant Local Pricing' },
}

/** §4.7, from the 2026 design. The form beside it is a placeholder until it is chosen. */
export const RENTAL_FORM_DEFAULT: RtoApplicationProps = {
  heading: 'Rent the space you need, delivered to your home/site.',
  body: 'Pick your container size and tell us where it’s going. We reply the same day with an accurate, no-obligation rental quote and delivery timeline from the nearest depot.',
  points: [
    'No obligation. Free pricing always.',
    'Same-day response from our team.',
    'Flexible short- and long-term rental terms.',
    '20ft, 40ft and 40ft High Cube containers.',
    'Delivery & pickup included.',
  ],
  background: '#2B2B2B',
  textColor: '#FFFFFF',
}

/** §4.8, from the 2026 design (its double spaces removed). The prices are live. */
export const RENTAL_COMPARE_DEFAULT: RentalCompareProps = {
  heading: '[[Rent]] Vs. Buy Vs. Rent-To-Own',
  subheading: 'Compare your options for a 20ft Wind & Water Tight (WWT) container',
  accentColor: '#BD112A',
  labels: { pricing: 'Pricing (20ft WWT)', benefits: 'What You Get & Key Benefits', uses: 'Best Used For (Common Applications)' },
  rent: {
    label: 'Rent',
    benefits: [
      '[[Keep your cash flow free]] - Lowest upfront cost',
      '[[Zero exit hassle]] - We pick it up when you’re done (no resale stress)',
      '[[100% maintenance-free]] - Normal wear & tear covered',
      '[[Scale fast]] - Add or return units anytime demand shifts',
    ],
    uses: [
      'Construction & job site tool storage',
      'Home renovations & moving overflow',
      'Seasonal retail inventory surges',
      'Event & festival equipment storage',
      'Emergency or disaster relief storage',
    ],
  },
  buy: {
    label: 'Buy',
    benefits: [
      '[[Lowest total cost]] - Best long-term value',
      '[[Instant ownership]] - Yours outright from day one',
      '[[Full freedom]] - Modify, paint, or customize immediately',
    ],
    uses: [
      'Domestic shipping & freight transport',
      'Custom workshops, mobile offices & pop-up shops',
      'Modified container homes, studios & tiny spaces',
      'Permanent commercial or industrial warehousing',
    ],
  },
  rto: {
    label: 'Rent-To-Own',
    benefits: [
      '[[Eventual ownership]] - 100% yours after 12 months',
      '[[Low upfront cost]] - Easy monthly payments',
      '[[No credit check]] - Everyone qualifies',
    ],
    uses: [
      'Multi-year business inventory overflow',
      'Agricultural & farm equipment storage',
      'Growing contractors needing permanent yard storage',
      'Backyard sheds & equipment storage on a budget',
    ],
  },
  footnotes: [
    '*RTO can be cheaper as terms can be extended up to 48 months.',
    '*Rental gives you the option to buy the container after.',
    '**Pricing sample for a 20ft WWT container in {location}. Prices may vary depending on location.',
  ],
  readMore: { label: 'Read more: Should You Rent or Buy A Storage Container', href: '/rent-or-buy-storage-container/' },
  shadeColor: '#F5F5F5',
}

/** The settings each editable section starts with (and "Reset" goes back to). */
export const RENTAL_SECTION_DEFAULTS: { [K in keyof RentalSectionProps]: RentalSectionProps[K] } = {
  hero: RENTAL_HERO_DEFAULT,
  checks: RENTAL_CHECKS_DEFAULT,
  configurator: RENTAL_CONFIGURATOR_DEFAULT,
  offer: RENTAL_OFFER_DEFAULT,
  steps: RENTAL_STEPS_DEFAULT,
  form: RENTAL_FORM_DEFAULT,
  compare: RENTAL_COMPARE_DEFAULT,
}

export const hasRentalSettings = (type: RentalSectionType): type is keyof RentalSectionProps => type in RENTAL_SECTION_DEFAULTS

export const RENTAL_PAGE_DEFAULT: RentalPageTemplate = {
  topBar: RENTAL_TOP_BAR_DEFAULT,
  sections: RENTAL_SECTION_ORDER.map((type) => ({
    id: type,
    type,
    enabled: true,
    ...(hasRentalSettings(type) ? { props: RENTAL_SECTION_DEFAULTS[type] } : {}),
  })),
}
