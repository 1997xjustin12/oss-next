import { ChevronDown, RotateCw } from 'lucide-react'
import { CONTACT_NUMBER, telHref } from '@/lib/helpers'

/**
 * Stands in for the for-sale page's quote form until its Zoho form is given
 * (docs/reference/shipping-containers-for-sale-page.md §4.0.2, §4.7): the
 * design's fields, captcha row and button, drawn but **not a form**. No
 * <form>, no inputs, no handler, no request: it cannot send anything, so it
 * cannot create a lead.
 *
 * The drawing is hidden from screen readers (it would read as a form that
 * doesn't work); what they hear, and what everyone sees under the button, is
 * the way to ask for a quote today: the phone number.
 *
 * When the form is set, replace this component in ForSaleQuote.
 */

const FIELDS: readonly { label: string; placeholder: string; select?: boolean; half?: boolean }[] = [
  { label: 'Full Name', placeholder: 'John Smith' },
  { label: 'Phone Number', placeholder: '(888) 000-0000', half: true },
  { label: 'Email Address', placeholder: 'you@company.com', half: true },
  { label: 'Delivery ZIP Code', placeholder: '90210', half: true },
  { label: 'Container Size', placeholder: 'Select a size', select: true, half: true },
]

const LABEL = 'text-xs font-bold uppercase tracking-wide text-theme-dark dark:text-gray-200'
const BOX = 'flex h-11 w-full items-center justify-between rounded-[2px] border border-neutral-300 bg-white px-3 text-[15px] text-neutral-400 dark:border-gray-600 dark:bg-gray-700'

function Label({ text }: { text: string }) {
  return (
    <span className={LABEL}>
      {text} <span className="text-theme-primary dark:text-red-400">*</span>
    </span>
  )
}

export function ForSaleQuoteFormPlaceholder() {
  return (
    <div>
      <div aria-hidden className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.label} className={`flex flex-col gap-1.5 ${field.half ? '' : 'sm:col-span-2'}`}>
            <Label text={field.label} />
            <span className={`${BOX} ${field.select ? 'text-theme-dark dark:text-white' : ''}`}>
              {field.placeholder}
              {field.select && <ChevronDown className="h-4 w-4 text-theme-dark dark:text-white" strokeWidth={2} />}
            </span>
          </div>
        ))}
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label text="Enter the captcha" />
          {/* On a phone the code box takes its own line, the picture and Reload under it. */}
          <div className="flex flex-wrap items-center gap-3">
            <span className={`${BOX} sm:max-w-48 sm:flex-1`}>Type the code</span>
            <span className="flex h-11 w-32 shrink-0 items-center justify-center rounded-[2px] border border-neutral-300 text-sm text-green-700 dark:border-gray-600 dark:text-green-400">
              [captcha]
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-theme-primary dark:text-red-400">
              <RotateCw className="h-3.5 w-3.5" strokeWidth={2.5} /> Reload
            </span>
          </div>
        </div>
        <span className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[2px] bg-theme-primary text-lg font-bold uppercase text-white opacity-70 sm:col-span-2">
          Get My Free Quote <span>→</span>
        </span>
      </div>
      <p className="mt-3 text-center text-sm font-semibold text-theme-dark dark:text-white">
        Online quote requests are coming soon. Call{' '}
        <a href={telHref(CONTACT_NUMBER)} className="text-theme-primary underline underline-offset-2 dark:text-red-400">
          {CONTACT_NUMBER}
        </a>{' '}
        for a quote.
      </p>
      <p className="mt-1 text-center text-xs text-neutral-500 dark:text-gray-400">Your information is secure and never shared. No spam — ever.</p>
    </div>
  )
}
