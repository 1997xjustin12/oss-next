import { ROUTES } from '@/config/routes'
import { QUOTE_REQUEST_FIELDS } from '@/lib/zohoQuoteRequest'
import { emptyZohoValues, pickZohoValues, validateZohoValues, type ZohoField } from '@/lib/zohoWebFields'

/**
 * "City Page - Get Free Quote": the Zoho CRM web-to-contact form
 * (4105011000318148013) behind the /all-city/ hero's card (embed code in
 * docs/reference/all-city-quote-form.md, updated 2026-12-07: captcha and
 * privacy box gone, "I want to" and a required Shipping Zip added). Sent
 * server to server; our server checks an invisible reCAPTCHA v3 first.
 *
 * Not content: the hidden values identify the form to Zoho and are public (a
 * Zoho embed puts them in the page's HTML). Shared by the browser form
 * (validation, options) and the server route (the post body).
 */
export const ZOHO_CITY_QUOTE = {
  action: 'https://crm.zoho.com/crm/WebToContactForm',
  hidden: {
    xnQsjsdp: 'f39efb6a90826b9c7729fe1e0ccff463d956ea65aa1b04f218c37d3a0147f8d4',
    xmIwtLD: 'cea71bf465862b9fa8d404b164d94a8c45d782557018296f80115cc22d4924850d042a91e80f390226c28ee278af2bf9',
    actionType: 'Q29udGFjdHM=',
    // Sent from the server, so Zoho answers with its own page (postZohoWebForm);
    // the visitor is sent on to `thankYouPath` after, as the embed's returnURL did.
    returnURL: 'null',
  },
  thankYouPath: ROUTES.THANK_YOU,
  /** The reCAPTCHA v3 action the browser asks for and the server expects. */
  recaptchaAction: 'city_quote',
} as const

/** The card's tabs, in order: the template's label for each, and Zoho's value. */
export const CITY_QUOTE_INTENTS = [
  { labelKey: 'buyLabel', value: 'Buy' },
  { labelKey: 'rentLabel', value: 'Rent' },
  { labelKey: 'rtoLabel', value: 'Rent To Own' },
] as const

/** A phone number or an email address. Escaped for the `v` flag browsers compile `pattern` with. */
export const CITY_QUOTE_CONTACT_PATTERN = String.raw`\s*(?:[^\s@]+@[^\s@]+\.[^\s@]{2,}|[\d\s\(\)+.\-]{7,})\s*`

/**
 * The fields, by our key, with Zoho's names. Zoho's form puts the visitor's
 * phone or email in Last Name. The ZIP is the required Shipping Zip
 * (`CONTACTCF7`); it is also sent as the form's older, optional Delivery Zip
 * Code (`CONTACTCF4`), so reports built on either field see it.
 */
export const CITY_QUOTE_FIELDS = {
  intent: { name: 'CONTACTCF46', label: 'I want to', required: true, kind: 'select', options: CITY_QUOTE_INTENTS.map((i) => i.value) },
  zip: { name: 'CONTACTCF7', label: 'Delivery Zip', required: true, maxLength: 10, autoComplete: 'postal-code' },
  size: { name: 'CONTACTCF23', label: 'Size', required: false, kind: 'select', options: QUOTE_REQUEST_FIELDS.size.options },
  contact: { name: 'Last Name', label: 'Phone or email', required: true, maxLength: 80, autoComplete: 'email' },
} as const satisfies Record<string, ZohoField>

/** Zoho's older ZIP field on this form, sent the same value. */
const LEGACY_ZIP_FIELD = 'CONTACTCF4'

export type CityQuoteField = keyof typeof CITY_QUOTE_FIELDS
export type CityQuoteValues = Record<CityQuoteField, string>
export type CityQuoteErrors = Partial<Record<CityQuoteField, string>>

export const EMPTY_CITY_QUOTE: CityQuoteValues = { ...emptyZohoValues(CITY_QUOTE_FIELDS), intent: 'Buy' }

/** Only our fields, only strings: anything else in a request body is dropped. */
export function pickCityQuote(input: unknown): CityQuoteValues {
  return pickZohoValues(CITY_QUOTE_FIELDS, input)
}

const CONTACT = new RegExp(`^(?:${CITY_QUOTE_CONTACT_PATTERN})$`, 'v')

/** Every problem, by field, as a sentence for the visitor. Run in the browser and again on the server. */
export function validateCityQuote(values: CityQuoteValues): CityQuoteErrors {
  const errors: CityQuoteErrors = validateZohoValues(CITY_QUOTE_FIELDS, values)
  if (errors.intent) errors.intent = 'Choose Buy, Rent or Rent-to-own.'
  if (!errors.contact && !CONTACT.test(values.contact)) errors.contact = 'Enter a phone number or an email address.'
  return errors
}

/** The body Zoho's form posts: the hidden values, then each field under Zoho's name, cut to Zoho's length. */
export function zohoCityQuoteBody(values: CityQuoteValues): URLSearchParams {
  const zip = values.zip.trim().slice(0, 255)
  const body = new URLSearchParams({ ...ZOHO_CITY_QUOTE.hidden, zc_gad: '' })
  body.set(CITY_QUOTE_FIELDS.intent.name, values.intent.trim())
  body.set(CITY_QUOTE_FIELDS.zip.name, zip)
  body.set(LEGACY_ZIP_FIELD, zip)
  // Zoho's own "nothing chosen".
  body.set(CITY_QUOTE_FIELDS.size.name, values.size.trim() || '-None-')
  body.set(CITY_QUOTE_FIELDS.contact.name, values.contact.trim().slice(0, CITY_QUOTE_FIELDS.contact.maxLength))
  return body
}
