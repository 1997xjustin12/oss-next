// TEMPORARY (2026-12-10): a frozen copy of rentToOwnContent.ts for the pre-redesign
// page at /shipping-container-rent-to-own-financing-old. Delete with that page.
/**
 * Copy and media for /shipping-container-rent-to-own-financing, carried over
 * from the WordPress page it replaced (2026-10-27). Edit here; the components
 * only lay it out.
 */

import { GOOGLE_REVIEW_STATS } from '@/config/reviews'
import type { ConfiguratorGroup } from '@/lib/configurator'

const CDN = 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana'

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
        { value: '20s', label: '20ft Standard' },
        { value: '40s', label: '40ft Standard' },
        { value: '40h', label: '40ft High Cube' },
      ],
    },
    {
      key: 'condition',
      label: 'Condition',
      options: [
        { value: 'used', label: 'Used' },
        { value: 'new', label: 'New' },
      ],
    },
    {
      key: 'grade',
      label: 'Grade',
      options: [
        { value: 'wwt', label: 'Wind & Water Tight (WWT)' },
        { value: 'cw', label: 'Cargo Worthy (CW)' },
        { value: 'iicl', label: 'IICL' },
      ],
    },
    {
      key: 'term',
      label: 'Payment Terms',
      options: [
        { value: '48', label: '48-Month' },
        { value: '36', label: '36-Month' },
        { value: '24', label: '24-Month' },
        { value: '12', label: '12-Month' },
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

export const RTO_HERO = {
  ribbon: `Starts at ${RTO_STARTING_MONTHLY.slice(1)}/month`,
  /** The page's main heading; WordPress had it as an h2 (it had no h1). */
  heading: { accent: 'Rent-To-Own', rest: 'Shipping Containers' },
  subheading: { accent: 'Instant', rest: 'Approval: Secure Your On-Site Storage Today.' },
  background: { src: `${CDN}/shipping-containers-for-sale-nearby_3CXLAqJ.webp`, alt: '' },
  badges: ['Flexible Rent-to-Own program.', 'No credit checks.', 'No hidden fees.', 'Just easy monthly payments.'],
} as const

export const RTO_OFFER = {
  ribbon: 'limited time offer',
  heading: 'Pay just $99 to get started—100% refundable at the end of your term.',
  cta: 'Get Approved in Minutes',
} as const

export const RTO_WHY = {
  zipCta: 'See My Monthly Payment',
  heading: { rest: 'Why Choose', accent: 'Rent-To-Own' },
  image: { src: `${CDN}/why-rto-1024x576webpbv_resized_desktopwebpbv_rg4ZJmn.webp`, alt: 'On-Site Storage Solutions shipping container on a delivery truck' },
  badge: { src: `${CDN}/early-payoff-discount-available-badgewebpbv.webp`, alt: 'Early payoff discount available' },
  points: [
    { title: 'Keep Your Cash', body: 'Get a rent-to-own shipping container delivered to your site with minimal upfront costs. No need to drain savings or working capital.' },
    { title: 'No Credit Check Required', body: 'Qualifying for a portable storage container RTO plan is simple. No hard credit pull, no lengthy approval process.' },
    { title: 'Build Equity With Every Payment', body: 'Every rent-to-own container payment moves you closer to full ownership. Your money works for you instead of disappearing into a rental.' },
    { title: 'Flexible Terms That Work for You', body: 'Pay off your shipping container early, return it, or cancel anytime. No penalties, no fine print surprises.' },
  ],
} as const

export type RtoStepIcon = 'cart' | 'approved' | 'autopay' | 'own'

type RtoStep = { icon: RtoStepIcon; title: string; body: string }

const RTO_STEPS: readonly RtoStep[] = [
  { icon: 'cart', title: 'Pick Your Rent-to-Own Payment Plan', body: 'Choose your shipping container size and the monthly term that fits your budget.' },
  { icon: 'approved', title: 'Get Instantly Approved', body: 'Complete the fast, no credit check application and get approved the same day.' },
  { icon: 'autopay', title: 'Set Up Autopay and Schedule Delivery', body: 'Autopay is required for all RTO container orders. We deliver your portable storage container straight to your property, and every payment builds equity.' },
  { icon: 'own', title: 'Use It & Own It', body: 'We drop the shipping container at your location. After your final payment, it is 100% yours to keep.' },
]

export const RTO_PROCESS = {
  heading: { rest: 'Shipping Container Rent-To-Own Process:', accent: 'How It Works' },
  steps: RTO_STEPS,
  zipCta: 'Get Instantly Approved',
} as const

/**
 * The payment table under step 1, as WordPress shows it: monthly payment by
 * container amount and term. Each figure is the amount over the term's divisor
 * (8.4, 13.4, 18, 22 — RTO_DIVISOR_TABLE in lib/pricing.ts).
 */
export const RTO_PAYMENT_TABLE = {
  caption: 'MCR Rent To Own',
  terms: ['12 Months', '24 Months', '36 Months', '48 Months'],
  rows: [
    { amount: '$2,000.00', monthly: ['$238.10', '$149.25', '$111.11', '$90.91'] },
    { amount: '$2,500.00', monthly: ['$297.62', '$186.57', '$138.89', '$113.64'] },
    { amount: '$3,000.00', monthly: ['$357.14', '$223.88', '$166.67', '$136.36'] },
    { amount: '$3,500.00', monthly: ['$416.67', '$261.19', '$194.44', '$159.09'] },
    { amount: '$4,000.00', monthly: ['$476.19', '$298.51', '$222.22', '$181.82'] },
  ],
} as const

export const RTO_REVIEWS_HEADING = "We've Got a Lot of [[Happy Customers]]"
/**
 * "Rent-To-Own Shipping Containers Near Me". The twelve containers and their
 * names and order as on WordPress, which also links the 12-month listing of each.
 * Each is found in the catalogue by its spec, so the link and photo stay current.
 */
export const RTO_NEAR_ME = {
  heading: { accent: 'Rent-To-Own', rest: 'Shipping Containers', accentEnd: 'Near Me' },
  intro: 'Choose your rent-to-own payment term on our website: 12, 24, 36, or up to 48 months. No credit check is required; everyone qualifies based on valid public background information. A one-time early payment discount of 33% of the remaining balance is also available for extra savings.',
  term: '12',
  items: [
    { name: 'RTO Used 40 ft Standard Shipping Container – Wind & Water Tight', size: '40s', condition: 'used', grade: 'wwt' },
    { name: 'RTO Used 40 ft Standard Shipping Container – IICL', size: '40s', condition: 'used', grade: 'iicl' },
    { name: 'RTO Used 40 ft Standard Shipping Container – Cargo Worthy', size: '40s', condition: 'used', grade: 'cw' },
    { name: 'RTO Used 40 ft High Cube Shipping Container – Wind & Water Tight', size: '40h', condition: 'used', grade: 'wwt' },
    { name: 'RTO Used 40 ft High Cube Shipping Container – IICL', size: '40h', condition: 'used', grade: 'iicl' },
    { name: 'RTO Used 40 ft High Cube Shipping Container – Cargo Worthy', size: '40h', condition: 'used', grade: 'cw' },
    { name: 'RTO Used 20 ft Standard Shipping Container – Wind & Water Tight', size: '20s', condition: 'used', grade: 'wwt' },
    { name: 'RTO Used 20 ft Standard Shipping Container – IICL', size: '20s', condition: 'used', grade: 'iicl' },
    { name: 'RTO Used 20 ft Standard Shipping Container – Cargo Worthy', size: '20s', condition: 'used', grade: 'cw' },
    { name: 'RTO New 40 ft High Cube Shipping Container – IICL', size: '40h', condition: 'new', grade: 'iicl' },
    { name: 'RTO New 40 ft Standard Shipping Container – IICL', size: '40s', condition: 'new', grade: 'iicl' },
    { name: 'RTO New 20 ft Standard Shipping Container – IICL', size: '20s', condition: 'new', grade: 'iicl' },
  ],
} as const

export const RTO_TRUSTED_HEADING = '[[Trusted By]] Organizations Like'

export const RTO_OWN_BANNER = {
  heading: `Own your own shipping container for as little as ${RTO_STARTING_MONTHLY} per month`,
  cta: 'Start My Application',
  image: { src: `${CDN}/shipping-cargo-containers-for-sale-1024x601webpbv.webp`, alt: 'Shipping cargo containers for sale' },
} as const

export const RTO_READY_BANNER = {
  heading: 'Ready to lock in your low monthly payment?',
  cta: 'See my monthly payment',
  image: { src: `${CDN}/cargo-shipping-containers-for-salewebpbv.webp`, alt: 'Cargo shipping containers for sale' },
} as const

/** Background photo behind the three call-to-action banners. */
export const RTO_BANNER_BACKGROUND = { src: `${CDN}/shipping-containers-for-sale_WbKvUCy.webp`, alt: '' } as const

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
