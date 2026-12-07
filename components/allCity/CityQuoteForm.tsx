'use client'

import { useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { getRecaptchaToken, preloadRecaptcha } from '@/lib/recaptchaClient'
import { withTrailingSlash } from '@/lib/trailingSlash'
import {
  CITY_QUOTE_CONTACT_PATTERN,
  CITY_QUOTE_FIELDS,
  CITY_QUOTE_INTENTS,
  EMPTY_CITY_QUOTE,
  ZOHO_CITY_QUOTE,
  validateCityQuote,
  type CityQuoteErrors,
  type CityQuoteField,
} from '@/lib/zohoCityQuote'
import { ZOHO_FORM_HONEYPOT } from '@/lib/zohoWebFields'
import type { AllCityQuoteCardText } from '@/types/allCity'

const FIELD =
  'mt-1 block h-11 w-full rounded-sm border border-neutral-400 bg-white px-3 text-base text-neutral-900 focus:border-[#0f3a59] focus:ring-2 focus:ring-[#0f3a59]/30 focus:outline-none aria-[invalid=true]:border-theme-primary dark:border-neutral-600 dark:bg-neutral-950 dark:text-white dark:focus:border-sky-400 dark:focus:ring-sky-400/30 dark:aria-[invalid=true]:border-red-400'
const LABEL = 'block text-sm font-semibold text-neutral-800 dark:text-neutral-200'
const TAB =
  'flex min-h-11 cursor-pointer items-center justify-center rounded-sm bg-neutral-100 px-2 text-center text-sm font-semibold text-[#0f3a59] transition-colors hover:bg-neutral-200 has-[:checked]:bg-[#0f3a59] has-[:checked]:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#0f3a59] sm:text-base dark:bg-neutral-800 dark:text-sky-200 dark:hover:bg-neutral-700 dark:has-[:checked]:bg-sky-700 dark:has-[:checked]:text-white'
const ERROR = 'mt-1 text-sm font-semibold text-theme-primary dark:text-red-400'

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? ''
const SEND_FAILED = 'We couldn’t send your request just now. Please try again.'

type Props = { text: AllCityQuoteCardText }
type Answer = { ok: boolean; error?: string; errors?: CityQuoteErrors }

/**
 * The /all-city/ hero's free-quote card, as designed (2026-11-18): Buy / Rent /
 * Rent-to-own tabs, delivery ZIP and size, phone or email. Sent through
 * /api/zoho-city-quote to Zoho's "City Page - Get Free Quote" form
 * (lib/zohoCityQuote.ts), then on to /thank-you/. No visible captcha: an
 * invisible reCAPTCHA v3, whose script loads when the visitor first uses the
 * form (the hero is on 8,500 pages).
 */
export function CityQuoteForm({ text }: Props) {
  const id = useId()
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState(EMPTY_CITY_QUOTE)
  const [errors, setErrors] = useState<CityQuoteErrors>({})
  const [notice, setNotice] = useState('')
  const [sending, setSending] = useState(false)

  function set(key: CityQuoteField, value: string) {
    setValues((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function field(key: CityQuoteField) {
    return {
      id: `${id}-${key}`,
      'data-field': key,
      value: values[key],
      'aria-invalid': errors[key] ? true : undefined,
      'aria-describedby': errors[key] ? `${id}-${key}-error` : undefined,
      onChange: (event: { target: { value: string } }) => set(key, event.target.value),
      className: FIELD,
    }
  }

  function errorFor(key: CityQuoteField) {
    return errors[key] ? <p id={`${id}-${key}-error`} className={ERROR}>{errors[key]}</p> : null
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    setNotice('')
    const found = validateCityQuote(values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus()
      return
    }

    setSending(true)
    const captchaToken = RECAPTCHA_SITE_KEY ? await getRecaptchaToken(RECAPTCHA_SITE_KEY, ZOHO_CITY_QUOTE.recaptchaAction) : null
    const honeypot = (formRef.current?.elements.namedItem(ZOHO_FORM_HONEYPOT) as HTMLInputElement | null)?.value ?? ''
    const result = await fetch('/api/zoho-city-quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, captchaToken, [ZOHO_FORM_HONEYPOT]: honeypot }),
    })
      .then((res) => res.json() as Promise<Answer>)
      .catch((): Answer => ({ ok: false, error: SEND_FAILED }))

    if (result.ok) {
      router.push(withTrailingSlash(ZOHO_CITY_QUOTE.thankYouPath))
      return
    }
    setSending(false)
    if (result.errors) setErrors(result.errors)
    setNotice(result.error ?? SEND_FAILED)
  }

  return (
    <form
      ref={formRef}
      className="relative mt-4"
      aria-label={text.heading}
      aria-describedby={`${id}-notice`}
      noValidate
      onFocus={() => preloadRecaptcha(RECAPTCHA_SITE_KEY)}
      onSubmit={onSubmit}
    >
      {/* Off-screen, not display:none: some bots skip hidden inputs. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-${ZOHO_FORM_HONEYPOT}`}>Website</label>
        <input id={`${id}-${ZOHO_FORM_HONEYPOT}`} name={ZOHO_FORM_HONEYPOT} type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <fieldset>
        <legend className="sr-only">Buy, rent or rent-to-own</legend>
        <div className="grid grid-cols-3 gap-2">
          {CITY_QUOTE_INTENTS.map((intent) => (
            <label key={intent.value} className={TAB}>
              <input
                type="radio"
                name="intent"
                value={intent.value}
                checked={values.intent === intent.value}
                onChange={() => set('intent', intent.value)}
                className="sr-only"
              />
              {text[intent.labelKey]}
            </label>
          ))}
        </div>
        {errorFor('intent')}
      </fieldset>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
        <div>
          <label htmlFor={`${id}-zip`} className={LABEL}>
            {text.zipLabel}
            <span className="text-theme-primary dark:text-red-400"> *</span>
          </label>
          <input {...field('zip')} name="zip" required maxLength={CITY_QUOTE_FIELDS.zip.maxLength} autoComplete="postal-code" />
          {errorFor('zip')}
        </div>
        <div>
          <label htmlFor={`${id}-size`} className={LABEL}>{text.sizeLabel}</label>
          <select {...field('size')} name="size">
            <option value="">Choose</option>
            {CITY_QUOTE_FIELDS.size.options.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          {errorFor('size')}
        </div>
      </div>

      <label htmlFor={`${id}-contact`} className={`${LABEL} mt-3`}>
        {text.contactLabel}
        <span className="text-theme-primary dark:text-red-400"> *</span>
      </label>
      <input
        {...field('contact')}
        name="contact"
        required
        maxLength={CITY_QUOTE_FIELDS.contact.maxLength}
        pattern={CITY_QUOTE_CONTACT_PATTERN}
        title="Enter a phone number or an email address"
        autoComplete="email"
      />
      {errorFor('contact')}

      <button
        type="submit"
        disabled={sending}
        className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-sm bg-theme-primary px-4 text-base font-bold text-white transition-colors hover:bg-theme-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary disabled:cursor-not-allowed disabled:opacity-70"
      >
        {sending ? (
          <>
            <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> Sending…
          </>
        ) : (
          text.button
        )}
      </button>
      <p id={`${id}-notice`} role="status" className={`${ERROR} text-center empty:hidden`}>
        {notice}
      </p>
      {text.note.trim() && <p className="mt-2 text-center text-xs text-neutral-600 dark:text-neutral-400">{text.note}</p>}
    </form>
  )
}
