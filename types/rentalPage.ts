import type { RtoApplicationProps, RtoChecksProps, RtoConfiguratorProps, RtoHeroProps, RtoImage, RtoLink, RtoReviewsProps, RtoStepsProps, RtoTrustedByProps, RtoVideoProps } from '@/types/rtoPage'

/**
 * The rental page's template (Admin → Rental Page): the yellow bar above the
 * site header, and the page's sections in order, each shown or hidden, with
 * the content and look of the sections redesigned so far.
 * docs/reference/shipping-container-rental-page.md §3.2.
 *
 * Built like the rent-to-own page's (types/rtoPage.ts), and the redesigned
 * sections that look the same use its components and settings (hero, checks).
 * Every section type appears once. A section without settings (`props`
 * absent, the FAQ: its questions are in lib/data/rentalContent.ts) can be
 * moved and hidden only. The old page's sections were removed 2026-12-15; a
 * saved record that still names one drops it.
 */

export type RentalSectionType =
  | 'hero'
  | 'checks'
  | 'configurator'
  | 'offer'
  | 'steps'
  | 'form'
  | 'compare'
  | 'selfStorage'
  | 'reviews'
  | 'featured'
  | 'trustedBy'
  | 'video'
  | 'faq'
  | 'closing'

/**
 * The announcement bar above the site header, on this page only (the layout
 * renders it; components/layout/TopBar.tsx). Not a section: it is not in the
 * page's order. Colours are hex. "My Account" sits at its right, in the text colour.
 */
export type RentalTopBarProps = {
  text: string
  background: string
  textColor: string
}

/** §4.5 The yellow offer banner: a heading, a line under it, a button (the phone, by default). Colours are hex. */
export type RentalOfferProps = {
  heading: string
  /** Under the heading. Empty: none. */
  subheading: string
  /** `tel:` shows a phone icon before the label. */
  cta: RtoLink
  background: string
  textColor: string
  buttonColor: string
  buttonTextColor: string
}

/** §4.6 The steps (the RTO page's, every circle grey) with a ZIP box under them that opens the rental listing. */
export type RentalStepsProps = RtoStepsProps & {
  zip: {
    show: boolean
    placeholder: string
    buttonLabel: string
  }
}

/** One column of §4.8's table: a way to pay. */
export type RentalCompareColumn = {
  /** The column heading ("RENT"). */
  label: string
  /** "What you get": `[[…]]` marks the bold start of a line. */
  benefits: string[]
  /** "Best used for". */
  uses: string[]
}

/**
 * §4.8 Rent vs. buy vs. rent-to-own: a table of the three ways to pay for a
 * used 20 ft WWT. The prices are live (the visitor's depot, else the cheapest
 * depot) and not edited here.
 */
export type RentalCompareProps = {
  /** `[[…]]` marks the accent words. */
  heading: string
  subheading: string
  accentColor: string
  /** The row headings. */
  labels: { pricing: string; benefits: string; uses: string }
  rent: RentalCompareColumn
  buy: RentalCompareColumn
  rto: RentalCompareColumn
  /** Small print under the table; `{location}` becomes the depot the prices are from. */
  footnotes: string[]
  /** Under the table, at the right. Empty label: none. */
  readMore: RtoLink
  /** The rent and rent-to-own columns' background (light mode). */
  shadeColor: string
}

/** The icons a §4.9 point can show (lucide icons, in a tinted square). */
export const RENTAL_POINT_ICONS = ['pin', 'shield', 'dollar', 'key', 'truck', 'clock', 'lock', 'check'] as const
export type RentalPointIcon = (typeof RENTAL_POINT_ICONS)[number]

/** One point of §4.9: an icon, a bold title, the text after it. */
export type RentalSelfStoragePoint = {
  icon: RentalPointIcon
  title: string
  body: string
}

/** §4.9 Why rent a container over self-storage: a photo beside a heading, points with icons and a link. */
export type RentalSelfStorageProps = {
  /** `[[…]]` marks the accent words. */
  heading: string
  /** Null: no photo (the text takes the full width). */
  image: RtoImage | null
  /** One to six. */
  points: RentalSelfStoragePoint[]
  /** Under the points. Empty label: none. */
  readMore: RtoLink
  /** The heading's marked words, the icons and the link. */
  accentColor: string
  /** The square behind each icon (light mode). */
  iconBackground: string
  headingColor: string
  textColor: string
}

/** The containers a §4.11 card can stand for: the ones rented today (used, wind & water tight). */
export const RENTAL_CARD_SPECS = ['used_20s_wwt', 'used_40s_wwt', 'used_40h_wwt'] as const
export type RentalCardSpec = (typeof RENTAL_CARD_SPECS)[number]

/** One card of §4.11. Its price is live: the container's 12-month rental price at the visitor's depot. */
export type RentalCard = {
  spec: RentalCardSpec
  title: string
  body: string
  buttonLabel: string
  /** Null: the photo of the depot's rental listing (the national one before a ZIP). */
  image: RtoImage | null
}

/** §4.11 "Choose the right container rental": up to three cards and a button to the rental listing. */
export type RentalCardsProps = {
  /** `[[…]]` marks red words. */
  heading: string
  /** Under the heading. Empty: none. */
  intro: string
  /** One to three, each container once. */
  cards: RentalCard[]
  /** The button under the cards (to the rental listing). */
  buttonLabel: string
}

/**
 * §4.15 The closing banner after the FAQ: a heading and a button, centred on a
 * light band, with a cut-out photo pinned to the band's bottom-left corner
 * (standing up out of it). Colours are hex.
 */
export type RentalClosingProps = {
  /** `[[…]]` marks the accent words (in the button colour). */
  heading: string
  /** Empty label: no button. */
  cta: RtoLink
  /** A cut-out (transparent PNG or WebP) works best. Null: none. */
  image: RtoImage | null
  /**
   * The photo's height in px, from 1024 px wide and from 768 px (phones show
   * no photo). Its width follows the photo. The band is shorter than the
   * photo, so the difference is how far the photo stands above the band.
   */
  imageHeight: { desktop: number; tablet: number }
  background: string
  headingColor: string
  buttonColor: string
  buttonTextColor: string
}

export type RentalSectionProps = {
  hero: RtoHeroProps
  checks: RtoChecksProps
  /** The option buttons' look; the options, prices and cart are the site's own (rental products only). */
  configurator: RtoConfiguratorProps
  offer: RentalOfferProps
  steps: RentalStepsProps
  /** §4.7 The words beside the form (the RTO page's panel). The form is Zoho's rental form. */
  form: RtoApplicationProps
  compare: RentalCompareProps
  selfStorage: RentalSelfStorageProps
  /** §4.10 The rent-to-own page's reviews carousel. */
  reviews: RtoReviewsProps
  featured: RentalCardsProps
  /** §4.12 The rent-to-own page's logo band, left-aligned (the design's). */
  trustedBy: RtoTrustedByProps
  /** §4.13 The rent-to-own page's video section: a heading and one YouTube video. */
  video: RtoVideoProps
  closing: RentalClosingProps
}

export type RentalSectionInstance = {
  /** The section type: each appears once, so it is also the stable id. */
  id: RentalSectionType
  type: RentalSectionType
  enabled: boolean
  /** Only for sections that have settings (see RentalSectionProps). */
  props?: RentalSectionProps[keyof RentalSectionProps]
}

export type RentalPageTemplate = {
  topBar: RentalTopBarProps
  sections: RentalSectionInstance[]
}
