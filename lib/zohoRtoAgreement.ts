import { ROUTES } from '@/config/routes'
import { emptyZohoValues, zohoFieldsBody, type ZohoField } from '@/lib/zohoWebFields'

/**
 * The "Rent-to-Own Agreement" form from WordPress's /rent-to-own-agreement: a
 * Zoho CRM web-to-contact form (4105011000133052001) with its own form key, so
 * a submission lands in the same CRM form and fields as before. The hidden
 * values are public (in the WordPress page's HTML). It has no captcha.
 */
export const ZOHO_RTO_AGREEMENT = {
  action: 'https://crm.zoho.com/crm/WebToContactForm',
  hidden: {
    xnQsjsdp: 'd3037f4435390bfb35aa1d7f705ca794464ebf79d3b5a6fe8ee0d95eafa1b06c',
    zc_gad: '',
    xmIwtLD: '2aadffe0b3639daae20e5c883d7659c2b0e8a0552989ed54100014a6957e6868',
    actionType: 'Q29udGFjdHM=',
    // Sent from the server, so Zoho answers with its own page (postZohoWebForm);
    // the visitor is sent on to `acceptPath` after.
    returnURL: 'null',
  },
  /** Where WordPress's `returnURL` sent the visitor. */
  acceptPath: ROUTES.RTO_ACCEPT,
  smsConsent:
    'By providing your phone number, you agree to receive order updates and promotional text messages from On-Site Storage Solutions. Message and data rates may apply. Message frequency varies. We will never share, sell, or rent your personal information from third parties. Reply STOP to cancel or HELP for help.',
} as const

/** The fields, in WordPress's order, by our key. All required but the comments, as there. */
export const RTO_AGREEMENT_FIELDS = {
  firstName: { name: 'First Name', label: 'First Name', required: true, maxLength: 40, autoComplete: 'given-name' },
  lastName: { name: 'Last Name', label: 'Last Name', required: true, maxLength: 80, autoComplete: 'family-name' },
  phone: { name: 'Phone', label: 'Phone', required: true, maxLength: 50, kind: 'tel', autoComplete: 'tel' },
  email: { name: 'Email', label: 'Email', required: true, maxLength: 100, kind: 'email', autoComplete: 'email' },
  street: { name: 'CONTACTCF20', label: 'Shipping Street', required: true, maxLength: 255, autoComplete: 'street-address' },
  city: { name: 'CONTACTCF3', label: 'Shipping City', required: true, maxLength: 255, autoComplete: 'address-level2' },
  state: { name: 'CONTACTCF5', label: 'Shipping State', required: true, maxLength: 255, autoComplete: 'address-level1' },
  zip: { name: 'CONTACTCF7', label: 'Shipping Zip', required: true, maxLength: 255, autoComplete: 'postal-code' },
  condition: { name: 'CONTACTCF22', label: 'Container Condition', required: true, kind: 'select', options: ['New one-trip', 'Used', 'As-is'] },
  size: {
    name: 'CONTACTCF23',
    label: 'Container Size',
    required: true,
    kind: 'select',
    options: ['20ft Container', '40ft Container', '40ft High Cube Container', '45ft Container', '20ft Refrigerated Container', '40ft Refrigerated Container', 'Other Size or Type'],
  },
  comments: { name: 'CONTACTCF30', label: 'Comments', required: false, maxLength: 255, kind: 'textarea' },
} as const satisfies Record<string, ZohoField>

export type RtoAgreementField = keyof typeof RTO_AGREEMENT_FIELDS
export type RtoAgreementValues = Record<RtoAgreementField, string>
export type RtoAgreementErrors = Partial<Record<RtoAgreementField, string>>

export const EMPTY_RTO_AGREEMENT: RtoAgreementValues = emptyZohoValues(RTO_AGREEMENT_FIELDS)

export function zohoRtoAgreementBody(values: RtoAgreementValues): URLSearchParams {
  return zohoFieldsBody(ZOHO_RTO_AGREEMENT.hidden, RTO_AGREEMENT_FIELDS, values)
}
