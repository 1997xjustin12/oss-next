'use client'

import { useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Loader2 } from 'lucide-react'
import { QUOTE_INPUT_CLS, QUOTE_LABEL_CLS, QUOTE_SUBMIT_CLS } from '@/components/shared/quoteFormClasses'
import { RTO_APPLICATION, RTO_APPLICATION_LAYOUT } from '@/lib/data/rtoApplicationContent'
import { getRecaptchaToken, preloadRecaptcha } from '@/lib/recaptchaClient'
import { identifySalesIqVisitor } from '@/lib/salesIqVisitor'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { ZOHO_FORM_HONEYPOT } from '@/lib/zohoWebFields'
import {
  DEFAULT_RTO_APPLICATION,
  RTO_APPLICATION_FIELDS,
  ZOHO_RTO_APPLICATION,
  validateRtoApplication,
  type RtoApplicationErrors,
  type RtoApplicationField,
} from '@/lib/zohoRtoApplication'
import type { ZohoField } from '@/lib/zohoWebFields'

type Props = {
  /** Id of the page heading that names the form. */
  labelledBy: string
}

type Answer = { ok: boolean; error?: string; errors?: RtoApplicationErrors }

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? ''
const SEND_FAILED = 'We couldn’t send your application just now. Please try again.'
const ERROR = 'text-[12.5px] font-semibold text-theme-primary dark:text-red-400'
const INVALID = 'aria-[invalid=true]:border-theme-primary dark:aria-[invalid=true]:border-red-400'
const FIELDS = Object.entries(RTO_APPLICATION_FIELDS) as [RtoApplicationField, ZohoField][]

/**
 * The rent-to-own application, sent through /api/zoho-rto-application to its
 * Zoho form (lib/zohoRtoApplication.ts), then on to /thank-you/. The selects
 * start on the design's choices; the size, which Zoho's form has no field for,
 * goes at the start of the delivery notes. Invisible reCAPTCHA v3.
 */
export function RtoApplicationForm({ labelledBy }: Props) {
  const uid = useId()
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState(DEFAULT_RTO_APPLICATION)
  const [errors, setErrors] = useState<RtoApplicationErrors>({})
  const [notice, setNotice] = useState('')
  const [sending, setSending] = useState(false)
  const id = (name: string) => `rto-application-${name}`

  function set(key: RtoApplicationField, value: string) {
    setValues((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending) return
    setNotice('')
    const found = validateRtoApplication(values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      setNotice('Please check the highlighted fields.')
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus()
      return
    }

    setSending(true)
    const captchaToken = RECAPTCHA_SITE_KEY ? await getRecaptchaToken(RECAPTCHA_SITE_KEY, ZOHO_RTO_APPLICATION.recaptchaAction) : null
    const honeypot = (formRef.current?.elements.namedItem(ZOHO_FORM_HONEYPOT) as HTMLInputElement | null)?.value ?? ''
    const result = await fetch('/api/zoho-rto-application', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, captchaToken, [ZOHO_FORM_HONEYPOT]: honeypot }),
    })
      .then((res) => res.json() as Promise<Answer>)
      .catch((): Answer => ({ ok: false, error: SEND_FAILED }))

    if (result.ok) {
      identifySalesIqVisitor(values.firstName.trim(), values.lastName.trim(), values.email.trim())
      router.push(withTrailingSlash(ZOHO_RTO_APPLICATION.thankYouPath))
      return
    }
    setSending(false)
    if (result.errors) setErrors(result.errors)
    setNotice(result.error ?? SEND_FAILED)
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onFocus={() => preloadRecaptcha(RECAPTCHA_SITE_KEY)}
      noValidate
      aria-labelledby={labelledBy}
      aria-describedby={id('notice')}
      className="relative grid grid-cols-1 gap-[11px] sm:grid-cols-2"
    >
      {/* Off-screen, not display:none: some bots skip hidden inputs. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${uid}-${ZOHO_FORM_HONEYPOT}`}>Website</label>
        <input id={`${uid}-${ZOHO_FORM_HONEYPOT}`} name={ZOHO_FORM_HONEYPOT} type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {FIELDS.map(([key, field]) => {
        const layout = RTO_APPLICATION_LAYOUT[key]
        const error = errors[key]
        const common = {
          id: id(key),
          name: key,
          'data-field': key,
          value: values[key],
          required: field.required,
          'aria-invalid': error ? true : undefined,
          'aria-describedby': error ? id(`${key}-error`) : undefined,
          className: `${QUOTE_INPUT_CLS} ${INVALID}`,
        }
        return (
          <div key={key} className={`flex flex-col gap-1 ${layout.wide ? 'sm:col-span-2' : ''}`}>
            <label htmlFor={id(key)} className={QUOTE_LABEL_CLS}>
              {field.label}
            </label>
            {field.options ? (
              <select {...common} onChange={(e) => set(key, e.target.value)}>
                {field.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <input
                {...common}
                type={field.kind === 'email' || field.kind === 'tel' ? field.kind : 'text'}
                maxLength={field.maxLength}
                placeholder={layout.placeholder}
                autoComplete={field.autoComplete ?? 'off'}
                onChange={(e) => set(key, e.target.value)}
              />
            )}
            {error && (
              <p id={id(`${key}-error`)} className={ERROR}>
                {error}
              </p>
            )}
          </div>
        )
      })}
      <div className="mt-[2px] sm:col-span-2">
        <button type="submit" disabled={sending} className={`${QUOTE_SUBMIT_CLS} inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed`}>
          {sending ? (
            <>
              <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> Sending…
            </>
          ) : (
            <>
              {RTO_APPLICATION.button} <ArrowRight aria-hidden className="h-4 w-4" />
            </>
          )}
        </button>
        <p id={id('notice')} role="status" className={`mt-2 text-center ${ERROR} empty:hidden`}>
          {notice}
        </p>
        <p className="mt-[9px] text-center text-[11.5px] text-theme-muted dark:text-gray-400">{RTO_APPLICATION.footnote}</p>
      </div>
    </form>
  )
}
