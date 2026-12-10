/**
 * Copy and media for /shipping-container-rent-to-own-financing, carried over
 * from the WordPress page it replaced (2026-10-27). Edit here; the components
 * only lay it out.
 */

import { GOOGLE_REVIEW_STATS } from '@/config/reviews'
import type { ConfiguratorGroup } from '@/lib/configurator'

/**
 * The configurator under the hero (the WordPress plugin's "rto-tc" block).
 *
 * Option values are the spec-file codes (`used`, `20s`, `cw`, …), so a product's
 * specs, these options and the gallery's `<condition>_<size>_<grade>` files all
 * use one vocabulary. Groups cascade in this order; the last is the term.
 */
export const RTO_CONFIGURATOR = {
  paymentType: 'rto',
  groups: [
    {
      key: 'size',
      label: 'Size',
      options: [
        { value: '20s', label: '20 FT Standard' },
        { value: '40s', label: '40 FT Standard' },
        { value: '40h', label: '40 FT High Cube' },
      ],
    },
    {
      key: 'condition',
      label: 'Condition',
      options: [
        { value: 'new', label: 'New' },
        { value: 'used', label: 'Used' },
      ],
    },
    {
      key: 'grade',
      label: 'Grade',
      options: [
        { value: 'wwt', label: 'Wind & Water Tight' },
        { value: 'cw', label: 'Cargo Worthy' },
        { value: 'iicl', label: 'IICL' },
      ],
    },
    {
      key: 'term',
      label: 'Payment Terms',
      options: [
        { value: '48', label: '48 months' },
        { value: '36', label: '36 months' },
        { value: '24', label: '24 months' },
        { value: '12', label: '12 months' },
      ],
    },
  ] satisfies readonly ConfiguratorGroup[],
  defaults: { size: '20s', condition: 'used', grade: 'wwt', term: '48' },
  /** The term "Pricing Starts at" quotes. */
  leadTerm: '48',
  /** Shown when the selected product has no rating of its own: the company's Google rating, as every other card shows. */
  fallbackRating: GOOGLE_REVIEW_STATS.rating,
  maxQuantity: 5,
} as const

/** The page's lead price: a $1,350 container over the 48-month term. */
export const RTO_STARTING_MONTHLY = '$61.36'

export const RTO_FAQS = [
  {
    question: 'What if I want to pay it off early?',
    answer: 'We offer a 33% Early Payoff Discount on your remaining balance, available at any time during your contract, except during the last 6 months. For example, if you have 18 months left and owe $6,000, you would only pay $4,020. The sooner you pay it off, the more you save.',
  },
  {
    question: "What happens if I don't need it anymore?",
    answer: 'You can cancel at any time. If you cancel before delivery, the process is simple, and there is no delivery to reverse. If the container has already been delivered, a retrieval fee applies, and your account must be current on payments before we can coordinate a pickup. Please note that prior rental payments already made are not refunded upon return.',
  },
  {
    question: 'Are there hidden maintenance fees?',
    answer: 'No. Your monthly payment is your rental payment, nothing more. There is no interest, no principal, and no surprise buyout at the end of your term. Once your final payment is made, the container is yours.',
  },
  {
    question: 'What is the liability damage waiver?',
    answer: 'The Liability Damage Waiver (LDW) protects your container in situations outside your control, such as fire, windstorm, or hail damage. If something happens to the unit, you are covered for the total remaining balance of your contract. Please note that the LDW covers the container itself, not the contents inside it.',
  },
  {
    question: 'How do I reduce my monthly payments?',
    answer: 'Two easy ways: choose a longer term (we offer 12, 24, 36, and 48-month options, and the longer the term, the lower the monthly payment), or put extra money down upfront. Any extra down payment gets spread across your remaining term to lower what you owe each month.',
  },
  {
    question: 'Where do I go to apply?',
    answer: 'Just reach out to one of our sales agents, and we will generate a free instant quote for you. The quote will include an Apply Online link you can click to complete your application. No credit check is required, and approval is typically same-day.',
  },
  {
    question: 'Is the Rent-to-Own payment option available for all types and conditions of containers?',
    answer: 'RTO is available on most standard containers. Modifications are supported, such as adding doors, windows, and vents, as long as our dealer handles them. We are not able to process RTO on AS-IS containers or units with plumbing, extensive electrical, flooring, or drywall. If you are unsure about your configuration, just ask us, and we will let you know what is possible.',
  },
  {
    question: 'How much does it cost?',
    answer: 'Your total cash price is the container price plus delivery. From there, your down payment is as low as 10% for single container deliveries within 250 miles, or 20% for longer distances or modified units. You then choose a term of 12, 24, 36, or 48 months, and your monthly payment is set from there. Contact us for a free instant quote with your specific size and location.',
  },
  {
    question: 'How many containers can I order if I plan to Rent-to-Own?',
    answer: 'We can accommodate orders for two containers under our RTO program. Two-container orders require a 20% down payment, and delivery must be within 200 miles. If you need more than two units, reach out to our team, and we will walk you through the best options available.',
  },
] as const
