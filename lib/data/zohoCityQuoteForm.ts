/**
 * "City Page - Get Free Quote": the Zoho CRM web-to-contact form
 * (4105011000318148013) behind the /all-city/ hero's card. The hidden values
 * identify the form to Zoho and are public (they are in the page's HTML).
 *
 * As supplied (2026-12-03), the phone or email goes in Zoho's Last Name, and
 * there is no field for buy, rent or rent-to-own.
 */
export const ZOHO_CITY_QUOTE_FORM = {
  action: 'https://crm.zoho.com/crm/WebToContactForm',
  hidden: {
    xnQsjsdp: 'e71e70c9b0e02010db722139488bdbc545f9f80f5318c5f652f262e352013d0d',
    zc_gad: '',
    xmIwtLD: 'cbc47703843c030ae27c1c476d39fd0696798c433045870c1fa27406ca5b6c55844db49e286de1b91ec325577c2f3e7e',
    actionType: 'Q29udGFjdHM=',
    /** Where Zoho sends the visitor: this site's thank-you page. */
    returnURL: 'https://onsitestorage.com/thank-you/',
    /** Honeypot: must stay empty. */
    aG9uZXlwb3Q: '',
  },
  zip: { name: 'CONTACTCF4', maxLength: 10 },
  size: {
    name: 'CONTACTCF23',
    /** What Zoho's form sends when nothing is chosen. */
    none: '-None-',
    options: [
      '20ft Container',
      '40ft Container',
      '40ft High Cube Container',
      '45ft Container',
      '20ft Refrigerated Container',
      '40ft Refrigerated Container',
      'Other Size or Type',
    ],
  },
  contact: {
    name: 'Last Name',
    maxLength: 80,
    /** An email address, or a phone number. Escaped for the `v` flag browsers compile `pattern` with. */
    pattern: String.raw`\s*(?:[^\s@]+@[^\s@]+\.[^\s@]{2,}|[\d\s\(\)+.\-]{7,})\s*`,
  },
  /** Zoho's image captcha, loaded straight from Zoho: the answer is checked against the image it served. */
  captcha: {
    imageUrl:
      'https://crm.zoho.com/crm/CaptchaServlet?formId=cbc47703843c030ae27c1c476d39fd0696798c433045870c1fa27406ca5b6c55844db49e286de1b91ec325577c2f3e7e&grpid=e71e70c9b0e02010db722139488bdbc545f9f80f5318c5f652f262e352013d0d',
    field: 'enterdigest',
    maxLength: 10,
  },
} as const
