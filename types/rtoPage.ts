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
  | 'whyChoose'
  | 'process'
  | 'paymentTable'
  | 'application'
  | 'reviews'
  | 'nearMe'
  | 'trustedBy'
  | 'ownBanner'
  | 'faq'
  | 'readyBanner'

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
  /** The other circles. */
  circleColor: string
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

export type RtoSectionProps = {
  hero: RtoHeroProps
  checks: RtoChecksProps
  offer: RtoOfferProps
  process: RtoStepsProps
  application: RtoApplicationProps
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
