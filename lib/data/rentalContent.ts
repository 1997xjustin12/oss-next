import { CONTACT_NUMBER, telHref } from '@/lib/helpers'
import { ROUTES } from '@/config/routes'
import { p, type LandingFaq } from './containerLandingContent'
import { RTO_CONFIGURATOR } from './rentToOwnContent'
import type { DepotFeaturedKey } from '@/services/search.service'
import type { ConfiguratorGroup } from '@/lib/configurator'

/**
 * /shipping-container-rental, word for word from WordPress (visible sections
 * only; shared parts in containerLandingContent.ts).
 *
 * Left out, hidden on every device on WordPress: "Shipping Containers For Rent
 * Near Me — We Serve All 50 U.S. States And Canada" and its store-locator
 * shortcode. WordPress's per-device duplicates appear once (the desktop copy:
 * its mobile copies gave (888) 667-4834 and "Rent-To-Own A Containers").
 *
 * Changed: the FAQ's (888) 667-4834 is the sales line, (888) 977-9085, as on
 * every migrated page.
 *
 * Since the 2026 redesign (released 2026-12-15) only what the new page still
 * uses is here: its FAQ, the configurator, and the structured data's product.
 * The old intro, why-rent, products and financing words were removed with
 * their sections (docs/reference/shipping-container-rental-page.md §4.14).
 */

/** WordPress's row: the same three used WWT containers, to rent. */
export const RENTAL_FEATURED_SPECS: readonly DepotFeaturedKey[] = ['used_20s_wwt', 'used_40s_wwt', 'used_40h_wwt']

/**
 * The configurator (2026 redesign, docs/reference/shipping-container-rental-page.md
 * §4.4): the rent-to-own page's, on the depot's **rental** products only
 * (getConfiguratorProducts filters on `payment_type`). Same size, condition and
 * grade boxes; the terms are the rental listings' 12 / 6 / 3 months, 12 first,
 * as in the design. Rentals are stocked used and wind & water tight today, so
 * New, Cargo Worthy and IICL show as not available until a depot lists them.
 */
export const RENTAL_CONFIGURATOR = {
  paymentType: 'rental',
  groups: [
    ...RTO_CONFIGURATOR.groups.filter((group) => group.key !== 'term'),
    {
      key: 'term',
      label: 'Payment Terms',
      options: [
        { value: '12', label: '12 months' },
        { value: '6', label: '6 months' },
        { value: '3', label: '3 months' },
      ],
    },
  ] satisfies readonly ConfiguratorGroup[],
  defaults: { size: '20s', condition: 'used', grade: 'wwt', term: '12' },
  /** The term "Starts at" quotes: the lowest monthly rent. */
  leadTerm: '12',
  fallbackRating: RTO_CONFIGURATOR.fallbackRating,
  maxQuantity: RTO_CONFIGURATOR.maxQuantity,
} as const

/** The structured data's product name, as WordPress declared it. */
export const RENTAL_PRODUCT_NAME = 'Rental Used 20 ft Standard Shipping Container - Wind & Water Tight (WWT)'

const PHONE = { text: CONTACT_NUMBER, href: telHref(CONTACT_NUMBER) }

export const RENTAL_FAQS: readonly LandingFaq[] = [
  { question: 'Can I rent a shipping container?', answer: [p('Yes. If you’re searching for a great value, On-site Storage Solutions provides container rental services for portable shipping containers in various sizes to meet your storage needs.')] },
  { question: 'How much does it cost to rent a shipping container?', answer: [p('A shipping container rental typically costs between $95 and $175 a month. The price varies depending on the location, term of the rental, size of the container, and any other services or modifications needed.')] },
  { question: 'Where can I find a shipping container rental near me?', answer: [p('We have over 60+ locations across the country and provide quick delivery and low rates, so you can get all the storage you need in no time. Give us a call at ', PHONE, ' and we’ll take care of everything from there')] },
  {
    question: 'What size of shipping container should I rent?',
    answer: [
      p('Depending on your purpose for renting a shipping container, you must select the size of the container that best suits your needs. Whether you need extra area for :'),
      {
        ul: [
          ['Temporary storage space while remodeling your home. – A 20′ storage container provides close to 1,360 cubic feet of storage space – enough room to store the furniture and household items from a 3-to-4 bedroom house. If you need more room, our 40′ storage containers offer double the space; however, remember that items you load first will be difficult to reach since there’s only one set of double doors at one end. Check out our guide for help with deciding which size is best for you.'],
          ['Creating a temporary office space for your job site – Usually, a 20-foot container will suit your office space needs.'],
          ['Storing building supplies or heavy equipment -we recommend renting a 40ft container so you’ll be able to move about freely as you load and unload the container.'],
        ],
      },
      p('Cold storage needs – we recommend a ', { text: 'refrigerated container', href: ROUTES.REEFER }, ' which is typically available in a 40-foot size. You will very rarely get cost savings when renting a 20-foot refrigerated container because they are not commonly available.'),
    ],
  },
  { question: 'How do I rent a shipping container?', answer: [p('Our rental process is simple and affordable: just shop for a rental near you, select the container that works best for you, and pay the first month’s rent, last month’s rent, and delivery & pick-up fee in advance. Once your lease agreement is complete, we’ll coordinate delivery – just give us a call at ', PHONE, ' if you have any questions! Our experts are here to help.')] },
  { question: 'Should I buy or rent a shipping container?', answer: [p('Renting a shipping container is an affordable security option if you need it for temporary moving and storage. If you need long-term or permanent storage then purchasing is a better option. We also offer container financing to make purchasing easier and we also have consignment and buyback options.')] },
  { question: 'Is it better to rent vs rent-to-own?', answer: [p('When renting a container none of the payments work towards owning the container whereas you can own the container at the end of your rental term – and there’s no need for a credit check! Plus, we offer four easy-term options to choose from.')] },
  { question: 'Shipping Containers vs Pods?', answer: [p('Shipping containers are frequently compared to pods. The similarities are that they are both self-contained containers suitable for storage. Pods are generally smaller storage units, typically 10-foot boxes and they are not considered to be wind and watertight or rodent-proof. Most consumers use pods for short-term storage needs or for cross-country moves because they are easily transportable. Shipping containers are much larger. They are constructed of heavy-duty 14 gauge corrugated corten steel. They are wind and watertight and offer a better long-term storage solution because they can keep your items secure, dry, and free from pests.')] },
]
