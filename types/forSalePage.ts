import type { RentalTopBarProps } from '@/types/rentalPage'
import type { RtoChecksProps, RtoConfiguratorProps, RtoHeroProps } from '@/types/rtoPage'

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
  | 'intro'
  | 'featured'
  | 'instantPricing'
  | 'howToBuy'
  | 'steps'
  | 'socialProof'
  | 'why'
  | 'types'
  | 'options'
  | 'guarantee'
  | 'faq'

/** The announcement bar above the site header, on this page only: the rental page's bar, with this page's words. */
export type ForSaleTopBarProps = RentalTopBarProps

export type ForSaleSectionProps = {
  /** §4.2 The rent-to-own page's hero, with this page's settings. */
  hero: RtoHeroProps
  /** §4.3 The rent-to-own page's check-mark strip. */
  checks: RtoChecksProps
  /** §4.4 The rent-to-own page's configurator, on the depot's purchase products: the option buttons' look. */
  configurator: RtoConfiguratorProps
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
