// The paid-ad landing quote form, the rent-to-own application and the
// /all-city/ hero card: their checks, the body Zoho gets, and what each route
// does with each Zoho answer (app/api/zoho-landing-quote,
// app/api/zoho-rto-application, app/api/zoho-city-quote). Zoho and reCAPTCHA
// are stubbed: nothing here reaches either.
import { beforeEach, describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

let outcome: 'accepted' | 'refused' | 'unavailable' = 'accepted'
let posted: URLSearchParams | null = null
let captchaPasses = true
let captchaAction = ''

mock.module('@/lib/agentApi', { namedExports: { checkRateLimit: async () => ({ allowed: true }) } })
mock.module('@/lib/clientIp', { namedExports: { clientIp: async () => '203.0.113.9' } })
mock.module('@/lib/recaptcha', {
  namedExports: {
    isRecaptchaConfigured: () => true,
    verifyRecaptcha: async (_token: string, action: string) => {
      captchaAction = action
      return captchaPasses
    },
  },
})
mock.module('@/services/zohoWebForm.service', {
  namedExports: {
    postZohoWebForm: async ({ body }: { body: URLSearchParams }) => {
      posted = body
      return { outcome, status: 200, location: '', excerpt: '' }
    },
  },
})

const landing = await import('@/lib/zohoLandingQuote')
const rto = await import('@/lib/zohoRtoApplication')
const landingRoute = await import('@/app/api/zoho-landing-quote/route')
const rtoRoute = await import('@/app/api/zoho-rto-application/route')
const city = await import('@/lib/zohoCityQuote')
const cityRoute = await import('@/app/api/zoho-city-quote/route')

async function post(route: { POST: (r: Request) => Promise<Response> }, body: Record<string, unknown>) {
  const res = await route.POST(new Request('https://site.test/api/x', { method: 'POST', body: JSON.stringify(body) }))
  return { status: res.status, body: (await res.json()) as { ok: boolean; errors?: Record<string, string> } }
}

beforeEach(() => {
  outcome = 'accepted'
  posted = null
  captchaPasses = true
  captchaAction = ''
})

const validLanding = {
  ...landing.EMPTY_LANDING_QUOTE,
  intent: 'Rent To Own',
  name: '  Mary  Ann Smith ',
  phone: '(555) 010-0100',
  email: 'mary@example.com',
  zip: '77002',
  size: '40ft High Cube Container',
  notes: 'Gate code 1234,\nnarrow driveway',
  captchaToken: 'token',
}

describe('the landing quote form', () => {
  it('splits a full name on its last word, and wants two words', () => {
    assert.deepEqual(landing.splitFullName(' Mary  Ann Smith '), { first: 'Mary Ann', last: 'Smith' })
    assert.equal(landing.splitFullName('Cher'), null)
    assert.equal(landing.validateLandingQuote({ ...validLanding, name: 'Cher' }).name, 'Enter your first and last name.')
  })

  it('requires everything but the notes, and Zoho’s own choices', () => {
    assert.deepEqual(landing.validateLandingQuote(validLanding), {})
    const empty = { ...landing.EMPTY_LANDING_QUOTE, intent: '' }
    assert.deepEqual(Object.keys(landing.validateLandingQuote(empty)).sort(), ['email', 'intent', 'name', 'phone', 'size', 'zip'])
    assert.deepEqual(Object.keys(landing.validateLandingQuote({ ...validLanding, intent: 'Rent-to-Own', size: 'Huge' })).sort(), ['intent', 'size'])
  })

  it('posts every field under Zoho’s name, with this form’s key and the click id', async () => {
    assert.deepEqual(await post(landingRoute, { ...validLanding, gclid: 'Cj0KCQiA_test-123', extra: 'no' }), { status: 200, body: { ok: true } })
    assert.equal(captchaAction, 'landing_quote')
    assert.equal(posted?.get('xmIwtLD'), landing.ZOHO_LANDING_QUOTE.hidden.xmIwtLD)
    assert.equal(posted?.get('CONTACTCF46'), 'Rent To Own')
    assert.equal(posted?.get('First Name'), 'Mary Ann')
    assert.equal(posted?.get('Last Name'), 'Smith')
    assert.equal(posted?.get('Phone'), '(555) 010-0100')
    assert.equal(posted?.get('Email'), 'mary@example.com')
    assert.equal(posted?.get('CONTACTCF7'), '77002')
    assert.equal(posted?.get('CONTACTCF23'), '40ft High Cube Container')
    assert.equal(posted?.get('CONTACTCF30'), 'Gate code 1234, narrow driveway')
    assert.equal(posted?.get('zc_gad'), 'Cj0KCQiA_test-123')
    assert.equal(posted?.get('returnURL'), 'null')
    assert.equal(posted?.has('extra'), false)
    assert.equal(posted?.has('Full Name'), false)
  })

  it('cuts the notes to Zoho’s 255 and drops a bad click id', async () => {
    await post(landingRoute, { ...validLanding, notes: 'x'.repeat(400), gclid: '<script>' })
    assert.equal(posted?.get('CONTACTCF30')?.length, 255)
    assert.equal(posted?.get('zc_gad'), '')
  })

  it('sends nothing for an invalid form, a bot or a failed captcha', async () => {
    assert.equal((await post(landingRoute, { ...validLanding, email: 'nope' })).status, 400)
    assert.equal((await post(landingRoute, { ...validLanding, website: 'spam' })).body.ok, true)
    captchaPasses = false
    assert.deepEqual(await post(landingRoute, validLanding).then((r) => [r.status, r.body.ok]), [400, false])
    assert.equal(posted, null)
  })

  it('never says it was sent unless Zoho took it', async () => {
    for (const zoho of ['refused', 'unavailable'] as const) {
      outcome = zoho
      const res = await post(landingRoute, validLanding)
      assert.deepEqual([res.status, res.body.ok], [200, false])
    }
  })
})

const validRto = {
  ...rto.DEFAULT_RTO_APPLICATION,
  firstName: 'Ann',
  lastName: 'Lee',
  email: 'ann@example.com',
  phone: '555 0100',
  zip: '30303',
  condition: 'New one-trip',
  grade: 'Wind & Water Tight',
  term: '24 Months',
  quantity: '3 or more',
  notes: 'Leave by the barn',
  captchaToken: 'token',
}

describe('the rent-to-own application', () => {
  it('starts on the design’s choices, which are all Zoho’s', () => {
    assert.deepEqual(Object.keys(rto.validateRtoApplication(rto.DEFAULT_RTO_APPLICATION)).sort(), ['email', 'firstName', 'lastName', 'phone', 'zip'])
  })

  it('refuses a choice Zoho does not have', () => {
    assert.deepEqual(Object.keys(rto.validateRtoApplication({ ...validRto, quantity: '5', grade: 'As Is', term: '48 months' })).sort(), ['grade', 'quantity', 'term'])
  })

  it('posts every field under Zoho’s name, and only fields Zoho’s form has', async () => {
    assert.deepEqual(await post(rtoRoute, { ...validRto, extra: 'no' }), { status: 200, body: { ok: true } })
    assert.equal(captchaAction, 'rto_application')
    assert.equal(posted?.get('xmIwtLD'), rto.ZOHO_RTO_APPLICATION.hidden.xmIwtLD)
    assert.equal(posted?.get('First Name'), 'Ann')
    assert.equal(posted?.get('Last Name'), 'Lee')
    assert.equal(posted?.get('Email'), 'ann@example.com')
    assert.equal(posted?.get('Phone'), '555 0100')
    assert.equal(posted?.get('CONTACTCF7'), '30303')
    assert.equal(posted?.get('CONTACTCF22'), 'New one-trip')
    assert.equal(posted?.get('CONTACTCF44'), 'Wind & Water Tight')
    assert.equal(posted?.get('CONTACTCF43'), '24 Months')
    assert.equal(posted?.get('CONTACTCF45'), '3 or more')
    assert.equal(posted?.get('CONTACTCF30'), 'Leave by the barn')
    assert.equal(posted?.has('extra'), false)
    assert.equal(posted?.has('CONTACTCF23'), false)
  })

  it('cuts the notes to Zoho’s 255', async () => {
    await post(rtoRoute, { ...validRto, notes: 'x'.repeat(400) })
    assert.equal(posted?.get('CONTACTCF30')?.length, 255)
  })

  it('sends nothing for an invalid form, a bot or a failed captcha', async () => {
    assert.equal((await post(rtoRoute, { ...validRto, zip: ' ' })).status, 400)
    assert.equal((await post(rtoRoute, { ...validRto, website: 'spam' })).body.ok, true)
    captchaPasses = false
    assert.equal((await post(rtoRoute, validRto)).status, 400)
    assert.equal(posted, null)
  })

  it('never says it was sent unless Zoho took it', async () => {
    for (const zoho of ['refused', 'unavailable'] as const) {
      outcome = zoho
      const res = await post(rtoRoute, validRto)
      assert.deepEqual([res.status, res.body.ok], [200, false])
    }
  })
})

const validCity = { ...city.EMPTY_CITY_QUOTE, intent: 'Rent', zip: '77002', size: '20ft Container', contact: '(888) 555-0100', captchaToken: 'token' }

describe('the /all-city/ hero card', () => {
  it('takes a phone or an email, a ZIP and one of Zoho’s choices', () => {
    assert.deepEqual(city.validateCityQuote(validCity), {})
    assert.deepEqual(city.validateCityQuote({ ...validCity, contact: 'a@b.com', size: '' }), {})
    assert.deepEqual(Object.keys(city.validateCityQuote({ ...city.EMPTY_CITY_QUOTE, intent: '' })).sort(), ['contact', 'intent', 'zip'])
    assert.deepEqual(Object.keys(city.validateCityQuote({ ...validCity, contact: 'hello', size: 'Huge', intent: 'Rent-to-own' })).sort(), ['contact', 'intent', 'size'])
  })

  it('posts every field under Zoho’s name, the ZIP in both of the form’s ZIP fields', async () => {
    assert.deepEqual(await post(cityRoute, { ...validCity, intent: 'Rent To Own', extra: 'no' }), { status: 200, body: { ok: true } })
    assert.equal(captchaAction, 'city_quote')
    assert.equal(posted?.get('xmIwtLD'), city.ZOHO_CITY_QUOTE.hidden.xmIwtLD)
    assert.equal(posted?.get('CONTACTCF46'), 'Rent To Own')
    assert.equal(posted?.get('CONTACTCF7'), '77002')
    assert.equal(posted?.get('CONTACTCF4'), '77002')
    assert.equal(posted?.get('CONTACTCF23'), '20ft Container')
    assert.equal(posted?.get('Last Name'), '(888) 555-0100')
    assert.equal(posted?.has('extra'), false)
  })

  it('sends Zoho’s “-None-” when no size is chosen', async () => {
    await post(cityRoute, { ...validCity, size: '' })
    assert.equal(posted?.get('CONTACTCF23'), '-None-')
  })

  it('sends nothing for an invalid form, a bot or a failed captcha', async () => {
    assert.equal((await post(cityRoute, { ...validCity, zip: '' })).status, 400)
    assert.equal((await post(cityRoute, { ...validCity, website: 'spam' })).body.ok, true)
    captchaPasses = false
    assert.equal((await post(cityRoute, validCity)).status, 400)
    assert.equal(posted, null)
  })

  it('never says it was sent unless Zoho took it', async () => {
    for (const zoho of ['refused', 'unavailable'] as const) {
      outcome = zoho
      const res = await post(cityRoute, validCity)
      assert.deepEqual([res.status, res.body.ok], [200, false])
    }
  })
})
