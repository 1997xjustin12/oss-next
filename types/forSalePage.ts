import type { RentalTopBarProps } from '@/types/rentalPage'
import type { RtoChecksProps, RtoConfiguratorProps, RtoHeroProps, RtoApplicationProps, RtoImage, RtoLink, RtoReviewsProps, RtoStepsProps, RtoTrustedByProps, RtoVideoProps } from '@/types/rtoPage'

/**
 * The for-sale page's template (Admin → For-Sale Page): the yellow bar above
 * the site header, and the page's sections in order, each shown or hidden,
 * with the content and look of the sections redesigned so far.
 * docs/reference/shipping-containers-for-sale-page.md §3.2.
 *
 * Built like the rental page's (types/rentalPage.ts), and the redesigned
 * sections that look the same use its components and settings (hero, checks,
 * configurator).
 * Every section type appears once. A section without settings (`props`
 * absent: today's sections, not redesigned yet) can be moved and hidden only.
 */

export type ForSaleSectionType =
  | 'hero'
  | 'checks'
  | 'configurator'
  | 'specials'
  | 'quote'
  | 'sizes'
  | 'conditions'
  | 'accessories'
  | 'reviews'
  | 'states'
  | 'trustedBy'
  | 'video'
  | 'faq'
  | 'howToBuy'
  | 'types'

/** The announcement bar above the site header, on this page only: the rental page's bar, with this page's words. */
export type ForSaleTopBarProps = RentalTopBarProps

export type ForSaleSectionProps = {
  /** §4.2 The rent-to-own page's hero, with this page's settings. */
  hero: RtoHeroProps
  /** §4.3 The rent-to-own page's check-mark strip. */
  checks: RtoChecksProps
  /** §4.4 The rent-to-own page's configurator, on the depot's purchase products: the option buttons' look. */
  configurator: RtoConfiguratorProps
  /** §4.5 The "Onsite Specials" banner: a photo with the words on a white glow, and a black band under it. */
  specials: ForSaleSpecialsProps
  /** §4.6 The rental page's numbered steps, with a button under them. */
  howToBuy: ForSaleHowToBuyProps
  /** §4.7 "Get A Free Container Quote": a heading, then the rental page's dark form panel. */
  quote: ForSaleQuoteProps
  /** §4.8 "Find The Right Container Size For You": the three sizes side by side, with live prices. */
  sizes: ForSaleSizesProps
  /** §4.9 "Compare Container Conditions": a card per condition, each optionally a link. */
  conditions: ForSaleCardsProps
  /** §4.10 "Explore Container Types": the same cards, grey on white. */
  types: ForSaleCardsProps
  /** §4.11 "Popular Accessories Customers Also Buy": up to four accessories picked from the catalogue. */
  accessories: ForSaleAccessoriesProps
  /** §4.12 The rental page's reviews carousel (only the `[[…]]` words red): the heading only; the reviews and the rating are the site's own. */
  reviews: RtoReviewsProps
  /** §4.13 The homepage's "Delivering Across All 50 States" band: its words; the state chips and their links are the site's own. */
  states: ForSaleStatesProps
  /** §4.14 The rental page's logo band, heading on the left: its words; the logos are the homepage's. */
  trustedBy: RtoTrustedByProps
  /** §4.15 The rental page's video: a heading and one YouTube video. */
  video: RtoVideoProps
  /** §4.16 The FAQ drawers, no heading: the questions and answers. */
  faq: ForSaleFaqProps
}

/** §4.16 One question; a blank line in the answer starts a new paragraph. */
export type ForSaleFaqItem = { question: string; answer: string }

export type ForSaleFaqProps = {
  /** In order. None: no FAQ (and no FAQPage data). */
  items: ForSaleFaqItem[]
}

/** §4.13 The states band's words. */
export type ForSaleStatesProps = {
  /** The small red word above the heading. Empty: none. */
  eyebrow: string
  heading: string
  /** `{depots}` is the location count ("50+" today). Empty: none. */
  text: string
}

