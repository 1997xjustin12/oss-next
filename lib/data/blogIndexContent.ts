/**
 * The blog listing's own words, /shipping-containers-blogs (WordPress's page,
 * read 2026-12-07 from old.onsitestorage.com). Same sections, same order, same
 * words; only the look is the app's (docs/reference/wordpress-to-next-pages.md).
 *
 * Kept as WordPress has them, for the content owner: "We‘re" with a left
 * quote, and the second paragraph without its full stop.
 */
export const BLOG_INDEX_CONTENT = {
  // WordPress's own copy of the picture, from the CDN the rest of the site uses.
  banner: {
    src: 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/shipping-container-uses-600x415.webp',
    // WordPress's alt was the file name ("Shipping Container Uses 600 415").
    alt: 'Shipping containers put to different uses',
    width: 600,
    height: 415,
  },
  heading: 'Shipping Container Blogs',
  intro:
    'On-Site Storage Solutions has the most informative and interesting shipping container blogs online. We‘re packed with handy tips and tricks, as well as insights on what’s new, used, and modified for your shipping container needs.',
  // An h3 on WordPress, straight under the h1: an h2 here, so no level is skipped.
  subheading: 'Shipping Container Designs, News, Tips & More',
  body: 'Find out how our containers can save you money, how to choose which modifications would best suit your needs, view container designs, see creative container uses, and read about the latest container trends from around the world. Check out some of our shipping container blogs and articles to see why our team loves shipping containers',
} as const
