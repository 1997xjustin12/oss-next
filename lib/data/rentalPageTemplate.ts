import type { RentalCardsProps, RentalClosingProps, RentalCompareProps, RentalSelfStorageProps, RentalOfferProps, RentalPageTemplate, RentalSectionProps, RentalSectionType, RentalStepsProps, RentalTopBarProps } from '@/types/rentalPage'
import type { RtoApplicationProps, RtoChecksProps, RtoConfiguratorProps, RtoHeroProps, RtoReviewsProps, RtoTrustedByProps, RtoVideoProps } from '@/types/rtoPage'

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
  form: 'Quote form',
  compare: 'Rent vs. buy vs. rent-to-own',
  selfStorage: 'Why rental over self-storage',
  reviews: 'Reviews',
  featured: 'Rental container cards (your depot’s prices)',
  trustedBy: 'Trusted by (logos)',
  video: 'Video (rental FAQs)',
  faq: 'FAQ (no heading)',
  closing: 'Closing banner (heading, button, photo)',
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

/** §4.7, from the 2026 design. The form beside it is Zoho's rental form (components/rental/RentalForm.tsx). */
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

/**
 * §4.9, from the 2026 design (the last point's Title Case put in sentence
 * case). The photo is the old page's job-site one until another is picked in Media.
 */
export const RENTAL_SELF_STORAGE_DEFAULT: RentalSelfStorageProps = {
  heading: 'Why Choose [[Storage Container Rental]] Over Traditional Self-Storage?',
  image: {
    src: 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2024/10/25081823/rent-page-2024-10-img-1.webp',
    alt: 'Rented shipping container on a job site',
    width: 800,
    height: 670,
  },
  points: [
    {
      icon: 'pin',
      title: 'Convenience & Accessibility',
      body: 'Traditional self-storage requires you to travel to an off-site facility and follow its access hours. With a shipping container rental, your storage space is delivered directly to your property, giving you convenient ground-level access whenever you need it.',
    },
    {
      icon: 'shield',
      title: 'Security & Control',
      body: 'Traditional storage facilities are shared spaces with facility-managed security. Storage unit break-ins happen at roughly 1 in 500 units per year at modern, well-secured facilities, and up to 1 in 50 units per year at sites with minimal security. A shipping container on your property gives you greater control over access and lets you keep an eye on your belongings.',
    },
    {
      icon: 'dollar',
      title: 'Affordable Monthly Rates',
      body: 'Traditional self-storage can cost more for comparable space. Rent a 20ft shipping container starting at just $95/month (12-month term), compared to approximately $194–$204/month for a traditional 10x20 storage unit.',
    },
    {
      icon: 'key',
      title: 'Flexible Rental & Ownership',
      body: 'Traditional self-storage involves ongoing rental payments without ownership. With our shipping container rental, you have the option to purchase your container later, with your pickup fee and last month’s rent applied toward the purchase price, based on the current market rate.',
    },
  ],
  readMore: { label: 'Read more: Shipping Containers vs Self Storage Units', href: '/available-storage-units-for-rent-near-me/' },
  accentColor: '#BD112A',
  iconBackground: '#FBE3E6',
  headingColor: '#1A1A1A',
  textColor: '#333333',
}

/** §4.10, from the 2026 design. */
export const RENTAL_REVIEWS_DEFAULT: RtoReviewsProps = {
  heading: 'Your Trusted Choice for Shipping Containers with [[1,000+ Happy Customers]]',
}

/** §4.11, from the 2026 design (its intro's cut-off end completed). The photos are the depot's rental listings'. */
export const RENTAL_CARDS_DEFAULT: RentalCardsProps = {
  heading: 'Choose the Right [[Container Rental]] For Your Needs',
  intro:
    'On-Site Storage Solutions specializes in offering secure, sturdy, and weather-tight shipping containers for rent at the best prices, backed by fast local delivery and pickup.',
  cards: [
    {
      spec: 'used_20s_wwt',
      title: 'Used WWT 20ft Shipping Container For Rent',
      body: 'A used 20ft shipping container fits most driveways and suits home storage, small business inventory, and construction site tools.',
      buttonLabel: 'View Container',
      image: null,
    },
    {
      spec: 'used_40s_wwt',
      title: 'Used WWT 40ft Shipping Container For Rent',
      body: 'A used 40ft shipping container doubles the space for farms, retail stock, contractors, and industrial storage.',
      buttonLabel: 'View Container',
      image: null,
    },
    {
      spec: 'used_40h_wwt',
      title: 'Used WWT 40ft High Cube Shipping Container For Rent',
      body: 'Extra headroom for tall equipment, workshop setups, and high-volume inventory storage.',
      buttonLabel: 'View Container',
      image: null,
    },
  ],
  buttonLabel: 'View All Containers & Pricing',
}

/** The settings each editable section starts with (and "Reset" goes back to). */
/** §4.12: the design's heading ("Organization" made plural). The logos are the site's own. */
export const RENTAL_TRUSTED_BY_DEFAULT: RtoTrustedByProps = {
  heading: '[[Trusted By]] Organizations Like',
  intro: '',
}

/**
 * §4.13: the design's heading. The design's poster is the rent-to-own page's
 * "5 FAQs Rent-To-Own"; the default is the rental FAQ video today's page plays
 * (lib/data/rentalContent.ts RENTAL_VIDEO), which answers rental questions.
 */
export const RENTAL_VIDEO_DEFAULT: RtoVideoProps = {
  heading: 'Shipping Container Rentals Frequently Asked Questions',
  youtubeId: 'eLkV26Yh320',
  title: 'Top 5 Shipping Container Rental Questions',
}

/**
 * §4.15, from the 2026 design. The button goes to the configurator at the top
 * of the page. No photo until one is picked in Media (the design's two
 * workers in hard hats are a cut-out photo).
 */
export const RENTAL_CLOSING_DEFAULT: RentalClosingProps = {
  heading: 'Ready to lock in your low monthly payment?',
  cta: { label: 'See my monthly payment', href: '#rental-configurator' },
  image: null,
  imageHeight: { desktop: 180, tablet: 170 },
  background: '#F2F2F2',
  headingColor: '#111111',
  buttonColor: '#BD112A',
  buttonTextColor: '#FFFFFF',
}

export const RENTAL_SECTION_DEFAULTS: { [K in keyof RentalSectionProps]: RentalSectionProps[K] } = {
  hero: RENTAL_HERO_DEFAULT,
  checks: RENTAL_CHECKS_DEFAULT,
  configurator: RENTAL_CONFIGURATOR_DEFAULT,
  offer: RENTAL_OFFER_DEFAULT,
  steps: RENTAL_STEPS_DEFAULT,
  form: RENTAL_FORM_DEFAULT,
  compare: RENTAL_COMPARE_DEFAULT,
  selfStorage: RENTAL_SELF_STORAGE_DEFAULT,
  reviews: RENTAL_REVIEWS_DEFAULT,
  featured: RENTAL_CARDS_DEFAULT,
  trustedBy: RENTAL_TRUSTED_BY_DEFAULT,
  video: RENTAL_VIDEO_DEFAULT,
  closing: RENTAL_CLOSING_DEFAULT,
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
