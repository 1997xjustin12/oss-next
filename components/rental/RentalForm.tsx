'use client'

import { ArrowRight } from 'lucide-react'
import { RTO_FORM_CLASSES } from '@/components/rentToOwn/RtoFinancingForm'
import { ZohoPricingForm } from '@/components/shared/ZohoPricingForm'
import { ZOHO_RENTAL_FORM } from '@/lib/data/zohoForms'

type Props = {
  /** Id of the heading that names the form. */
  labelledBy: string
}

/**
 * The rental page's quote form: Zoho's rental form (ZOHO_RENTAL_FORM in
 * lib/data/zohoForms.ts, embed in docs/reference/shipping-container-rental-page-form.md),
 * posted by the visitor's browser straight to Zoho with Zoho's image captcha,
 * in the rent-to-own page's look. Zoho answers with the thank-you page, or
 * "Invalid CAPTCHA code" and back to the form.
 */
export function RentalForm({ labelledBy }: Props) {
  return (
    <ZohoPricingForm
      form={ZOHO_RENTAL_FORM}
      classes={RTO_FORM_CLASSES}
      labelledBy={labelledBy}
      labels={{ Phone: 'Phone', CONTACTCF7: 'Zip Code', CONTACTCF23: 'Size' }}
      placeholders={{ CONTACTCF23: 'Select a size', enterdigest: 'Type the code' }}
      submitLabel={
        <>
          Request My Quote <ArrowRight aria-hidden className="h-5 w-5" />
        </>
      }
      footnote={
        <p className="mt-2 text-center text-[11.5px] text-neutral-500 dark:text-gray-400">
          Quote request only. Terms, approval and pricing are subject to confirmation.
        </p>
      }
    />
  )
}
