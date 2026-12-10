'use client'

import { ArrowRight } from 'lucide-react'
import { QUOTE_INPUT_CLS, QUOTE_LABEL_CLS, QUOTE_SUBMIT_CLS } from '@/components/shared/quoteFormClasses'
import { ZohoPricingForm, type ZohoPricingFormClasses } from '@/components/shared/ZohoPricingForm'
import { ZOHO_RTO_FORM } from '@/lib/data/zohoForms'
import { RTO_APPLICATION } from '@/lib/data/rtoApplicationContent'

type Props = {
  /** Id of the page heading that names the form. */
  labelledBy: string
}

/** The boxed lead form's look (the homepage quote form's inputs and button). */
const CLASSES: ZohoPricingFormClasses = {
  form: 'grid grid-cols-1 gap-[11px] sm:grid-cols-2',
  fieldWrap: () => 'flex flex-col gap-1',
  label: QUOTE_LABEL_CLS,
  required: 'text-theme-primary dark:text-red-400',
  field: QUOTE_INPUT_CLS,
  captchaWrap: 'flex flex-col gap-1 sm:col-span-2',
  captchaInput: `${QUOTE_INPUT_CLS} max-w-48`,
  captchaImage: 'h-12 w-auto rounded-[4px] bg-white',
  reload: 'inline-flex items-center gap-1 text-[13px] font-semibold text-theme-primary hover:underline dark:text-red-400',
  actions: 'mt-[2px] sm:col-span-2',
  submit: `${QUOTE_SUBMIT_CLS} inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed`,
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
      classes={CLASSES}
      labelledBy={labelledBy}
      placeholders={{ 'Last Name': 'John Smith', Email: 'you@company.com', Phone: '(888) 000-0000', CONTACTCF7: '90210', CONTACTCF23: 'Select a size', enterdigest: 'Type the code' }}
      submitLabel={
        <>
          {RTO_APPLICATION.button} <ArrowRight aria-hidden className="h-4 w-4" />
        </>
      }
      footnote={<p className="mt-[9px] text-center text-[11.5px] text-theme-muted dark:text-gray-400">{RTO_APPLICATION.footnote}</p>}
    />
  )
}
