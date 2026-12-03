import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/agentApi'
import { clientIp } from '@/lib/clientIp'
import { CONTACT_NUMBER } from '@/lib/helpers'
import { RTO_AGREEMENT_FIELDS, ZOHO_RTO_AGREEMENT, zohoRtoAgreementBody, type RtoAgreementErrors } from '@/lib/zohoRtoAgreement'
import { ZOHO_FORM_HONEYPOT, pickZohoValues, validateZohoValues } from '@/lib/zohoWebFields'
import { postZohoWebForm } from '@/services/zohoWebForm.service'

/** Room for Zoho to answer: it takes under a second, but a slow day should not cost the lead. */
export const maxDuration = 30

type Result =
  | { ok: true }
  | { ok: false; error: string; errors?: RtoAgreementErrors; zoho?: { status: number | null; location: string; excerpt: string } }

const SEND_FAILED = `We couldn't send your agreement just now. Please try again, or call us at ${CONTACT_NUMBER}.`

function answer(result: Result, status = 200) {
  return NextResponse.json(result, { status, headers: { 'Cache-Control': 'no-store' } })
}

/**
 * Sends the rent-to-own agreement (lib/zohoRtoAgreement.ts) to its Zoho CRM
 * form, server to server, and says whether Zoho took it.
 *
 *   200 { ok: true }
 *   400 { ok: false, error, errors }   a field is missing or invalid (the form checks first)
 *   200 { ok: false, error, zoho }     Zoho refused it; its answer under `zoho`
 *   200 { ok: false, error }           Zoho did not answer
 *   429 { ok: false, error }           more than 5 a minute from one visitor (`quote` bucket)
 *
 * The form has no captcha on WordPress; the honeypot and the limit stand in for
 * it. Never a 5xx: Cloudflare replaces one with its own page (app/api/zoho-quote).
 */
export async function POST(request: Request) {
  const limit = await checkRateLimit(request, 'quote')
  if (!limit.allowed) return answer({ ok: false, error: 'Too many requests. Please wait a minute and try again.' }, 429)

  const input = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>

  // A bot filled the field no person sees: answer as if sent, send nothing.
  if (typeof input[ZOHO_FORM_HONEYPOT] === 'string' && input[ZOHO_FORM_HONEYPOT]) return answer({ ok: true })

  const values = pickZohoValues(RTO_AGREEMENT_FIELDS, input)
  const errors = validateZohoValues(RTO_AGREEMENT_FIELDS, values)
  if (Object.keys(errors).length > 0) return answer({ ok: false, error: 'Please check the highlighted fields.', errors }, 400)

  const zoho = await postZohoWebForm({
    action: ZOHO_RTO_AGREEMENT.action,
    body: zohoRtoAgreementBody(values),
    tag: 'zoho-rto-agreement',
    userAgent: request.headers.get('user-agent'),
    ip: await clientIp(request),
  })
  if (zoho.outcome === 'accepted') return answer({ ok: true })
  if (zoho.outcome === 'refused') {
    const { status, location, excerpt } = zoho
    return answer({ ok: false, error: SEND_FAILED, zoho: { status, location, excerpt } })
  }
  return answer({ ok: false, error: SEND_FAILED })
}
