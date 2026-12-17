// The for-sale page's Zoho form (lib/data/zohoForms.ts ZOHO_BUY_FORM), as
// Zoho's embed has it: the field names and pick-list values Zoho maps, the
// two required fields, its own captcha and an empty honeypot.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const { ZOHO_BUY_FORM } = await import('@/lib/data/zohoForms')

describe('ZOHO_BUY_FORM', () => {
  it('Zoho’s fields in the embed’s order; Full Name and the ZIP required, the rest optional', () => {
    assert.deepEqual(ZOHO_BUY_FORM.fields.map((f) => f.name), ['Last Name', 'Phone', 'Email', 'CONTACTCF7', 'CONTACTCF23'])
    assert.deepEqual(ZOHO_BUY_FORM.fields.filter((f) => f.required).map((f) => f.name), ['Last Name', 'CONTACTCF7'])
    assert.equal(ZOHO_BUY_FORM.fields.find((f) => f.name === 'CONTACTCF23')?.options?.length, 7)
  })

  it('posts to Zoho with this form’s ids, its captcha and an empty honeypot', () => {
    assert.equal(ZOHO_BUY_FORM.action, 'https://crm.zoho.com/crm/WebToContactForm')
    assert.ok(ZOHO_BUY_FORM.captcha.imageUrl.includes(`formId=${ZOHO_BUY_FORM.hidden.xmIwtLD}`))
    assert.ok(ZOHO_BUY_FORM.captcha.imageUrl.includes(`grpid=${ZOHO_BUY_FORM.hidden.xnQsjsdp}`))
    assert.equal(ZOHO_BUY_FORM.hidden.aG9uZXlwb3Q, '')
  })
})
