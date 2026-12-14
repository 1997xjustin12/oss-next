import type { RtoChecksProps, RtoConfiguratorProps, RtoHeroProps } from '@/types/rtoPage'

/**
 * The rental page's template (Admin → Rental Page): the yellow bar above the
 * site header, and the page's sections in order, each shown or hidden, with
 * the content and look of the sections redesigned so far.
 * docs/reference/shipping-container-rental-page.md §3.2.
 *
 * Built like the rent-to-own page's (types/rtoPage.ts), and the redesigned
 * sections that look the same use its components and settings (hero, checks).
 * Every section type appears once. A section not redesigned yet has no
 * settings (`props` absent): it can be moved and hidden, and its words stay in
 * lib/data/rentalContent.ts until its redesign moves them here.
 */

export type RentalSectionType =
  | 'hero'
  | 'checks'
  | 'configurator'
  // Not redesigned yet: today's sections, moved and hidden only.
  | 'intro'
  | 'featured'
  | 'instantPricing'
  | 'why'
  | 'steps'
  | 'socialProof'
  | 'video'
  | 'products'
  | 'financing'
  | 'faq'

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

export type RentalSectionProps = {
  hero: RtoHeroProps
  checks: RtoChecksProps
  /** The option buttons' look; the options, prices and cart are the site's own (rental products only). */
  configurator: RtoConfiguratorProps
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
