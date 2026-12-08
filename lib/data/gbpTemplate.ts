/**
 * The GBP template presets (2026-12-07). Each page picks one (`GbpPage.template`);
 * every preset is one record the admin edits on its own screen, seeded from
 * here and falling back to its seed when Redis has none.
 *
 * - **Classic**: the eleven sections in the WordPress order, the theme and the
 *   header/footer options. Every page used it before presets, and it still
 *   lives at the original Redis key (`…:gbp:template`), so nothing moved.
 * - **Landing (paid ads)**: the client's paid-ad landing page
 *   (docs/reference/get-os-new-template.md): a minimal header, the hero with
 *   the quote form, no links out.
 *
 * No runtime imports: scripts/generate-gbp-snapshot.mjs loads this file in
 * plain Node.
 *
 * Reference: docs/reference/gbp-subdomain-pages.md ("Admin configurators")
 */

import type { GbpCoreSectionType, GbpTemplate, GbpTemplatePreset } from '@/types/gbp'

/** The minimal (ad landing) footer's text under the logo, as on the main site footer. */
export const MINIMAL_FOOTER_TEXT =
  'America’s leading shipping container wholesaler since 2002. New and used containers for sale, rent, and lease-to-own across the United States and Canada.'

const CORE_ORDER: readonly GbpCoreSectionType[] = [
  'hero',
  'trustedBy',
  'products',
  'reviews',
  'types',
  'resources',
  'whyChoose',
  'about',
  'quote',
  'newsletter',
  'faq',
]

export const GBP_TEMPLATE_DEFAULT: GbpTemplate = {
  // Ids equal the type for the built-in sections: there is one of each.
  sections: CORE_ORDER.map((type) => ({ id: type, type, enabled: true })),
  theme: { brand: '#C60C29', accent: '#FF0000', font: 'poppins' },
  header: { showCallButton: true, background: '#FFFFFF', backgroundDark: '#0A0A0A' },
  footer: { showEmail: true, showAddress: true, showHours: true },
}

/**
 * The Landing (paid ads) preset: homepage version 1 reworked to the client's
 * brief. Its words are the homepage's defaults; `{city}`, `{state}` and
 * `{phone}` are filled in per page.
 *
 * Its quote forms are **not connected yet**: they wait for the new Zoho form
 * (docs/reference/get-os-new-template.md, A4). Don't put a live page on this
 * preset until they are.
 */
