"use client";

import { ArrowRight, Lock } from "lucide-react";
import { QUOTE_INPUT_CLS, QUOTE_LABEL_CLS, QUOTE_SUBMIT_CLS } from "@/components/shared/quoteFormClasses";
import { ZohoPricingForm, type ZohoPricingFormClasses } from "@/components/shared/ZohoPricingForm";

/** Half width beside its neighbour from `sm` up; the rest take the row. */
const HALF_WIDTH = new Set(["First Name", "Last Name", "Phone", "Email", "CONTACTCF7", "CONTACTCF23"]);

/** The homepage's red-section look (components/shared/QuoteForm.tsx), a little tighter to fit beside the headline. */
const CLASSES: ZohoPricingFormClasses = {
  form: "grid grid-cols-1 gap-[10px] sm:grid-cols-2",
  fieldWrap: (name) => `flex flex-col gap-1 ${HALF_WIDTH.has(name) ? "" : "sm:col-span-2"}`,
  label: QUOTE_LABEL_CLS,
  required: "text-theme-primary",
  field: QUOTE_INPUT_CLS,
  captchaWrap: "flex flex-col gap-1 sm:col-span-2",
  captchaInput: `${QUOTE_INPUT_CLS} max-w-[160px]`,
  captchaImage: "h-[44px] w-auto rounded-[4px] border border-theme-border bg-white",
  reload: "inline-flex items-center gap-1 text-[13px] font-bold text-theme-primary hover:underline",
  actions: "sm:col-span-2 mt-[2px]",
  submit: QUOTE_SUBMIT_CLS,
};

type Props = {
  heading: string;
  headingLevel?: "h2" | "h3";
};

/**
 * The quote form on the landing page: the same Zoho CRM pricing form as the
 * homepage's red section and the GBP pages (components/shared/ZohoPricingForm.tsx),
 * so a lead lands in Zoho with every field Zoho has (user's decision,
 * 2026-12-07), in a white card. It posts to Zoho for real.
 */
export function LandingZohoForm({ heading, headingLevel = "h2" }: Props) {
  const Heading = headingLevel;
  return (
    <div className="rounded-lg bg-white p-5 shadow-[0_10px_40px_rgba(0,0,0,0.35)] sm:p-6">
      <Heading className="mb-4 text-center text-xl font-extrabold leading-tight text-neutral-900 sm:text-2xl">{heading}</Heading>
      <ZohoPricingForm
        classes={CLASSES}
        labels={{ Phone: "Phone Number", Email: "Email Address", CONTACTCF7: "Delivery ZIP Code" }}
        placeholders={{
          "First Name": "John",
          "Last Name": "Smith",
          Phone: "(888) 000-0000",
          Email: "you@company.com",
          CONTACTCF7: "90210",
          CONTACTCF23: "Select a size",
          CONTACTCF30: "Delivery or condition notes (optional)",
          enterdigest: "Type the code",
        }}
        submitLabel={<>Get My Free Quote <ArrowRight className="inline h-4 w-4 align-[-0.125em]" aria-hidden /></>}
        footnote={
          <p className="mt-[9px] text-center text-[11.5px] text-theme-muted">
            <Lock className="inline h-3 w-3 align-[-0.125em]" aria-hidden /> Your information is secure and never shared. No spam, ever.
          </p>
        }
      />
    </div>
  );
}
