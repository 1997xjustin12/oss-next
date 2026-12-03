/**
 * Copy for /shipping-container-quote and /thank-you, carried over from the
 * WordPress pages they replaced (2026-12-03), word for word. Both were wholly
 * visible. WordPress linked "On-Site Storage" to the homepage; its "Terms &
 * Conditions | Privacy Policy" line is in the form's agreement.
 */

export const QUOTE_REQUEST_HERO = {
  heading: 'Shipping Container Quote Requests',
  intro: { before: 'Get a FREE shipping container quotation from the experts at ', link: 'On-Site Storage', after: '. Fill out this form and get your quote in minutes!' },
} as const

/** WordPress's heading was an h4; it is the page's h1 here. */
export const THANK_YOU = {
  heading: 'Thank you for messaging us. We will get back to you as soon as possible.',
  callBefore: 'For immediate pricing please call ',
  callAfter: '.',
  note: 'Due to the large number of requests we receive, please allow 1-2 business days for a personalized quote based on your location.',
  /** Added: WordPress's page led nowhere. */
  cta: 'Browse Containers',
} as const
