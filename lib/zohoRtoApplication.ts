import { ROUTES } from '@/config/routes'
import { emptyZohoValues, pickZohoValues, validateZohoValues, type ZohoField } from '@/lib/zohoWebFields'

/**
 * The rent-to-own application (/rent-to-own-application): the Zoho CRM
 * web-to-contact form 4105011000318354036, made for it in December 2026
 * (embed code in docs/reference/rto-application-form.md). Zoho has no captcha
 * on it; our server checks an invisible reCAPTCHA v3 before it sends anything.
 *
 * Not content: the hidden values identify the form to Zoho and are public (a
 * Zoho embed puts them in the page's HTML). Shared by the browser form
 * (validation, options) and the server route (the post body).
 */
export const ZOHO_RTO_APPLICATION = {
  action: 'https://crm.zoho.com/crm/WebToContactForm',
  hidden: {
    xnQsjsdp: '07427f9a6492478c2e9f0bd1597102a391201e42ac825c7647437885061068f8',
    zc_gad: '',
    xmIwtLD: '5f1acd0c47bfaaf0bac321638965fea8aa0b126fe7c6f659443c6f950d24845d8e124e4b91d18dd9d095cdcfa286ca4b',
    actionType: 'Q29udGFjdHM=',
    // Sent from the server, so Zoho answers with its own page (postZohoWebForm);
    // the visitor is sent on to `thankYouPath` after.
    returnURL: 'null',
  },
  thankYouPath: ROUTES.THANK_YOU,
  /** The reCAPTCHA v3 action the browser asks for and the server expects. */
  recaptchaAction: 'rto_application',
} as const

/**
 * The fields, by our key, with Zoho's names and values: only what Zoho's form
 * has (it has no container size), and the selects' options exactly Zoho's, so
 * a choice lands in its pick list.
 */
export const RTO_APPLICATION_FIELDS = {
  firstName: { name: 'First Name', label: 'First Name', required: true, maxLength: 40, autoComplete: 'given-name' },
  lastName: { name: 'Last Name', label: 'Last Name', required: true, maxLength: 80, autoComplete: 'family-name' },
  email: { name: 'Email', label: 'Email Address', required: true, maxLength: 100, kind: 'email', autoComplete: 'email' },
  phone: { name: 'Phone', label: 'Phone Number', required: true, maxLength: 50, kind: 'tel', autoComplete: 'tel' },
  zip: { name: 'CONTACTCF7', label: 'Delivery ZIP Code', required: true, maxLength: 10, autoComplete: 'postal-code' },
  condition: { name: 'CONTACTCF22', label: 'Condition', required: true, kind: 'select', options: ['New one-trip', 'Used', 'As-is'] },
  grade: { name: 'CONTACTCF44', label: 'Grade', required: true, kind: 'select', options: ['IICL', 'Cargo Worthy', 'Wind & Water Tight'] },
  term: { name: 'CONTACTCF43', label: 'Payment Term', required: true, kind: 'select', options: ['12 Months', '24 Months', '36 Months', '48 Months'] },
  quantity: { name: 'CONTACTCF45', label: 'Quantity', required: true, kind: 'select', options: ['1', '2', '3 or more'] },
  // Zoho's comments field: one line of 255 characters.
  notes: { name: 'CONTACTCF30', label: 'Delivery Notes', required: false, maxLength: 255 },
} as const satisfies Record<string, ZohoField>

export type RtoApplicationField = keyof typeof RTO_APPLICATION_FIELDS
export type RtoApplicationValues = Record<RtoApplicationField, string>
export type RtoApplicationErrors = Partial<Record<RtoApplicationField, string>>

/** What the form starts with: the choices the design shows picked. */
export const DEFAULT_RTO_APPLICATION: RtoApplicationValues = {
  ...emptyZohoValues(RTO_APPLICATION_FIELDS),
  condition: 'Used',
  grade: 'Cargo Worthy',
  term: '48 Months',
  quantity: '1',
}

/** Only our fields, only strings: anything else in a request body is dropped. */
export function pickRtoApplication(input: unknown): RtoApplicationValues {
  return pickZohoValues(RTO_APPLICATION_FIELDS, input)
}

/** Every problem, by field, as a sentence for the visitor. Run in the browser and again on the server. */
export function validateRtoApplication(values: RtoApplicationValues): RtoApplicationErrors {
  return validateZohoValues(RTO_APPLICATION_FIELDS, values)
}

/** The body Zoho's form posts: the hidden values, then each field under Zoho's name, cut to Zoho's length. */
export function zohoRtoApplicationBody(values: RtoApplicationValues): URLSearchParams {
  const body = new URLSearchParams({ ...ZOHO_RTO_APPLICATION.hidden })
  const f = RTO_APPLICATION_FIELDS
  body.set(f.firstName.name, values.firstName.trim().slice(0, f.firstName.maxLength))
  body.set(f.lastName.name, values.lastName.trim().slice(0, f.lastName.maxLength))
  body.set(f.email.name, values.email.trim().slice(0, f.email.maxLength))
  body.set(f.phone.name, values.phone.trim().slice(0, f.phone.maxLength))
  body.set(f.zip.name, values.zip.trim().slice(0, 255))
  body.set(f.condition.name, values.condition.trim())
  body.set(f.grade.name, values.grade.trim())
  body.set(f.term.name, values.term.trim())
  body.set(f.quantity.name, values.quantity.trim())
  body.set(f.notes.name, values.notes.trim().replace(/\s+/g, ' ').slice(0, f.notes.maxLength))
  return body
}
