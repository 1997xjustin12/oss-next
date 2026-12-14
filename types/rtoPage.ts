/**
 * The rent-to-own page's template (Admin → Rent-To-Own Page): its sections in
 * order, each one shown or hidden, and the content and look of the sections
 * redesigned so far. docs/reference/rent-to-own-financing-page.md §3.2.
 *
 * Every section type appears once. A section built before the editor has no
 * settings yet (`props` absent): it can be moved and hidden, and its words
 * stay in lib/data/rentToOwnContent.ts until its redesign moves them here.
 */

export type RtoSectionType =
  | 'hero'
  | 'checks'
  | 'configurator'
  | 'offer'
  | 'process'
  | 'paymentTable'
  | 'application'
  | 'compare'
  | 'reviews'
  | 'nearMe'
  | 'trustedBy'
  | 'video'
  | 'faq'

export type RtoAlign = 'left' | 'center' | 'right'

/** A picture from Admin → Media (or the CDN). */
export type RtoImage = { src: string; alt: string; width?: number; height?: number }

/** §4.2 The hero. Colours are hex (`#RRGGBB`). */
export type RtoHeroProps = {
  /** Up to three photos, side by side. None: the fallback colour. */
  images: RtoImage[]
  /** Shown behind the photos, and alone when there are none. */
  fallbackColor: string
  /** How dark the layer over the photos is, 0–90 (%), so the white text reads. */
  overlay: number
  ribbon: { show: boolean; text: string; background: string; color: string }
  /** The page's h1. */
  heading: string
  /** Under the heading; `[[…]]` marks the highlighted words. */
  subheading: string
  headingColor: string
  textColor: string
  highlightColor: string
  align: RtoAlign
}

/** §4.3 The dark strip of short selling points, each with a check mark. Colours are hex. */
export type RtoChecksProps = {
  /** One to six short lines. */
  items: string[]
  background: string
  textColor: string
  /** The round check mark (its tick takes the background colour). */
  iconColor: string
}

/** A button: its words and where it goes (`#anchor` on the page, a site path, or `tel:`). */
export type RtoLink = { label: string; href: string }

/** §4.5 The yellow offer box: heading and footnote, check-marked points, a button. */
export type RtoOfferProps = {
  heading: string
  /** Small print under the heading. Empty: none. */
  footnote: string
  /** One to four lines; `[[…]]` marks bold, underlined words. */
  points: string[]
  cta: RtoLink
  background: string
  textColor: string
  /** The round check marks (their tick takes the background colour). */
  iconColor: string
  buttonColor: string
  buttonTextColor: string
}

/** §4.6 "How Rent-To-Own Works": numbered steps joined by a line. */
export type RtoStepsProps = {
  /** The small line above the heading. Empty: none. */
  eyebrow: string
  heading: string
  /** Two to six. */
  steps: { title: string; body: string }[]
  /** The eyebrow, the step titles, the first circle and the line. */
  accentColor: string
  /** The other circles (all of them when `highlightFirst` is off). */
  circleColor: string
  /** The first circle in the accent colour (the RTO design); off: every circle in `circleColor` (the rental design). */
  highlightFirst: boolean
  headingColor: string
  textColor: string
}

/** §4.8 The application form's panel: the words beside the form (the form itself is fixed: it sends to Zoho). */
export type RtoApplicationProps = {
  heading: string
  body: string
  /** Up to six. */
  points: string[]
  background: string
  textColor: string
}

/** One card of §4.9. Its "From" price is live: the lowest monthly price in its condition at the visitor's depot. */
export type RtoCompareCard = {
  /** The label on the photo ("NEW"). */
  badge: string
  badgeColor: string
  /** Empty: the photo of the cheapest container in this condition. */
  image: RtoImage | null
  title: string
  subtitle: string
  /** `body` may mark bold words with `[[…]]`. */
  points: { title: string; body: string }[]
  /** Opens the rent-to-own listing in this condition (at the visitor's depot). */
  buttonLabel: string
}

/** §4.9 New vs. used: two cards side by side, a link under them. */
export type RtoCompareProps = {
  /** `[[…]]` marks the accent words. */
  heading: string
  accentColor: string
  newCard: RtoCompareCard
  usedCard: RtoCompareCard
  buttonColor: string
  buttonTextColor: string
  /** Under the cards. Empty label: none. */
  readMore: RtoLink
}

/** §4.10 The homepage's reviews carousel (HomeReviews); the reviews and the rating are the site's own, not edited here. */
export type RtoReviewsProps = {
  /** `[[…]]` marks accent words (the heading is red already). */
  heading: string
}

/** §4.11 The homepage's four container cards, priced for rent-to-own (48 months) at the visitor's depot. */
export type RtoNearMeProps = {
  /** `[[…]]` marks red words. */
  heading: string
  /** The line under the heading. Empty: none. */
  intro: string
  /** The button under the cards (to the rent-to-own listing). */
  buttonLabel: string
}

/** §4.12 The homepage's logo band (TrustedBySection), centred, logos in colour. The logos are the site's own. */
export type RtoTrustedByProps = {
  /** `[[…]]` marks red words. */
  heading: string
  /** The line under the heading. Empty: none. */
  intro: string
}

/** The configurator's option buttons: the 2026 Figma design's, or the product page's. */
export type RtoOptionStyle = 'figma' | 'pdp'

/** §4.4 The configurator. Its options, prices and cart are the site's own. */
export type RtoConfiguratorProps = {
  /**
   * 'figma': square boxes, the chosen one filled navy (the design).
   * 'pdp': the product page's keys, light grey, the chosen one dark with its
   * price in gold (a red outline on a phone), to try the page with the PDP's look.
   */
  optionStyle: RtoOptionStyle
}

/** §4.13 A heading and one YouTube video (played only on click). */
export type RtoVideoProps = {
  /** `[[…]]` marks red words. */
  heading: string
  /** The YouTube id (11 characters); the admin also takes a pasted link. */
  youtubeId: string
  /** The video's name, for screen readers and the player's title. */
  title: string
}

export type RtoSectionProps = {
  hero: RtoHeroProps
  checks: RtoChecksProps
  configurator: RtoConfiguratorProps
  offer: RtoOfferProps
  process: RtoStepsProps
  application: RtoApplicationProps
  compare: RtoCompareProps
  reviews: RtoReviewsProps
  nearMe: RtoNearMeProps
  trustedBy: RtoTrustedByProps
  video: RtoVideoProps
}

export type RtoSectionInstance = {
  /** The section type: each appears once, so it is also the stable id. */
  id: RtoSectionType
  type: RtoSectionType
  enabled: boolean
  /** Only for sections that have settings (see RtoSectionProps). */
  props?: RtoSectionProps[keyof RtoSectionProps]
}

export type RtoPageTemplate = {
  sections: RtoSectionInstance[]
}
