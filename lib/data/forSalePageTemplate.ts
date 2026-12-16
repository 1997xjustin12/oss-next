import type { ForSaleHowToBuyProps, ForSaleAccessoriesProps, ForSaleCardsProps, ForSaleFaqProps, ForSalePageTemplate, ForSaleQuoteProps, ForSaleSizesProps, ForSaleSectionProps, ForSaleSectionType, ForSaleSpecialsProps, ForSaleStatesProps, ForSaleTopBarProps } from '@/types/forSalePage'
import type { RtoChecksProps, RtoConfiguratorProps, RtoHeroProps, RtoReviewsProps, RtoTrustedByProps, RtoVideoProps } from '@/types/rtoPage'

/**
 * The for-sale page's template as the code ships it: what the page shows
 * until Admin → For-Sale Page publishes changes, what "Reset" goes back to,
 * and what renders while Redis can't be read.
 * docs/reference/shipping-containers-for-sale-page.md §3.2, §4.
 *
 * No imports beyond types: the top bar's default is read by the site layout,
 * so whatever this file imports ships with every page.
 */

/** The sections in the page's order, and what the admin calls them. */
export const FOR_SALE_SECTION_LABELS: Record<ForSaleSectionType, string> = {
  hero: 'Hero',
  checks: 'Check-mark strip',
  configurator: 'Configurator (pick a container to buy)',
  specials: 'Onsite specials (photo banner and black band)',
  howToBuy: 'How to buy in 4 steps',
  quote: 'Quote form (free container quote)',
  sizes: 'Size table (live depot prices)',
  conditions: 'Compare conditions (cards)',
  types: 'Explore container types (cards)',
  accessories: 'Popular accessories (pick 4 products)',
  reviews: 'Reviews (Google carousel)',
  states: 'States we deliver to (dark band)',
  trustedBy: 'Trusted by (logos)',
  video: 'Video (buying FAQs)',
  faq: 'FAQ (no heading)',
}

export const FOR_SALE_SECTION_ORDER = Object.keys(FOR_SALE_SECTION_LABELS) as ForSaleSectionType[]

/** §4.1, from the 2026 design: the rental and rent-to-own pages' yellow, the buy offer. */
export const FOR_SALE_TOP_BAR_DEFAULT: ForSaleTopBarProps = {
  text: 'Own A Shipping Container For As Low As $999',
  background: '#F4BE3C',
  textColor: '#1A1A1A',
}

/**
 * §4.2, from the 2026 design (its missing space after "needs," added). No
 * photos until they are picked in Media: the grey shows.
 */
export const FOR_SALE_HERO_DEFAULT: RtoHeroProps = {
  images: [],
  fallbackColor: '#6B7280',
  overlay: 55,
  ribbon: { show: true, text: 'For as low as $999', background: '#F4BE3C', color: '#1A1A1A' },
  heading: 'Shipping Containers [[For Sale]]',
  subheading:
    'Buying a shipping container is simple: choose the size and condition that fit your needs, enter your ZIP code for local pricing, and order online or talk to our container experts. With one transparent upfront payment, we dispatch directly from 50+ depots across the U.S. and Canada for fast local delivery, giving you permanent, secure storage on your property.',
  headingColor: '#FFFFFF',
  textColor: '#FFFFFF',
  highlightColor: '#F4BE3C',
  align: 'center',
}

/** §4.3, from the 2026 design. */
export const FOR_SALE_CHECKS_DEFAULT: RtoChecksProps = {
  items: ['Transparent pricing.', 'Huge selection.', 'Fast local delivery.', 'No hidden fees.'],
  background: '#333333',
  textColor: '#FFFFFF',
  iconColor: '#F4BE3C',
}

/**
 * §4.4: the option buttons look like the 2026 design's ("figma") until the
 * admin picks the product page's ("pdp").
 */
export const FOR_SALE_CONFIGURATOR_DEFAULT: RtoConfiguratorProps = { optionStyle: 'figma' }

