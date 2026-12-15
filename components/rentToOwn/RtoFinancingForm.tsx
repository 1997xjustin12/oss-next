'use client'

import { ArrowRight, ChevronDown } from 'lucide-react'
import { ZohoPricingForm, type ZohoPricingFormClasses } from '@/components/shared/ZohoPricingForm'
import { ZOHO_RTO_FORM } from '@/lib/data/zohoForms'
import { RTO_APPLICATION } from '@/lib/data/rtoApplicationContent'

type Props = {
  /** Id of the page heading that names the form. */
  labelledBy: string
}

/** The two fields that share a row from 640 px (the design's Phone | Zip Code); the rest take the whole row. */
const HALF = new Set(['Phone', 'CONTACTCF7'])

const FIELD =
  'h-11 w-full rounded-[2px] border border-neutral-400 bg-white px-3 text-[15px] text-theme-dark outline-none transition-colors ' +
  'focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/15 dark:border-gray-600 dark:bg-gray-700 dark:text-white'

/** The 2026 design: plain bold labels, thin square boxes, light chevrons, a solid red button. Shared with the rental page's form. */
export const RTO_FORM_CLASSES: ZohoPricingFormClasses = {
  form: 'grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2',
  fieldWrap: (name) => `flex flex-col gap-1.5 ${HALF.has(name) ? '' : 'sm:col-span-2'}`,
  label: 'text-[13px] font-bold text-theme-dark dark:text-gray-200',
  // The design shows no asterisks; the browser still requires the fields.
  required: 'hidden',
  field: FIELD,
  select: `${FIELD} cursor-pointer appearance-none pr-10`,
  selectIcon: <ChevronDown className="h-4 w-4 text-neutral-400" strokeWidth={1.5} />,
  captchaWrap: 'flex flex-col gap-1.5 sm:col-span-2',
  captchaInput: `${FIELD} max-w-44`,
  captchaImage: 'h-11 w-auto rounded-[2px] bg-white',
  reload: 'inline-flex items-center gap-1 text-[13px] font-semibold text-theme-primary hover:underline dark:text-red-400',
  actions: 'mt-1 sm:col-span-2',
  submit:
    'inline-flex h-12 w-full items-center justify-center gap-3 rounded-[2px] bg-theme-primary text-lg font-bold uppercase text-white transition-colors ' +
    'hover:bg-theme-primary-dark disabled:cursor-not-allowed disabled:opacity-70',
}

/**
 * The rent-to-own page's application form (only that page;
 * /rent-to-own-application keeps RtoApplicationForm): Zoho's "New RTO Form" (ZOHO_RTO_FORM in
 * lib/data/zohoForms.ts, embed in docs/reference/rent-to-own-financing-page-form.md),
 * posted by the visitor's browser straight to Zoho with Zoho's image captcha,
 * as the homepage's pricing form is. Zoho answers with its own page.
 */
export function RtoFinancingForm({ labelledBy }: Props) {
  return (
    <ZohoPricingForm
      form={ZOHO_RTO_FORM}
      classes={RTO_FORM_CLASSES}
      labelledBy={labelledBy}
      labels={{ Phone: 'Phone', CONTACTCF7: 'Zip Code', CONTACTCF23: 'Size' }}
      placeholders={{ CONTACTCF23: 'Select a size', enterdigest: 'Type the code' }}
      submitLabel={
        <>
          {RTO_APPLICATION.button} <ArrowRight aria-hidden className="h-5 w-5" />
        </>
      }
      footnote={<p className="mt-2 text-center text-[11.5px] text-neutral-500 dark:text-gray-400">{RTO_APPLICATION.footnote}</p>}
    />
  )
}
