import { ArrowRight, ChevronDown } from 'lucide-react'
import { CONTACT_NUMBER, telHref } from '@/lib/helpers'

/**
 * Stands in for the rental page's form until one is chosen
 * (docs/reference/shipping-container-rental-page.md §4.0.2, §4.7): the
 * design's fields and button, drawn but **not a form**. No <form>, no inputs,
 * no handler, no request: it cannot send anything, so it cannot create a lead.
 *
 * The drawing is hidden from screen readers (it would read as a form that
 * doesn't work); what they hear, and what everyone sees under the button, is
 * the way to ask for a quote today: the phone number.
 *
 * When the form is set, replace this component in RentalPageBody.
 */

const FIELDS: readonly { label: string; value?: string; select?: boolean; half?: boolean }[] = [
  { label: 'Full Name' },
  { label: 'Email' },
  { label: 'Phone', half: true },
  { label: 'Zip Code', half: true },
  { label: 'Size', value: '20ft Standard', select: true },
  { label: 'Payment Term', value: '12 months', select: true },
]

export function RentalFormPlaceholder() {
  return (
    <div>
      <div aria-hidden className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.label} className={`flex flex-col gap-1.5 ${field.half ? '' : 'sm:col-span-2'}`}>
            <span className="text-[13px] font-bold text-theme-dark dark:text-gray-200">{field.label}</span>
            <span className="flex h-11 w-full items-center justify-between rounded-[2px] border border-neutral-400 bg-white px-3 text-[15px] text-theme-dark dark:border-gray-600 dark:bg-gray-700 dark:text-white">
              {field.value ?? ''}
              {field.select && <ChevronDown className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />}
            </span>
          </div>
        ))}
        <span className="mt-1 inline-flex h-12 w-full items-center justify-center gap-3 rounded-[2px] bg-theme-primary text-lg font-bold uppercase text-white opacity-70 sm:col-span-2">
          Request My Quote <ArrowRight className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-center text-sm font-semibold text-theme-dark dark:text-white">
        Online rental requests are coming soon. Call{' '}
        <a href={telHref(CONTACT_NUMBER)} className="text-theme-primary underline underline-offset-2 dark:text-red-400">
          {CONTACT_NUMBER}
        </a>{' '}
        for a quote.
      </p>
      <p className="mt-1 text-center text-[11.5px] text-neutral-500 dark:text-gray-400">
        Quote request only. Terms, approval and pricing are subject to confirmation.
      </p>
    </div>
  )
}
