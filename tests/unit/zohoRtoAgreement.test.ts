// The rent-to-own agreement: its checks, the body Zoho gets, and what the route
// does with each Zoho answer (app/api/zoho-rto-agreement). Zoho is stubbed.
import { beforeEach, describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'

let outcome: 'accepted' | 'refused' | 'unavailable' = 'accepted'
let posted: URLSearchParams | null = null

mock.module('@/lib/agentApi', { namedExports: { checkRateLimit: async () => ({ allowed: true }) } })
mock.module('@/lib/clientIp', { namedExports: { clientIp: async () => '203.0.113.9' } })
mock.module('@/services/zohoWebForm.service', {
  namedExports: {
    postZohoWebForm: async ({ body }: { body: URLSearchParams }) => {
      posted = body
      return { outcome, status: 200, location: '', excerpt: '' }
    },
  },
})

const { EMPTY_RTO_AGREEMENT, RTO_AGREEMENT_FIELDS } = await import('@/lib/zohoRtoAgreement')
const { validateZohoValues } = await import('@/lib/zohoWebFields')
const { POST } = await import('@/app/api/zoho-rto-agreement/route')

const valid = {
  ...EMPTY_RTO_AGREEMENT,
  firstName: 'Ann',
  lastName: 'Lee',
  email: 'ann@example.com',
  phone: '555 0100',
  street: '1 Main St',
  city: 'Atlanta',
  state: 'GA',
  zip: '30303',
  condition: 'Used',
  size: '20ft Container',
}

async function post(body: Record<string, unknown>) {
  const res = await POST(new Request('https://site.test/api/zoho-rto-agreement', { method: 'POST', body: JSON.stringify(body) }))
  return { status: res.status, body: (await res.json()) as { ok: boolean } }
}

beforeEach(() => {
  outcome = 'accepted'
  posted = null
})

describe('the rent-to-own agreement', () => {
  it('requires every field but the comments, a listed option and a real email', () => {
    assert.deepEqual(validateZohoValues(RTO_AGREEMENT_FIELDS, valid), {})
    const required = Object.keys(RTO_AGREEMENT_FIELDS).filter((key) => key !== 'comments').sort()
    assert.deepEqual(Object.keys(validateZohoValues(RTO_AGREEMENT_FIELDS, EMPTY_RTO_AGREEMENT)).sort(), required)
    assert.deepEqual(Object.keys(validateZohoValues(RTO_AGREEMENT_FIELDS, { ...valid, size: 'Huge', email: 'nope' })).sort(), ['email', 'size'])
  })

  it('posts Zoho its own names and this form’s key, cut to length, and nothing else', async () => {
    assert.deepEqual(await post({ ...valid, comments: 'x'.repeat(400), extra: 'no' }), { status: 200, body: { ok: true } })
    assert.equal(posted?.get('xmIwtLD'), '2aadffe0b3639daae20e5c883d7659c2b0e8a0552989ed54100014a6957e6868')
    assert.equal(posted?.get('CONTACTCF20'), '1 Main St')
    assert.equal(posted?.get('CONTACTCF22'), 'Used')
    assert.equal(posted?.get('CONTACTCF30')?.length, 255)
    assert.equal(posted?.has('extra'), false)
  })

  it('sends nothing for an invalid form or a bot', async () => {
    assert.equal((await post({ ...valid, city: ' ' })).status, 400)
    assert.equal((await post({ ...valid, website: 'spam' })).body.ok, true)
    assert.equal(posted, null)
  })

  it('never says it was sent unless Zoho took it', async () => {
    for (const zoho of ['refused', 'unavailable'] as const) {
      outcome = zoho
      const res = await post(valid)
      assert.deepEqual([res.status, res.body.ok], [200, false])
    }
  })
})
