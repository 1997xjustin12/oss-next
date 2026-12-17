'use client'

import { ArrowRight } from 'lucide-react'
import { RTO_FORM_CLASSES } from '@/components/rentToOwn/RtoFinancingForm'
import { ZohoPricingForm, type ZohoPricingFormClasses } from '@/components/shared/ZohoPricingForm'
import { ZOHO_BUY_FORM } from '@/lib/data/zohoForms'

type Props = {
  /** Id of the heading that names the form. */
  labelledBy: string
}

/** The design's pairs from 640 px: Phone | Email, ZIP | Size; Full Name takes the whole row. */
const HALF = new Set(['Phone', 'Email', 'CONTACTCF7', 'CONTACTCF23'])

const CLASSES: ZohoPricingFormClasses = {
  ...RTO_FORM_CLASSES,
  fieldWrap: (name) => `flex flex-col gap-1.5 ${HALF.has(name) ? '' : 'sm:col-span-2'}`,
}

/**
 * The for-sale page's quote form: Zoho's "New Buy Page" form (ZOHO_BUY_FORM in
 * lib/data/zohoForms.ts, embed in docs/reference/shipping-containers-for-sale-page-form.md),
 * posted by the visitor's browser straight to Zoho with Zoho's image captcha,
 * in the rent-to-own and rental forms' look. Where Zoho sends the visitor
 * afterwards is set in Zoho (the embed's returnURL is "null").
 */
export function ForSaleQuoteForm({ labelledBy }: Props) {
  return (
    <ZohoPricingForm
      form={ZOHO_BUY_FORM}
      classes={CLASSES}
      labelledBy={labelledBy}
      labels={{ Email: 'Email Address', CONTACTCF7: 'Delivery ZIP Code' }}
      placeholders={{
        'Last Name': 'John Smith',
        Phone: '(888) 000-0000',
        Email: 'you@company.com',
        CONTACTCF7: '90210',
        CONTACTCF23: 'Select a size',
        enterdigest: 'Type the code',
      }}
      submitLabel={
        <>
          Get My Free Quote <ArrowRight aria-hidden className="h-5 w-5" />
        </>
      }
      footnote={
        <p className="mt-2 text-center text-xs text-neutral-500 dark:text-gray-400">
          Your information is secure and never shared. No spam — ever.
        </p>
      }
    />
  )
}