/**
 * §4.5, from the 2026 design. No photo until one is picked in Media: the
 * fallback colour shows. The button calls the sales line.
 */
export const FOR_SALE_SPECIALS_DEFAULT: ForSaleSpecialsProps = {
  image: null,
  fallbackColor: '#9CC3E6',
  textSide: 'right',
  glowColor: '#FFFFFF',
  glowStrength: 90,
  badge: { show: true, text: 'Onsite Specials', background: '#BD112A', color: '#FFFFFF', starColor: '#F4BE3C' },
  heading: 'Cheaper Prices [[Than What We Advertise!]]',
  headingColor: '#111111',
  accentColor: '#BD112A',
  text: 'Get unadvertised discount rates on select 20ft & 40ft containers.',
  textColor: '#333333',
  cta: { label: 'Call (888) 977-9085', href: 'tel:+18889779085' },
  buttonColor: '#BD112A',
  buttonTextColor: '#FFFFFF',
  band: {
    show: true,
    heading: 'Call Before Promo Stock Runs Out. Speak with Our Team for Our Best Local Prices!',
    note: '*Limited inventory. Offer valid while promo stock lasts.',
    background: '#000000',
    textColor: '#FFFFFF',
  },
}

/**
 * §4.6, from the 2026 design: the old page's four steps (step one's "find
 * perfect match" now "find the perfect match"), as the rental page's steps,
 * and a button to the delivery guide.
 */
export const FOR_SALE_HOW_TO_BUY_DEFAULT: ForSaleHowToBuyProps = {
  eyebrow: 'Simple process',
  heading: 'How To Buy Shipping Containers In [[4 Easy Steps]]',
  steps: [
    { title: 'Browse Our Inventory', body: 'Explore our online catalog, where you can filter containers by size, condition, and features to find the perfect match.' },
    { title: 'Request a Quote', body: 'Use our simple online form to inquire about pricing. Provide details about the container you’re interested in, and we’ll get back to you with a competitive quote.' },
    { title: 'Consultation', body: 'Our knowledgeable sales team is available to discuss your needs and help you finalize your purchase. We offer guidance on the best options for your specific use case.' },
    { title: 'Delivery', body: 'We provide reliable delivery services across the nation. Our logistics team ensures your container is delivered safely and on time to your specified location.' },
  ],
  accentColor: '#BD112A',
  circleColor: '#444444',
  highlightFirst: false,
  headingColor: '#333333',
  textColor: '#444444',
  cta: { label: 'How Does Container Delivery And Site Placement Work?', href: '/complete-shipping-container-delivery-guide/' },
  buttonColor: '#BD112A',
  buttonTextColor: '#FFFFFF',
}

/**
 * §4.7, from the 2026 design. The form is a placeholder until its Zoho form
 * is given (components/forSale/ForSaleQuoteFormPlaceholder.tsx).
 */
export const FOR_SALE_QUOTE_DEFAULT: ForSaleQuoteProps = {
  title: 'Get A Free [[Container]] Quote',
  titleColor: '#333333',
  accentColor: '#BD112A',
  heading: 'Your container, at the right price.',
  body: 'Pick your container size and tell us where it’s going. We reply the same day with an accurate, no-obligation price and delivery timeline from the nearest depot.',
  points: [
    'No obligation. Free pricing always.',
    'Same-day response from our team.',
    'New and used containers in every grade.',
    '20ft, 40ft and 40ft High Cube sizes.',
    'The price you are quoted is the price you pay.',
  ],
  background: '#2B2B2B',
  textColor: '#FFFFFF',
}

