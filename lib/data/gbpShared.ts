/**
 * What every GBP location page shares, extracted from the live WordPress
 * pages on 2026-10-29: identical on all 11 (lib/data/gbpPages.ts holds what
 * differs).
 *
 * `GBP_SHARED_DEFAULTS` is the content: the seed the admin's shared-content
 * screen starts from, and the fallback when Redis has no record. The rest of
 * this file is wiring that is not content (the Zoho forms' CRM fields, head
 * tags, script IDs) and stays in code.
 *
 * Reference: docs/reference/gbp-subdomain-pages.md
 */

import type { GbpSharedContent } from '@/types/gbp'

// Every image is a local copy in public/images/gbp/ (downloaded from WordPress
// and its CDNs on 2026-10-29, converted to WebP): nothing here depends on the
// WordPress media library, which goes away with the headless migration.

export const GBP_SHARED_DEFAULTS: GbpSharedContent = {
  header: {
    announcement: 'Financing available — only $69/month to start! Call now: {phone}',
    logo: { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-seo-cropped-oss-logo-1-acfb75e3412f.webp', alt: 'On-Site Storage Solutions', width: 500, height: 138 },
    // In-page anchors; "Home" is the site root.
    nav: [
      { label: 'Home', href: '/' },
      { label: 'About Us', href: '#about' },
      { label: 'Types of Container', href: '#types' },
      { label: 'Why Choose Us?', href: '#choose' },
      { label: 'FAQS', href: '#faqs' },
    ],
  },
  hero: {
    tagline: 'Guaranteed Lowest Price – Fast Delivery – 100% Satisfaction',
    bullets: ['Huge Nationwide Inventory', 'Buy, Rent, or Rent-to-Own Options', 'All Container Sizes & Conditions Available'],
    quoteCtaLabel: 'Request a Quote',
    background: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-untitled-design-5-fa354129d400.webp',
    badges: [
      { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-1-82178d4e50e7.webp', alt: 'PayPal Verified', width: 500, height: 500 },
      { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-3-cf8804dc9afc.webp', alt: 'On-Site Storage Satisfaction Guarantee', width: 500, height: 500 },
      { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-seo-untitled-1080-x-1080-px-1500-x-1000-px-e1748450-9b0b3932835d.webp', alt: 'Google Trusted Store', width: 800, height: 247 },
      { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-5-e1748450766913-6dbc6d413d18.webp', alt: 'Google Reviews', width: 500, height: 192 },
      { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-4-e1748450748168-7139418be850.webp', alt: 'BBB Rated', width: 500, height: 191 },
      { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-2-e1748450730818-9bce4dc06b89.webp', alt: 'SiteTrust', width: 500, height: 238 },
    ],
  },
  // "Trusted By Organizations Like". The heading's wording is per page.
  trustedLogos: [
    { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-download-1-150x150-1-4fe7554bc274.webp', alt: 'Toyota' },
    { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-download-3-1-150x150-1-5860f3c0273a.webp', alt: 'Walt Disney' },
    { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-download-2-1-150x150-1-c94cda841377.webp', alt: 'Walmart' },
    { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-download-7-150x150-1-82dff8a0a698.webp', alt: 'Air Liquide' },
    { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-download-8-150x150-1-a877c40484dc.webp', alt: 'BNSF Railway' },
    { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-download-1-1-150x150-1-43af924f4b28.webp', alt: 'TruGreen' },
    { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-download-6-150x150-1-b1e0ed0b6534.webp', alt: 'Advance Auto Parts' },
    { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-download-9-150x150-1-92be2b42be91.webp', alt: 'Boeing' },
    { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-download-10-150x150-1-26d748333f03.webp', alt: 'FedEx' },
  ],
  // The three cards under the products heading. Each CTA dials the page's number.
  productCards: [
    {
      title: 'Rent a Shipping Container',
      features: ['Lowest Price Rate', 'Free Rent', 'Fast Delivery'],
      image: { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-rent-a-shipping-container-1024x533-dd6c23632f95.webp', alt: 'find shipping containers for rent', width: 1024, height: 533 },
    },
    {
      title: 'Buy a Shipping Container',
      features: ['Guaranteed Lowest Price', 'Huge Selection', 'Location Near You'],
      image: { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-buy-a-shipping-container-4a835923e740.webp', alt: 'find shipping containers for sale', width: 330, height: 171 },
    },
    {
      title: 'Rent-To-Own Shipping Container',
      features: ['Affordable Monthly Payment', 'Huge Selection', 'Everyone Qualifies'],
      image: { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-rent-to-own-shipping-container-3508d35bd18d.webp', alt: 'find rent to own shipping containers', width: 342, height: 180 },
    },
  ],
  reviewsHeading: "We've Got a Lot of [[Happy Customers]]",
  // "Types of Shipping Containers…": alternating rows. `accent` is the red first word.
  containerTypes: [
    {
      accent: 'Dry Van',
      rest: 'Shipping Containers',
      body: 'The most common shipping containers you see on ships, in ports, or being carried by trucks are known as dry van shipping containers. They come in different lengths and heights and they may have different door options such as double doors at one end, double doors at both ends, and open side containers with doors on the side.',
      image: { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-dry-van-shipping-containers-for-sale-6dcacd0baa76.webp', alt: 'Dry Van Shipping Container For Sale', width: 1872, height: 1404 },
    },
    {
      accent: 'Refrigerated',
      rest: 'Shipping Containers',
      body: 'Refrigerated ISO shipping containers, also known as Reefers, are insulated shipping containers that are used to transport temperature-sensitive cargo. The refrigeration equipment is part of the bulkhead wall and comes with controls allowing you to manage the interior temperature.',
      image: { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-refrigerated-shipping-containers-for-sale-1024x-729355a5b07b.webp', alt: 'Refrigerated Shipping Container For Sale', width: 1024, height: 674 },
    },
    {
      accent: 'Specialized',
      rest: 'Shipping Containers',
      body: 'Specialized shipping containers are containers that have been adapted to transport unusual cargo that won’t fit inside the typical big metal shipping containers. From transporting oversized machinery to liquids, there’s a special-purpose container for every need.',
      image: { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-specialized-shipping-containers-for-sale-1024x7-531e71ef6a71.webp', alt: 'Specialized Shipping Containers for sale', width: 1024, height: 768 },
    },
  ],
  whyChoose: {
    heading: 'Why Choose Us?',
    // Font Awesome icons on WordPress; named here by meaning.
    items: [
      { icon: 'user-shield', title: 'Experienced Staff', body: 'Founded in 2002, our senior team brings 75+ years of combined industry experience.' },
      { icon: 'medal', title: 'Customer Satisfaction', body: 'We handle everything from selecting to delivering your container. Your satisfaction is guaranteed!' },
      { icon: 'money-bill', title: 'Best Prices', body: 'We offer a Best Price Guarantee—find a lower price, and we’ll try to beat it.' },
      { icon: 'retweet', title: 'Money-Back Guarantee', body: 'Not satisfied? Return the container for a full refund (minus shipping costs).' },
    ],
  },
  about: {
    image: { src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-best-shipping-container-store-1024x576-67cd9d1b7d63.webp', alt: 'Best Shipping Container Store in USA', width: 1024, height: 576 },
    cta: 'Call Us For Assistance',
  },
  quote: { heading: 'Get the [[Best]] Pricing Now!' },
  newsletter: {
    heading: 'Get the Best Deals on Containers – [[Before Anyone Else!]]',
    body: 'Sign up to get insider access to special offers, new container arrivals, and expert tips on container storage and modifications.',
    note: 'We’ll never spam you. Just helpful info and great deals.',
    background: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-gbp-untitled-design-5-1024x534-e985be0ebcbf.webp',
  },
  faqHeading: 'Frequently Asked [[Questions]]',
  footer: {
    tagline: 'Trusted Shipping Container Solutions Across America.',
    // WordPress links the footer logo to get.onsitestorage.com.
    logoHref: 'https://get.onsitestorage.com/',
  },
}

/** The Zoho forms, now in lib/data/zohoForms.ts (shared with the homepage). */
export { ZOHO_FORMS as GBP_ZOHO_FORMS } from '@/lib/data/zohoForms'

/** Site-wide head tags every GBP page carries. Per-page SEO is in gbpPages.ts. */
export const GBP_HEAD = {
  googleSiteVerification: ['MiN4PJOfc2016bzuHs8_IckA86cSwzlMBEbZTc2XWWY', '59WM8VCznfigmB982XQ_GHURbVwfVAoGrvbraH7PGwM'],
  twitterSite: '@onsite_storage',
  facebookPublisher: 'https://www.facebook.com/OnsiteStorageSolutions/',
  siteName: 'OnsiteStorage',
  themeColor: '#FFFFFF',
} as const

/**
 * Third-party scripts on every GBP page. GTM is already in the root layout
 * (config/googleTag.ts, the same container); the others are not in the app.
 */
export const GBP_SCRIPTS = {
  gtmId: 'GTM-5X9C5P6',
  /** Meta pixel, inline on WordPress. Check whether GTM already fires it before adding it again. */
  metaPixelId: '657052321598228',
} as const
