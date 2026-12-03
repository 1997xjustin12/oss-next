'use client'

import { useEffect, useId, useState } from 'react'
import Image from 'next/image'
import { RotateCw } from 'lucide-react'
import { HoverPrefetchLink as Link } from '@/components/shared/HoverPrefetchLink'
import { ZOHO_CITY_QUOTE_FORM } from '@/lib/data/zohoCityQuoteForm'
import type { AllCityQuoteCardText } from '@/types/allCity'

const FORM = ZOHO_CITY_QUOTE_FORM

const FIELD =
  'mt-1 block h-11 w-full rounded-sm border border-neutral-400 bg-white px-3 text-base text-neutral-900 focus:border-[#0f3a59] focus:ring-2 focus:ring-[#0f3a59]/30 focus:outline-none dark:border-neutral-600 dark:bg-neutral-950 dark:text-white dark:focus:border-sky-400 dark:focus:ring-sky-400/30'
const LABEL = 'block text-sm font-semibold text-neutral-800 dark:text-neutral-200'
const LINK = 'font-semibold underline underline-offset-2'

type Props = { text: AllCityQuoteCardText }

/**
 * The /all-city/ hero's free-quote form: posts straight to Zoho, as Zoho's own
 * embed does (the image captcha needs it), and Zoho sends the visitor to
 * /thank-you/. Checked by the browser.
 *
 * Client only for the captcha's image, which loads when the visitor first uses
 * the form (the hero is on 8,500 pages), its reload, and the sending state.
 */
export function CityQuoteForm({ text }: Props) {
  const id = useId()
  const [captchaSrc, setCaptchaSrc] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  // Back from Zoho's page (a wrong captcha): the browser may restore this page
  // as it was left, so let the visitor send again, with a fresh image.
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (!event.persisted) return
      setSending(false)
      setCaptchaSrc(`${FORM.captcha.imageUrl}&d${Date.now()}`)
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])

  return (
    <form
      className="mt-4"
      action={FORM.action}
      method="POST"
      acceptCharset="UTF-8"
      aria-label={text.heading}
      onFocus={() => setCaptchaSrc((current) => current ?? FORM.captcha.imageUrl)}
      onSubmit={() => setSending(true)}
    >
      {Object.entries(FORM.hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div>
          <label htmlFor={`${id}-zip`} className={LABEL}>{text.zipLabel}</label>
          <input id={`${id}-zip`} name={FORM.zip.name} maxLength={FORM.zip.maxLength} autoComplete="postal-code" className={FIELD} />
        </div>
        <div>
          <label htmlFor={`${id}-size`} className={LABEL}>{text.sizeLabel}</label>
          <select id={`${id}-size`} name={FORM.size.name} defaultValue={FORM.size.none} className={FIELD}>
            <option value={FORM.size.none}>Choose</option>
            {FORM.size.options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>

      <label htmlFor={`${id}-contact`} className={`${LABEL} mt-3`}>
        {text.contactLabel}
        <span className="text-theme-primary dark:text-red-400"> *</span>
      </label>
      <input
        id={`${id}-contact`}
        name={FORM.contact.name}
        maxLength={FORM.contact.maxLength}
        required
        pattern={FORM.contact.pattern}
        title="Enter a phone number or an email address"
        autoComplete="email"
        className={FIELD}
      />

      <label htmlFor={`${id}-captcha`} className={`${LABEL} mt-3`}>
        Enter the captcha
        <span className="text-theme-primary dark:text-red-400"> *</span>
      </label>
      <div className="mt-1 flex items-center gap-2">
        <input
          id={`${id}-captcha`}
          name={FORM.captcha.field}
          required
          maxLength={FORM.captcha.maxLength}
          autoComplete="off"
          className={`${FIELD} mt-0! min-w-0 flex-1`}
        />
        {/* Zoho's image is 200×70; the box keeps its room until it loads. */}
        <div className="h-11 w-[126px] shrink-0 overflow-hidden rounded-sm border border-neutral-300 bg-neutral-100 dark:border-neutral-600">
          {captchaSrc && (
            <Image key={captchaSrc} src={captchaSrc} alt="Captcha: type the characters shown" width={200} height={70} unoptimized className="h-full w-full object-contain" />
          )}
        </div>
        <button
          type="button"
          onClick={() => setCaptchaSrc(`${FORM.captcha.imageUrl}&d${Date.now()}`)}
          aria-label="Show a new captcha"
          className="flex h-11 w-9 shrink-0 items-center justify-center rounded-sm text-[#0f3a59] hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-[#0f3a59] dark:text-sky-200 dark:hover:bg-neutral-800"
        >
          <RotateCw aria-hidden className="h-5 w-5" />
        </button>
      </div>

      {/* Unnamed, as in Zoho's form: it gates the send and is not stored. */}
      <label className="mt-3 flex items-start gap-2 text-sm text-neutral-800 dark:text-neutral-200">
        <input type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-theme-primary" />
        <span>
          I agree to the <Link href="/privacy-policy/" className={LINK}>Privacy Policy</Link> and{' '}
          <Link href="/terms-and-conditions/" className={LINK}>Terms of Service</Link>.
        </span>
      </label>

      <button
        type="submit"
        disabled={sending}
        className="mt-4 block min-h-11 w-full rounded-sm bg-theme-primary px-4 text-base font-bold text-white transition-colors hover:bg-theme-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary disabled:opacity-70"
      >
        {sending ? 'Sending…' : text.button}
      </button>
      {text.note.trim() && <p className="mt-2 text-center text-xs text-neutral-600 dark:text-neutral-400">{text.note}</p>}
    </form>
  )
}
