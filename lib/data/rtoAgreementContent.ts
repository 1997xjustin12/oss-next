/** Copy for /rent-to-own-agreement and /rent-to-own-accept, word for word from the WordPress pages they replaced (2026-12-03). */

export const RTO_AGREEMENT = { heading: 'Rent-to-Own Agreement' } as const

/** WordPress's heading was an h2; it is the page's h1 here. */
export const RTO_ACCEPT = {
  heading: 'Thank You for signing the Rent to Own Agreement Form!',
  body: 'We have received your request. On-Site and the MCR support team will contact you to complete the application process and provide you the available delivery dates. If you have any questions or need further assistance, please contact our support team at ',
  email: 'info@onsitestorage.com',
  closing: 'Thank you for choosing On-Site Storage. We value your business and appreciate your cooperation.',
} as const
