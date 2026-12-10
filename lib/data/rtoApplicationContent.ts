import type { RtoApplicationField } from '@/lib/zohoRtoApplication'

/**
 * Copy for /rent-to-own-application, from the supplied design (2026-12-03).
 * The form sends to Zoho (lib/zohoRtoApplication.ts).
 */
export const RTO_APPLICATION = {
  heading: 'Rent-to-Own Application',
  /** The breadcrumb to the rent-to-own page (the design said "Rental"). */
  crumb: 'Rent-To-Own',
  panel: {
    heading: 'Own your container over time.',
    body: 'Pick your container condition, grade and payment term, and tell us where it’s going. We reply the same day with an accurate, no-obligation price and delivery timeline from the nearest depot.',
    points: [
      'No obligation. Free pricing always.',
      'Same-day response from our team.',
      '12, 24, 36 or 48-month terms.',
      'All container conditions and grades.',
      'Delivery from 50+ locations across the U.S. and Canada.',
    ],
  },
  button: 'Request my quote',
  footnote: 'Quote request only. Terms, approval and pricing are subject to confirmation.',
} as const

/**
 * How the form lays out each field (the fields, their labels and Zoho choices
 * are in lib/zohoRtoApplication.ts). Wide fields take the whole row; the rest
 * share one from `sm` up.
 */
export const RTO_APPLICATION_LAYOUT: Readonly<Record<RtoApplicationField, { wide?: boolean; placeholder?: string }>> = {
  firstName: { placeholder: 'John' },
  lastName: { placeholder: 'Smith' },
  email: { wide: true, placeholder: 'you@company.com' },
  phone: { placeholder: '(888) 000-0000' },
  zip: { placeholder: '90210' },
  condition: {},
  grade: {},
  term: {},
  quantity: {},
  // Alone on its row since the size went (Zoho's form has none).
  notes: { wide: true, placeholder: 'Optional' },
}
