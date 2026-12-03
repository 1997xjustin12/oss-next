'use client'

import { useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Loader2 } from 'lucide-react'
import { ZOHO_FIELD_ERROR, ZohoFormFields } from '@/components/shared/ZohoFormFields'
import { identifySalesIqVisitor } from '@/lib/salesIqVisitor'
import { withTrailingSlash } from '@/lib/trailingSlash'
import {
  EMPTY_RTO_AGREEMENT,
  RTO_AGREEMENT_FIELDS,
  ZOHO_RTO_AGREEMENT,
  type RtoAgreementErrors,
  type RtoAgreementField,
} from '@/lib/zohoRtoAgreement'
import { ZOHO_FORM_HONEYPOT, validateZohoValues } from '@/lib/zohoWebFields'

type Props = {
  /** Id of the page heading that names the form. */
  labelledBy: string
}

type Answer = { ok: boolean; error?: string; errors?: RtoAgreementErrors }

const SEND_FAILED = 'We couldn’t send your agreement just now. Please try again.'

/**
 * The rent-to-own agreement, native: WordPress's fields and Zoho form, sent
 * through /api/zoho-rto-agreement (server to server), then on to
 * /rent-to-own-accept as WordPress's `returnURL` did.
 */
export function RtoAgreementForm({ labelledBy }: Props) {
  const id = useId()
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [values, setValues] = useState(EMPTY_RTO_AGREEMENT)
  const [errors, setErrors] = useState<RtoAgreementErrors>({})
  const [notice, setNotice] = useState('')
  const [sending, setSending] = useState(false)

  function set(key: RtoAgreementField, value: string) {
    setValues((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending) return
    setNotice('')
    const found = validateZohoValues(RTO_AGREEMENT_FIELDS, values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      setNotice('Please check the highlighted fields.')
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus()
      return
    }

    setSending(true)
    const honeypot = (formRef.current?.elements.namedItem(ZOHO_FORM_HONEYPOT) as HTMLInputElement | null)?.value ?? ''
    const result = await fetch('/api/zoho-rto-agreement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, [ZOHO_FORM_HONEYPOT]: honeypot }),
    })
      .then((res) => res.json() as Promise<Answer>)
      .catch((): Answer => ({ ok: false, error: SEND_FAILED }))

    if (result.ok) {
      identifySalesIqVisitor(values.firstName.trim(), values.lastName.trim(), values.email.trim())
      router.push(withTrailingSlash(ZOHO_RTO_AGREEMENT.acceptPath))
      return
    }
    setSending(false)
    if (result.errors) setErrors(result.errors)
    setNotice(result.error ?? SEND_FAILED)
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate aria-labelledby={labelledBy} aria-describedby={`${id}-notice`}>
      <p className="text-sm text-theme-mid dark:text-neutral-400">
        Fields marked <span className="font-bold text-theme-primary dark:text-red-400">*</span> are required.
      </p>

      {/* Off-screen, not display:none: some bots skip hidden inputs. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-${ZOHO_FORM_HONEYPOT}`}>Website</label>
        <input id={`${id}-${ZOHO_FORM_HONEYPOT}`} name={ZOHO_FORM_HONEYPOT} type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <ZohoFormFields
        id={id}
        fields={RTO_AGREEMENT_FIELDS}
        values={values}
        errors={errors}
        onChange={set}
        wide={['comments']}
        describedBy={{ phone: `${id}-sms` }}
      />

      <p id={`${id}-sms`} className="mt-6 text-xs leading-relaxed text-theme-mid dark:text-neutral-400">
        {ZOHO_RTO_AGREEMENT.smsConsent}
      </p>

      <p id={`${id}-notice`} role="status" className={`min-h-6 ${notice ? ZOHO_FIELD_ERROR : ''}`}>{notice}</p>

      <button
        type="submit"
        disabled={sending}
        className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-theme-primary px-8 text-base font-bold text-white shadow-sm transition-colors
                   hover:bg-theme-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
      >
        {sending ? <Loader2 aria-hidden className="h-5 w-5 animate-spin" /> : null}
        {sending ? 'Sending…' : 'Submit'}
        {!sending && <ArrowRight aria-hidden className="h-5 w-5" />}
      </button>
    </form>
  )
}
