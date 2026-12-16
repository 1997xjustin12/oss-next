import { FOR_SALE_FAQ_DEFAULT } from './forSalePageTemplate'
import { p, type LandingFaq } from './containerLandingContent'
import { RTO_CONFIGURATOR } from './rentToOwnContent'
import type { ConfiguratorGroup } from '@/lib/configurator'
import type { ForSaleFaqItem } from '@/types/forSalePage'

/**
 * /shipping-containers-for-sale: what its 2026 redesign keeps in code. The
 * sections' words are in Admin → For-Sale Page (lib/data/forSalePageTemplate.ts).
 */

/**
 * The configurator (2026 redesign, docs/reference/shipping-containers-for-sale-page.md
 * §4.4): the rent-to-own page's, on the depot's **purchase** products only
 * (getConfiguratorProducts filters on `payment_type` = buy). Same size,
 * condition and grade boxes, no term: one price per container, shown under
 * each size as in the design.
 */
export const FOR_SALE_CONFIGURATOR = {
  paymentType: 'buy',
  groups: RTO_CONFIGURATOR.groups.filter((group) => group.key !== 'term') satisfies readonly ConfiguratorGroup[],
  defaults: { size: '20s', condition: 'used', grade: 'wwt' },
  /** The group with a price under each option. */
  priceGroup: 'size',
  fallbackRating: RTO_CONFIGURATOR.fallbackRating,
  maxQuantity: RTO_CONFIGURATOR.maxQuantity,
} as const

/** The FAQ's answers as the shared FAQ drawers take them: a blank line starts a new paragraph. */
export function forSaleFaqs(items: readonly ForSaleFaqItem[]): LandingFaq[] {
  return items.map(({ question, answer }) => ({
    question,
    answer: answer
      .split(/\n\s*\n/)
      .map((para) => para.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .map((para) => p(para)),
  }))
}

/** The for-sale page's default FAQ, for the location pages (lib/data/locationTemplate.ts). */
export const FOR_SALE_FAQS: readonly LandingFaq[] = forSaleFaqs(FOR_SALE_FAQ_DEFAULT.items)
