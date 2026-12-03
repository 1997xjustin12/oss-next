/**
 * Copy for /rent-to-own-application, from the supplied design (2026-12-03).
 * The choices are placeholders until the Zoho form is ready; `selected` is what
 * the design shows picked.
 */
export const RTO_APPLICATION = {
  heading: 'Rent-to-Own Application',
  /** The breadcrumb to the rent-to-own page (the design said "Rental"). */
  crumb: 'Rent-To-Own',
  panel: {
    heading: 'Own your container over time.',
    body: 'Pick your container size, condition and payment term, and tell us where it’s going. We reply the same day with an accurate, no-obligation price and delivery timeline from the nearest depot.',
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

type Field = {
  name: string
  label: string
  /** Takes the whole row; the rest share one from `sm` up. */
  wide?: boolean
  type?: 'text' | 'email' | 'tel'
  placeholder?: string
  autoComplete?: string
  options?: readonly string[]
  selected?: string
}

export const RTO_APPLICATION_FIELDS: readonly Field[] = [
  { name: 'firstName', label: 'First Name', placeholder: 'John', autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last Name', placeholder: 'Smith', autoComplete: 'family-name' },
  { name: 'email', label: 'Email Address', wide: true, type: 'email', placeholder: 'you@company.com', autoComplete: 'email' },
  { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '(888) 000-0000', autoComplete: 'tel' },
  { name: 'zip', label: 'Delivery ZIP Code', placeholder: '90210', autoComplete: 'postal-code' },
  { name: 'size', label: 'Container Size', options: ['20ft Standard', '40ft Standard', '40ft High Cube'], selected: '20ft Standard' },
  { name: 'condition', label: 'Condition', options: ['New', 'Used'], selected: 'Used' },
  { name: 'grade', label: 'Grade', options: ['IICL', 'Cargo Worthy', 'Wind and Watertight', 'As Is'], selected: 'Cargo Worthy' },
  { name: 'term', label: 'Payment Term', options: ['12 months', '24 months', '36 months', '48 months'], selected: '48 months' },
  {
    name: 'quantity',
    label: 'Quantity',
    options: ['1 container', '2 containers', '3 containers', '4 containers', '5+ containers'],
    selected: '1 container',
  },
  { name: 'notes', label: 'Delivery Notes', placeholder: 'Optional', autoComplete: 'off' },
]