export const GBP_LANDING_TEMPLATE: GbpTemplate = {
  sections: [
    {
      id: 'landingHero-main',
      type: 'landingHero',
      enabled: true,
      props: {
        badge: 'America’s #1 Container Wholesaler · Since 2002',
        heading: 'Local Shipping Containers Delivered in {city}',
        subheading: 'Whether You Want to [[Buy]], [[Rent]], Or [[Rent-To-Own]], We Deliver From A Local Hub To Save You Money On Mileage.',
        bullets: ['New & used 20ft and 40ft containers', 'Buy, rent, or rent-to-own', 'Guaranteed lowest prices, no hidden fees'],
        stats: [
          { figure: '70', label: 'Hubs strategically located' },
          { figure: '85%', label: 'Of the U.S. & Canada population in our delivery network' },
        ],
        formHeading: 'Get Your Free Container Quote in Minutes',
        background: '/images/home-banners/hero-image.webp',
      },
    },
    { id: 'trustedBy', type: 'trustedBy', enabled: true },
    {
      id: 'containerCards-main',
      type: 'containerCards',
      enabled: true,
      props: {
        heading: 'Find The Right Container For Your Needs',
        body: 'New and used 20ft and 40ft containers, delivered from the hub nearest you.',
        buttonLabel: 'Get Free Quote',
      },
    },
    {
      id: 'onsiteDifference-main',
      type: 'onsiteDifference',
      enabled: true,
      props: {
        heading: 'The On-Site Storage Difference',
        body: 'Since 2002, we have helped thousands of businesses, farms, and homeowners find the right shipping container at the right price.',
        points: [
          { title: 'No Hidden Fees', desc: 'Your quoted price is final from first inquiry to invoice.' },
          { title: '60+ Locations In The U.S. And Canada', desc: 'A local depot near you keeps mileage and delivery costs down.' },
          { title: '75+ Years Of Combined Industry Experience', desc: 'Senior staff with deep shipping container expertise answer every call.' },
          { title: 'Buy, Rent, Or Rent-To-Own', desc: 'Pick the option that fits your budget and timeline. Ask about our price match.' },
        ],
        image: { src: '/images/gregg.webp', alt: 'Gregg, On-Site Storage founder, checking an order on a clipboard', width: 1600, height: 900 },
        buttonLabel: 'Call Now: {phone}',
      },
    },
    {
      id: 'howItWorks-main',
      type: 'howItWorks',
      enabled: true,
      props: {
        eyebrow: 'Simple Process',
        heading: 'How It Works',
        subtitle: 'How To Buy Or Rent A Shipping Container In Four Steps',
        steps: [
          { title: 'Choose Your Container', desc: 'Pick the size and condition you need, or call {phone} for personal guidance.' },
          { title: 'Get a Free Quote', desc: 'Get clear pricing on purchase, rental, or rent-to-own. The quote you receive is the final price.' },
          { title: 'Confirm Your Order', desc: 'Book with our experienced team. We keep you updated from order to delivery.' },
          {
            title: 'We Deliver to You',
            desc: 'Your shipping container ships from the nearest of our depots and is placed where you need it. Delivery typically takes 3 to 7 days after checkout.',
          },
        ],
      },
    },
    {
      id: 'reviewsSlider-main',
      type: 'reviewsSlider',
      enabled: true,
      props: { heading: 'What Our Customers Say About Our Shipping Containers' },
    },
    {
      id: 'closingQuote-main',
      type: 'closingQuote',
      enabled: true,
      props: {
        heading: 'Get Your Free Container Quote in Minutes',
        points: ['No obligation: free pricing, always', 'Same-day response from our team', 'Buy, rent, or rent-to-own options', 'Delivery from a hub near you'],
        callText: 'Prefer to talk? A container specialist answers right away.',
        formHeading: 'Get Your Free Quote',
      },
    },
  ],
  theme: { brand: '#C60C29', accent: '#C60C29', font: 'roboto' },
  header: { showCallButton: true, background: '#FFFFFF', backgroundDark: '#FFFFFF', style: 'minimal' },
  footer: {
    showEmail: true,
    showAddress: true,
    showHours: false,
    style: 'minimal',
    callBar: true,
    text: MINIMAL_FOOTER_TEXT,
    phone: '',
    email: '',
    address: '',
  },
}

/** The id a page without one (or with an unknown one) renders. */
export const GBP_DEFAULT_TEMPLATE_ID = 'classic'

export const GBP_TEMPLATES: readonly GbpTemplatePreset[] = [
  {
    id: GBP_DEFAULT_TEMPLATE_ID,
    name: 'Classic',
    description: 'The WordPress GBP layout: full header and footer, eleven sections, map and quote form, blog cards, FAQ.',
    seed: GBP_TEMPLATE_DEFAULT,
  },
  {
    id: 'landing',
    name: 'Landing (paid ads)',
    description: 'For paid ads: minimal header, the quote form in the hero, no links out, a call bar on phones.',
    seed: GBP_LANDING_TEMPLATE,
  },
]

export const GBP_TEMPLATE_IDS: readonly string[] = GBP_TEMPLATES.map((preset) => preset.id)

/** The preset with this id, or Classic. */
export function gbpTemplatePreset(id: string | undefined): GbpTemplatePreset {
  return GBP_TEMPLATES.find((preset) => preset.id === id) ?? GBP_TEMPLATES[0]
}
