/**
 * The two Zoho CRM web-to-contact forms the GBP pages carried over from
 * WordPress, now shared: the pricing form ("Get the Best Pricing Now!") is also
 * the homepage's quote form (components/shared/ZohoPricingForm.tsx), and the
 * newsletter form stays on the GBP pages.
 *
 * Not content: the hidden values identify each form to Zoho and the field names
 * are Zoho's API names, so a submission lands in the same CRM fields wherever
 * it is sent from. They are public (in every page's HTML). The GBP pages'
 * visible copy for these forms is in GBP_SHARED_DEFAULTS (lib/data/gbpShared.ts).
 *
 * Its own module so the homepage can import the form without the GBP pages'
 * data along with it.
 */
export const ZOHO_FORMS = {
  quote: {
    anchor: 'request_quote',
    action: 'https://crm.zoho.com/crm/WebToContactForm',
    hidden: {
      xnQsjsdp: 'ba855d1d474179ecfe2c84a0deca923fe375978a51af4252d4276a7ceab13b7a',
      xmIwtLD: '9805cfa7fb65bef5be2e5079ef5722d2473f265ad63883da9080fdea3023c9a18251f415be3b42febd6b648cdc6e86d4',
      actionType: 'Q29udGFjdHM=',
      returnURL: 'null',
      zc_gad: '',
      /** Honeypot: must stay empty. */
      aG9uZXlwb3Q: '',
    },
    fields: [
      { name: 'First Name', label: 'First Name', required: true, maxLength: 40 },
      { name: 'Last Name', label: 'Last Name', required: true, maxLength: 80 },
      { name: 'Phone', label: 'Phone', required: true, maxLength: 50 },
      { name: 'Email', label: 'Email', required: true, maxLength: 100, type: 'email' },
      { name: 'CONTACTCF7', label: 'Shipping Zip', required: true, maxLength: 255 },
      {
        name: 'CONTACTCF23',
        label: 'Container Size',
        required: true,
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
      { name: 'CONTACTCF30', label: 'Comments', required: false, maxLength: 255 },
    ],
    /**
     * Zoho's image captcha: the image comes from here, the answer goes in
     * `enterdigest`. Reload appends `&d<timestamp>`, as Zoho's own script does.
     * Loaded straight from Zoho (never through an image proxy): the answer is
     * checked against the image the visitor's browser was served.
     */
    captcha: {
      imageUrl:
        'https://crm.zoho.com/crm/CaptchaServlet?formId=9805cfa7fb65bef5be2e5079ef5722d2473f265ad63883da9080fdea3023c9a18251f415be3b42febd6b648cdc6e86d4&grpid=ba855d1d474179ecfe2c84a0deca923fe375978a51af4252d4276a7ceab13b7a',
      field: 'enterdigest',
    },
  },
  newsletter: {
    action: 'https://crm.zoho.com/crm/WebToContactForm',
    hidden: {
      xnQsjsdp: '85905851531a3da2ed4dc5227fc2ef5a9dfd7c9c3bac16738c267e18094e46d2',
      xmIwtLD: 'f5391198eccf7e3cb0651c1aec64fdb099998dec93534d6ea887853ceb392978b24da7b9583368657f02a1554a3699ce',
      actionType: 'Q29udGFjdHM=',
      returnURL: 'https://onsitestorage.com/thank-you-newsletter',
      zc_gad: '',
    },
    /** "Full Name" is sent as Zoho's Last Name. */
    fields: [
      { name: 'Last Name', label: 'Full Name', required: true, maxLength: 80 },
      { name: 'Email', label: 'Email', required: true, maxLength: 100, type: 'email' },
    ],
    /** Google reCAPTCHA v2 (not Zoho's image captcha). */
    recaptchaSiteKey: '6Lda2_chAAAAAHcDQfLME3EAFPRxWLvaWFl62TaG',
  },
} as const

/** The pricing form, wherever it is shown. */
export const ZOHO_PRICING_FORM = ZOHO_FORMS.quote

/** One field of a Zoho web form, as components/shared/ZohoPricingForm.tsx draws it. */
export type ZohoWebFormField = {
  /** Zoho's API name: what the form posts. */
  readonly name: string
  readonly label: string
  readonly required: boolean
  readonly maxLength?: number
  readonly type?: 'email'
  /** A pick list: Zoho's values exactly, so a choice lands in it. */
  readonly options?: readonly string[]
  /** The choice the form starts on (default none). */
  readonly defaultValue?: string
}

/** A Zoho web-to-contact form with Zoho's image captcha, posted by the visitor's browser. */
export type ZohoWebForm = {
  readonly action: string
  readonly hidden: Readonly<Record<string, string>>
  readonly fields: readonly ZohoWebFormField[]
  readonly captcha: { readonly imageUrl: string; readonly field: string }
}

/**
 * "New RTO Form": the rent-to-own page's application form (only that page;
 * /rent-to-own-application has its own, lib/zohoRtoApplication.ts), from Zoho's embed in
 * docs/reference/rent-to-own-financing-page-form.md (2026-12-10): Full Name
 * (sent as Zoho's Last Name), container size, payment term and Zoho's image captcha.
 */
export const ZOHO_RTO_FORM = {
  action: 'https://crm.zoho.com/crm/WebToContactForm',
  hidden: {
    xnQsjsdp: 'a81e9c8aaf9390958c389db8380f523c82c875d01f5b8c45e8b35fdbd14103b5',
    zc_gad: '',
    xmIwtLD: 'da3480f9efbff881107c4b16ae69847feb7cea4daf7d0e9c7355f2d976da77e2b49028adaa171d25aa66fca564cc57b4',
    actionType: 'Q29udGFjdHM=',
    returnURL: 'null',
    /** Honeypot: must stay empty. */
    aG9uZXlwb3Q: '',
  },
  fields: [
    { name: 'Last Name', label: 'Full Name', required: true, maxLength: 80 },
    { name: 'Email', label: 'Email', required: true, maxLength: 100, type: 'email' },
    { name: 'Phone', label: 'Phone Number', required: true, maxLength: 50 },
    { name: 'CONTACTCF7', label: 'Delivery Zip Code', required: true, maxLength: 255 },
    {
      name: 'CONTACTCF23',
      label: 'Container Size',
      required: false,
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
    {
      name: 'CONTACTCF43',
      label: 'Payment Term',
      required: false,
      options: ['48 Months', '36 Months', '24 Months', '12 Months'],
      // The term the page leads with.
      defaultValue: '48 Months',
    },
  ],
  captcha: {
    imageUrl:
      'https://crm.zoho.com/crm/CaptchaServlet?formId=da3480f9efbff881107c4b16ae69847feb7cea4daf7d0e9c7355f2d976da77e2b49028adaa171d25aa66fca564cc57b4&grpid=a81e9c8aaf9390958c389db8380f523c82c875d01f5b8c45e8b35fdbd14103b5',
    field: 'enterdigest',
  },
} as const satisfies ZohoWebForm

/**
 * The rental page's quote form, from Zoho's embed in
 * docs/reference/shipping-container-rental-page-form.md (2026-12-15): Full Name
 * (sent as Zoho's Last Name), container size, rental term and Zoho's image
 * captcha, every field required. Zoho sends the visitor on to its returnURL.
 */
export const ZOHO_RENTAL_FORM = {
  action: 'https://crm.zoho.com/crm/WebToContactForm',
  hidden: {
    xnQsjsdp: '889b787bfad69a2e8d651b45a1b134791e9cc8994e669501904dec48f7517101',
    zc_gad: '',
    xmIwtLD: '165838b047f4c6d6e6e28f5a1517fb79132e3c84c9b7eea9c9636107a07595068d405cecd2cc22abe29796ffa106b8c5',
    actionType: 'Q29udGFjdHM=',
    returnURL: 'https://onsitestorage.com/thank-you',
    /** Honeypot: must stay empty. */
    aG9uZXlwb3Q: '',
  },
  fields: [
    { name: 'Last Name', label: 'Full Name', required: true, maxLength: 80 },
    { name: 'Email', label: 'Email', required: true, maxLength: 100, type: 'email' },
    { name: 'Phone', label: 'Phone Number', required: true, maxLength: 50 },
    { name: 'CONTACTCF7', label: 'Shipping Zip Code', required: true, maxLength: 255 },
    {
      name: 'CONTACTCF23',
      label: 'Container Size',
      required: true,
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
    {
      name: 'CONTACTCF47',
      label: 'Rental Term',
      required: true,
      options: ['3 Months +', '6 Months +', '12 Months +'],
      // The design's choice.
      defaultValue: '12 Months +',
    },
  ],
  captcha: {
    imageUrl:
      'https://crm.zoho.com/crm/CaptchaServlet?formId=165838b047f4c6d6e6e28f5a1517fb79132e3c84c9b7eea9c9636107a07595068d405cecd2cc22abe29796ffa106b8c5&grpid=889b787bfad69a2e8d651b45a1b134791e9cc8994e669501904dec48f7517101',
    field: 'enterdigest',
  },
} as const satisfies ZohoWebForm

/**
 * The for-sale page's quote form ("New Buy Page"), from Zoho's embed in
 * docs/reference/shipping-containers-for-sale-page-form.md (form 4105011000319708025,
 * updated 2026-12-17): Full
 * Name (sent as Zoho's Last Name) and Delivery Zip Code required, phone, email
 * and container size optional, and Zoho's image captcha. returnURL is "null"
 * in the embed, as on the rent-to-own form: where Zoho sends the visitor is set in Zoho.
 */
export const ZOHO_BUY_FORM = {
  action: 'https://crm.zoho.com/crm/WebToContactForm',
  hidden: {
    xnQsjsdp: '7b8af483f3faf9bb5fc9256236a2b0b4b3a7cae1545ac59ffd8d3e3163c77acf',
    zc_gad: '',
    xmIwtLD: 'aa7603e7efd536b0a0c29e952eb3700585e273b2fc95d01b33e075441a1fc0b3a5a0f1d484d52413caaa75773f2f2e9c',
    actionType: 'Q29udGFjdHM=',
    returnURL: 'null',
    /** Honeypot: must stay empty. */
    aG9uZXlwb3Q: '',
  },
  fields: [
    { name: 'Last Name', label: 'Full Name', required: true, maxLength: 80 },
    { name: 'Phone', label: 'Phone Number', required: false, maxLength: 50 },
    { name: 'Email', label: 'Email', required: false, maxLength: 100, type: 'email' },
    { name: 'CONTACTCF7', label: 'Delivery Zip Code', required: true, maxLength: 255 },
    {
      name: 'CONTACTCF23',
      label: 'Container Size',
      required: false,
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
  ],
  captcha: {
    imageUrl:
      'https://crm.zoho.com/crm/CaptchaServlet?formId=aa7603e7efd536b0a0c29e952eb3700585e273b2fc95d01b33e075441a1fc0b3a5a0f1d484d52413caaa75773f2f2e9c&grpid=7b8af483f3faf9bb5fc9256236a2b0b4b3a7cae1545ac59ffd8d3e3163c77acf',
    field: 'enterdigest',
  },
} as const satisfies ZohoWebForm
