import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/agentApi'
import { clientIp } from '@/lib/clientIp'
import { CONTACT_NUMBER } from '@/lib/helpers'
import { isRecaptchaConfigured, verifyRecaptcha } from '@/lib/recaptcha'
import { ZOHO_LANDING_QUOTE, pickLandingQuote, validateLandingQuote, zohoLandingQuoteBody, type LandingQuoteErrors } from '@/lib/zohoLandingQuote'
import { ZOHO_FORM_HONEYPOT } from '@/lib/zohoWebFields'
import { postZohoWebForm } from '@/services/zohoWebForm.service'

/** Room for Zoho to answer: it takes under a second, but a slow day should not cost the lead. */
export const maxDuration = 30

type Result =
  | { ok: true }
  | { ok: false; error: string; errors?: LandingQuoteErrors; zoho?: { status: number | null; location: string; excerpt: string } }

const SEND_FAILED = `We couldn't send your request just now. Please try again, or call us at ${CONTACT_NUMBER}.`

function answer(result: Result, status = 200) {
  return NextResponse.json(result, { status, headers: { 'Cache-Control': 'no-store' } })
}

/**
 * Sends the paid-ad landing page's quote form (lib/zohoLandingQuote.ts) to its
 * Zoho CRM form, server to server, and says whether Zoho took it.
 *
 * POST { intent, name, phone, email, zip, size, notes, gclid, captchaToken }
 *   200 { ok: true }
 *   400 { ok: false, error, errors }   a field is missing or invalid (the form checks first)
 *   400 { ok: false, error }           reCAPTCHA v3 did not pass
 *   200 { ok: false, error, zoho }     Zoho refused it; its answer under `zoho`
 *   200 { ok: false, error }           Zoho did not answer
 *   429 { ok: false, error }           more than 5 a minute from one visitor (`quote` bucket)
 *
 * Zoho's form has no captcha, so the invisible reCAPTCHA v3 (when its key is
 * set), the honeypot and the limit stand in for it. Never a 5xx: Cloudflare
 * replaces one with its own page (app/api/zoho-quote).
 */
export async function POST(request: Request) {
  const limit = await checkRateLimit(request, 'quote')
  if (!limit.allowed) return answer({ ok: false, error: 'Too many requests. Please wait a minute and try again.' }, 429)

  const input = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>

  // A bot filled the field no person sees: answer as if sent, send nothing.
  if (typeof input[ZOHO_FORM_HONEYPOT] === 'string' && input[ZOHO_FORM_HONEYPOT]) return answer({ ok: true })

  const values = pickLandingQuote(input)
  const errors = validateLandingQuote(values)
  if (Object.keys(errors).length > 0) return answer({ ok: false, error: 'Please check the highlighted fields.', errors }, 400)

  if (isRecaptchaConfigured()) {
    const token = typeof input.captchaToken === 'string' ? input.captchaToken.slice(0, 4000) : ''
    if (!(await verifyRecaptcha(token, ZOHO_LANDING_QUOTE.recaptchaAction))) {
      return answer({ ok: false, error: `We couldn't confirm you're not a robot. Please try again, or call us at ${CONTACT_NUMBER}.` }, 400)
    }
  }

  const zoho = await postZohoWebForm({
    action: ZOHO_LANDING_QUOTE.action,
    body: zohoLandingQuoteBody(values, typeof input.gclid === 'string' ? input.gclid : ''),
    tag: 'zoho-landing-quote',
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