/** §4.8, from the 2026 design. The prices are live (the visitor's depot, else the default depot). */
export const FOR_SALE_SIZES_DEFAULT: ForSaleSizesProps = {
  heading: 'Find The Right Container [[Size For You]]',
  headingColor: '#333333',
  accentColor: '#BD112A',
  labels: {
    feature: 'Feature',
    price: { label: 'Starting Price', note: '({location} Depot)' },
    exterior: { label: 'Exterior Size', note: '(Footprint)' },
    interior: { label: 'Interior Space', note: '(Usable Room)' },
    uses: { label: 'Best Used For (Common Applications)', note: '' },
  },
  standard20: {
    label: '20ft Standard',
    exterior: `20' long × 8' wide × 8'6" tall`,
    interior: `19'4" long × 7'9" wide × 7'10" tall`,
    uses: [
      '[[Residential & personal storage:]] Fits in a standard driveway for yard tools, mowers, ATVs, and seasonal gear',
      '[[Home renovations & moves:]] Holds furniture, appliances, and boxed belongings',
      '[[Retail & seasonal overflow:]] Keeps extra store stock, fixtures, or local business inventory secure on-site',
      '[[Small job sites:]] Locks up hand tools, compact equipment, and daily contractor supplies',
    ],
  },
  standard40: {
    label: '40ft Standard',
    exterior: `40' long × 8' wide × 8'6" tall`,
    interior: `39'5" long × 7'9" wide × 7'10" tall`,
    uses: [
      '[[Residential & vehicle storage:]] Stores cars, tractors, farm equipment, and large personal property collections',
      '[[Full-home moves & remodels:]] Holds the entire contents of a large household in one secure container',
      '[[Commercial & warehouse overflow:]] Fits up to 20 standard pallets on the floor for bulk business inventory',
      '[[Large construction sites:]] Stores lumber, piping, scaffolding, and heavy crew equipment',
    ],
  },
  highCube40: {
    label: '40ft High Cube',
    exterior: `40' long × 8' wide × 9'6" tall`,
    interior: `39'5" long × 7'9" wide × 8'10" tall`,
    uses: [
      '[[Residential & vehicle storage:]] Stores cars, tractors, farm equipment, and large personal property collections',
      '[[Full-home moves & remodels:]] Holds the entire contents of a large household in one secure container',
      '[[Commercial & warehouse overflow:]] Fits up to 20 standard pallets on the floor for bulk business inventory',
      '[[Large construction sites:]] Stores lumber, piping, scaffolding, and heavy crew equipment',
    ],
  },
  footnote: 'Sample pricing shown for {location} depot; actual rates may vary by location and availability.',
  readMore: { label: 'Not Sure Which Container Size to Choose?', href: '/the-typical-size-of-shipping-containers-an-overview/' },
  shadeColor: '#F5F5F5',
}

/**
 * §4.9, from the 2026 design. No photos and no card links until they are set
 * in the admin (the design's links weren't given).
 */
export const FOR_SALE_CONDITIONS_DEFAULT: ForSaleCardsProps = {
  heading: 'Compare Container [[Conditions]]',
  headingColor: '#333333',
  accentColor: '#BD112A',
  background: '#F4F4F4',
  cardColor: '#FFFFFF',
  cards: [
    {
      image: null,
      title: 'New (One-Trip)',
      body: 'Manufactured in Asia and shipped with cargo just once to keep prices low. Expect clean, like-new condition with only minor dents or scrapes from ocean transit, backed by a 5-year manufacturer’s paint warranty.',
      href: '',
    },
    {
      image: null,
      title: 'Used',
      body: 'Retired after 5 to 15 years of ocean service and graded for structural soundness. Shows surface rust, dents, and original shipping line markings—our most popular, budget-friendly choice for secure storage or cargo transport.',
      href: '',
    },
    {
      image: null,
      title: 'Refurbished',
      body: 'Used Wind and Water Tight containers that are prepped, primed, and repainted to extend their lifespan. Available in Typical (exterior), Full (interior and exterior), or Factory (complete overhaul with new gaskets) finishes.',
      href: '',
    },
  ],
  readMore: { label: 'Should I Buy a New or Used Container?', href: '/new-and-used-shipping-containers-for-sale-pros-and-cons/' },
}

/**
 * §4.10, from the 2026 design: grey cards on white. The photos and links are
 * the old page's "Shipping Container Types" cards' (all three pages load);
 * the Dry Van text's doubled "Dry Van Containers" at its start removed.
 */