/** §4.11 The accessory row. The products' titles, photos and prices are the catalogue's. */
export type ForSaleAccessoriesProps = {
  /** `[[…]]` marks the accent words. */
  heading: string
  headingColor: string
  accentColor: string
  background: string
  /** Up to four catalogue product ids, in order. None: the Added to Cart dialog's first four. */
  products: string[]
  /** Each card's button. Empty: none. */
  productButtonLabel: string
  /** Under the cards. Empty label: none. */
  cta: RtoLink
  buttonColor: string
  buttonTextColor: string
}

/** One card (§4.9, §4.10). Empty `href`: not a link. No image: a grey box. */
export type ForSaleCard = { image: RtoImage | null; title: string; body: string; href: string }

/** §4.9, §4.10 The heading, a band of cards, and a link under them. */
export type ForSaleCardsProps = {
  /** `[[…]]` marks the accent words. */
  heading: string
  headingColor: string
  accentColor: string
  /** The band behind the cards (light mode). */
  background: string
  /** The cards' own background (light mode). */
  cardColor: string
  /** One to four. */
  cards: ForSaleCard[]
  /** Under the cards. Empty label: none. */
  readMore: RtoLink
}

/** A row heading, and the small line under it. */
export type ForSaleSizesLabel = { label: string; note: string }

/** One size's column. Its starting price is live: the depot's lowest purchase price in that size. */
export type ForSaleSizesColumn = {
  label: string
  exterior: string
  interior: string
  /** `[[…]]` marks each line's bold start. */
  uses: string[]
}

/** §4.8 The size table. The columns are fixed to the three sizes (their prices come from the depot). */
export type ForSaleSizesProps = {
  /** `[[…]]` marks the accent words. */
  heading: string
  headingColor: string
  accentColor: string
  labels: {
    feature: string
    /** `{location}` in the note becomes the depot the prices are from. */
    price: ForSaleSizesLabel
    exterior: ForSaleSizesLabel
    interior: ForSaleSizesLabel
    uses: ForSaleSizesLabel
  }
  standard20: ForSaleSizesColumn
  standard40: ForSaleSizesColumn
  highCube40: ForSaleSizesColumn
  /** Under the table; `{location}` becomes the depot. Empty: none. */
  footnote: string
  /** Under the table, at the right. Empty label: none. */
  readMore: RtoLink
  /** The header row's and the row headings' background (light mode). */
  shadeColor: string
}

/** §4.7 The heading above the panel, and the panel's words (RtoApplicationPanel). The form itself is not edited here. */
export type ForSaleQuoteProps = RtoApplicationProps & { title: string; titleColor: string; accentColor: string }

/** §4.6 The steps (RtoSteps) and a button under them. Empty button label: no button. */
export type ForSaleHowToBuyProps = RtoStepsProps & { cta: RtoLink; buttonColor: string; buttonTextColor: string }

/** §4.5 Part one: the photo banner. Part two: the band under it. Colours are hex (`#RRGGBB`). */
export type ForSaleSpecialsProps = {
  /** The background photo (Admin → Media). None: the fallback colour. */
  image: RtoImage | null
  fallbackColor: string
  /** Which side the words sit on; the photo's subject shows on the other. */
  textSide: 'left' | 'right'
  /** The soft round glow behind the words, and how strong it is (0–100 %). */
  glowColor: string
  glowStrength: number
  /** The label box above the heading, with a star each side. */
  badge: { show: boolean; text: string; background: string; color: string; starColor: string }
  /** `[[…]]` marks the accent words (italic, in the accent colour). Shown in capitals. */
  heading: string
  headingColor: string
  accentColor: string
  /** Under the heading. Empty: none. */
  text: string
  textColor: string
  /** Empty label: no button. */
  cta: RtoLink
  buttonColor: string
  buttonTextColor: string
  /** Part two: the plain band under the photo. */
  band: { show: boolean; heading: string; note: string; background: string; textColor: string }
}

export type ForSaleSectionInstance = {
  /** The section type: each appears once, so it is also the stable id. */
  id: ForSaleSectionType
  type: ForSaleSectionType
  enabled: boolean
  /** Only for sections that have settings (see ForSaleSectionProps). */
  props?: ForSaleSectionProps[keyof ForSaleSectionProps]
}

export type ForSalePageTemplate = {
  topBar: ForSaleTopBarProps
  sections: ForSaleSectionInstance[]
}
