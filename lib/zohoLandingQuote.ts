import { ROUTES } from '@/config/routes'
import { QUOTE_REQUEST_FIELDS } from '@/lib/zohoQuoteRequest'
import { emptyZohoValues, pickZohoValues, validateZohoValues, type ZohoField } from '@/lib/zohoWebFields'

/**
 * The paid-ad landing page's quote form (GBP "Landing" preset, e.g. /get):
 * the Zoho CRM web-to-contact form "Get the Best Pricing Now"
 * (4105011000318634014), made for it on 2026-12-07
 * (docs/reference/get-os-new-template.md, A4; embed code in
 * docs/reference/get-os-new-template-form.md). No Zoho captcha: our server
 * checks an invisible reCAPTCHA v3 before it sends anything.
 *
 * Not content: the hidden values identify the form to Zoho and are public (a
 * Zoho embed puts them in the page's HTML). Shared by the browser form
 * (validation, options) and the server route (the post body).
 */
export const ZOHO_LANDING_QUOTE = {
  action: 'https://crm.zoho.com/crm/WebToContactForm',
  hidden: {
    xnQsjsdp: 'ff54faed412510362f8d952bcdcee898e8a751b7bbda80480ed184cb61b9ad1c',
    xmIwtLD: 'ab48128b0af80d9cbbc0865b8762f2a753836d3a234ca351dd26abc38f96d9e4761d6bb9dfa998286533a6292629b0cc',
    actionType: 'Q29udGFjdHM=',
    // Sent from the server, so Zoho answers with its own page (postZohoWebForm);
    // the visitor is sent on to `thankYouPath` after.
    returnURL: 'null',
  },
  thankYouPath: ROUTES.THANK_YOU,
  /** The reCAPTCHA v3 action the browser asks for and the server expects. */
  recaptchaAction: 'landing_quote',
} as const

/** The "I want to" choices: what the visitor sees, and Zoho's value for it. */
export const LANDING_INTENTS = [
  { label: 'Buy', value: 'Buy' },
  { label: 'Rent', value: 'Rent' },
  { label: 'Rent-to-Own', value: 'Rent To Own' },
] as const

/**
 * The fields, by our key. `name` is the full name, split into Zoho's First and
 * Last Name on the way out (`splitFullName`). The notes go to `CONTACTCF30`,
 * the Contacts module's comments field (labelled "Other" on this form,
 * "Comments" on the rent-to-own agreement's): one line of 255 characters.
 */
export const LANDING_QUOTE_FIELDS = {
  intent: { name: 'CONTACTCF46', label: 'I want to', required: true, kind: 'select', options: LANDING_INTENTS.map((i) => i.value) },
  name: { name: 'Full Name', label: 'Full Name', required: true, maxLength: 120, autoComplete: 'name' },
  phone: { name: 'Phone', label: 'Phone', required: true, maxLength: 50, kind: 'tel', autoComplete: 'tel' },
  email: { name: 'Email', label: 'Email', required: true, maxLength: 100, kind: 'email', autoComplete: 'email' },
  zip: { name: 'CONTACTCF7', label: 'Delivery ZIP', required: true, maxLength: 10, autoComplete: 'postal-code' },
  // Optional in Zoho; required here, as the client's form has it.
  size: { name: 'CONTACTCF23', label: 'Container Size', required: true, kind: 'select', options: QUOTE_REQUEST_FIELDS.size.options },
  notes: { name: 'CONTACTCF30', label: 'Notes', required: false, maxLength: 255, kind: 'textarea' },
} as const satisfies Record<string, ZohoField>

export type LandingQuoteField = keyof typeof LANDING_QUOTE_FIELDS
export type LandingQuoteValues = Record<LandingQuoteField, string>
export type LandingQuoteErrors = Partial<Record<LandingQuoteField, string>>

export const EMPTY_LANDING_QUOTE: LandingQuoteValues = { ...emptyZohoValues(LANDING_QUOTE_FIELDS), intent: 'Buy' }

/** Only our fields, only strings: anything else in a request body is dropped. */
export function pickLandingQuote(input: unknown): LandingQuoteValues {
  return pickZohoValues(LANDING_QUOTE_FIELDS, input)
}

/**
 * Zoho's First and Last Name from one "Full Name": the last word is the last
 * name, the rest the first ("Mary Ann Smith" → "Mary Ann" / "Smith"). Null
 * for a single word: Zoho needs both, so the form asks for both.
 */
export function splitFullName(fullName: string): { first: string; last: string } | null {
  const words = fullName.trim().split(/\s+/).filter(Boolean)
  if (words.length < 2) return null
  return { first: words.slice(0, -1).join(' '), last: words[words.length - 1] }
}

/** Every problem, by field, as a sentence for the visitor. Run in the browser and again on the server. */
export function validateLandingQuote(values: LandingQuoteValues): LandingQuoteErrors {
  const errors: LandingQuoteErrors = validateZohoValues(LANDING_QUOTE_FIELDS, values)
  if (errors.intent) errors.intent = 'Choose Buy, Rent or Rent-to-Own.'
  if (!errors.name && !splitFullName(values.name)) errors.name = 'Enter your first and last name.'
  return errors
}

/** A Google Ads click id from the landing URL (`?gclid=`), or '' when there is none or it looks wrong. */
export function cleanGclid(value: unknown): string {
  return typeof value === 'string' && /^[\w-]{10,200}$/.test(value) ? value : ''
}

/** The body Zoho's form posts: the hidden values, the click id, and each field under Zoho's name, cut to Zoho's length. */
export function zohoLandingQuoteBody(values: LandingQuoteValues, gclid = ''): URLSearchParams {
  const name = splitFullName(values.name) ?? { first: '', last: values.name.trim() }
  const body = new URLSearchParams({ ...ZOHO_LANDING_QUOTE.hidden, zc_gad: cleanGclid(gclid) })
  body.set(LANDING_QUOTE_FIELDS.intent.name, values.intent.trim())
  body.set('First Name', name.first.slice(0, 40))
  body.set('Last Name', name.last.slice(0, 80))
  body.set('Phone', values.phone.trim().slice(0, 50))
  body.set('Email', values.email.trim().slice(0, 100))
  body.set(LANDING_QUOTE_FIELDS.zip.name, values.zip.trim().slice(0, 255))
  body.set(LANDING_QUOTE_FIELDS.size.name, values.size.trim())
  body.set(LANDING_QUOTE_FIELDS.notes.name, values.notes.trim().replace(/\s+/g, ' ').slice(0, 255))
  return body
}