export const FOR_SALE_TYPES_DEFAULT: ForSaleCardsProps = {
  heading: 'Explore Container [[Types]]',
  headingColor: '#333333',
  accentColor: '#BD112A',
  background: '#FFFFFF',
  cardColor: '#F4F4F4',
  cards: [
    {
      image: { src: 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2024/08/08113924/dry-van-image-66b4ae52c18db.webp', alt: 'Dry van shipping container', width: 530, height: 609 },
      title: 'Dry Van Containers',
      body: 'The most common shipping containers you see on ships, in ports, or being carried by trucks are known as dry van shipping containers. They come in different lengths and heights and they may have different door options such as double doors at one end, double doors at both ends, and open side containers with doors on the side.',
      href: '/dry-van-shipping-container/',
    },
    {
      image: { src: 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2024/10/07053012/Reefer.webp', alt: 'Refrigerated shipping container', width: 367, height: 426 },
      title: 'Refrigerated (Reefer) Containers',
      body: 'Refrigerated ISO shipping containers, also known as Reefers, are insulated shipping containers that are used to transport temperature-sensitive cargo. The refrigeration equipment is part of the bulkhead wall and comes with controls allowing you to manage the interior temperature.',
      href: '/reefer-refrigerated-container/',
    },
    {
      image: { src: 'https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2024/10/07053303/Special.webp', alt: 'Specialty shipping containers', width: 367, height: 426 },
      title: 'Specialty Containers',
      body: 'Specialty shipping containers are adapted to haul and store oversized machinery, liquids, and irregular cargo that won’t fit inside standard dry containers. From flat rack, open-side, and open-top designs to shipping container chassis and more, these special-purpose builds make loading and moving unusual cargo straightforward.',
      href: '/specialty-shipping-containers/',
    },
  ],
  readMore: { label: 'Learn More About Container Types', href: '/shipping-container-types/' },
}

/**
 * §4.11, from the 2026 design. No products picked: the row shows the first
 * four the Added to Cart dialog offers until four are picked in the admin.
 */
export const FOR_SALE_ACCESSORIES_DEFAULT: ForSaleAccessoriesProps = {
  heading: 'Popular Accessories [[Customers Also Buy]]',
  headingColor: '#333333',
  accentColor: '#BD112A',
  background: '#F4F4F4',
  products: [],
  productButtonLabel: 'View Product',
  cta: { label: 'View All Accessories', href: '/shipping-container-accessory-products/' },
  buttonColor: '#BD112A',
  buttonTextColor: '#FFFFFF',
}

/** §4.12, from the 2026 design: the rental page's heading. */
export const FOR_SALE_REVIEWS_DEFAULT: RtoReviewsProps = {
  heading: 'Your Trusted Choice for Shipping Containers with [[1,000+ Happy Customers]]',
}

/** §4.13, from the 2026 design: the homepage's band and words. */
export const FOR_SALE_STATES_DEFAULT: ForSaleStatesProps = {
  eyebrow: 'Coverage',
  heading: 'Delivering Across All 50 States',
  text: 'With {depots} depots nationwide, we deliver to residences, construction sites, farms, and businesses everywhere.',
}

/** §4.14: the rental page's heading (the design's "Organization" made plural). The logos are the site's own. */
export const FOR_SALE_TRUSTED_BY_DEFAULT: RtoTrustedByProps = {
  heading: '[[Trusted By]] Organizations Like',
  intro: '',
}

/** §4.15, from the 2026 design: "Your Top 5 FAQs Answered" (5:29), the video the GBP pages play beside their FAQ. */
export const FOR_SALE_VIDEO_DEFAULT: RtoVideoProps = {
  heading: 'Your Top 5 FAQs Answered: Buying a Shipping Container Made Easy',
  youtubeId: '_eezA15UXHM',
  title: 'Your Top 5 FAQs Answered: Buying a Shipping Container Made Easy | On-Site Storage Solutions',
}

/**
 * §4.16: today's six, word for word from the WordPress page (its typo
 * "Shipping are primarily made from" kept for the content owner). Also the
 * location pages' FAQ (FOR_SALE_FAQS, lib/data/forSaleContent.ts), which does
 * not change with the admin.
 */
export const FOR_SALE_FAQ_DEFAULT: ForSaleFaqProps = {
  items: [
    {
      question: 'What is a shipping container?',
      answer:
        'A shipping container is a standardized metal box used to transport goods internationally. It comes in various sizes, typically 20 or 40 feet long, and is designed to be easily loaded onto ships, trucks, and trains. Containers revolutionized global trade by simplifying handling and logistics, ensuring goods’ safety and enabling efficient intermodal transportation.',
    },
    {
      question: 'What is cost of shipping container?',
      answer:
        'On average, used shipping containers can range from $1,200 to $8,000, while new or one-trip containers can cost between $2,850 and $7,800. Prices may also be influenced by additional features and specific requirements.',
    },
    {
      question: 'What is a conex box?',
      answer:
        'Conex box also known as a shipping container, is a metal container designed to transport goods overseas. These boxes are made of steel and come in various sizes, with the most common being 20 or 40 feet in length.',
    },
    {
      question: 'What material are shipping containers made from?',
      answer:
        'Shipping are primarily made from a special type of steel called corten steel or weathering steel. Corten steel is known for its durability and resistance to corrosion, making it suitable for withstanding harsh weather conditions during shipping and storage',
    },
    {
      question: 'What is the size of a shipping container?',
      answer:
        'Shipping containers are available in various sizes, with the most common being 20 feet and 40 feet long. The width and height of a standard container are around 8 feet and 8 feet 6 inches, respectively. High cube containers have an added foot of height, measuring approximately 9 feet 6 inches tall.',
    },
    {
      question: 'What is the floor of a shipping container made of?',
      answer:
        'The floor of a shipping container is commonly a 1-1/8 inch thick marine plywood. This particular type of plywood is specially designed to withstand the harsh conditions of marine environments, ensuring durability and strength. However, it is worth noting that certain containers may feature alternative flooring materials like bamboo, vinyl, or even steel.',
    },
  ],
}

/** The settings each editable section starts with (and "Reset" goes back to). */
export const FOR_SALE_SECTION_DEFAULTS: { [K in keyof ForSaleSectionProps]: ForSaleSectionProps[K] } = {
  hero: FOR_SALE_HERO_DEFAULT,
  checks: FOR_SALE_CHECKS_DEFAULT,
  configurator: FOR_SALE_CONFIGURATOR_DEFAULT,
  specials: FOR_SALE_SPECIALS_DEFAULT,
  howToBuy: FOR_SALE_HOW_TO_BUY_DEFAULT,
  quote: FOR_SALE_QUOTE_DEFAULT,
  sizes: FOR_SALE_SIZES_DEFAULT,
  conditions: FOR_SALE_CONDITIONS_DEFAULT,
  types: FOR_SALE_TYPES_DEFAULT,
  accessories: FOR_SALE_ACCESSORIES_DEFAULT,
  reviews: FOR_SALE_REVIEWS_DEFAULT,
  states: FOR_SALE_STATES_DEFAULT,
  trustedBy: FOR_SALE_TRUSTED_BY_DEFAULT,
  video: FOR_SALE_VIDEO_DEFAULT,
  faq: FOR_SALE_FAQ_DEFAULT,
}

export const hasForSaleSettings = (type: ForSaleSectionType): type is keyof ForSaleSectionProps => type in FOR_SALE_SECTION_DEFAULTS

export const FOR_SALE_PAGE_DEFAULT: ForSalePageTemplate = {
  topBar: FOR_SALE_TOP_BAR_DEFAULT,
  sections: FOR_SALE_SECTION_ORDER.map((type) => ({
    id: type,
    type,
    enabled: true,
    ...(hasForSaleSettings(type) ? { props: FOR_SALE_SECTION_DEFAULTS[type] } : {}),
  })),
}
