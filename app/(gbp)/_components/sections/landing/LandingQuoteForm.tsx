"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Lock, Plus } from "lucide-react";
import { QUOTE_REQUEST_FIELDS } from "@/lib/zohoQuoteRequest";

const INPUT =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-[15px] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/15";
const LABEL = "mb-1 block text-[12px] font-bold uppercase tracking-[.04em] text-neutral-700";

const INTENTS = ["Buy", "Rent", "Rent-to-Own"] as const;
const SIZES = QUOTE_REQUEST_FIELDS.size.options;

type Props = {
  /** Unique per form on the page: the hero's and the closing one. */
  idPrefix: string;
  /** The form's heading, shown inside the card. */
  heading: string;
  headingLevel?: "h2" | "h3";
};

/**
 * The streamlined quote form (client brief, point 3): a Buy / Rent /
 * Rent-to-Own toggle (Buy by default), then five fields (full name, phone,
 * email, delivery ZIP, size), with the notes behind a "+ Add delivery or
 * condition notes" toggle. No visible captcha: the real one is meant to be
 * invisible (Cloudflare Turnstile or reCAPTCHA v3).
 *
 * NOT CONNECTED YET: it waits for the new Zoho form the admin is creating
 * (docs/reference/get-os-new-template.md, A4). Submitting checks the fields and
 * says nothing was sent, so it can never create a lead. Until it is connected,
 * no live page should use a template with this form.
 */
export function LandingQuoteForm({ idPrefix, heading, headingLevel = "h2" }: Props) {
  const [intent, setIntent] = useState<(typeof INTENTS)[number]>("Buy");
  const [showNotes, setShowNotes] = useState(false);
  const [sent, setSent] = useState(false);
  const Heading = headingLevel;
  const id = (name: string) => `${idPrefix}-${name}`;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <div className="rounded-lg bg-white p-5 shadow-[0_10px_40px_rgba(0,0,0,0.35)] sm:p-7">
      <Heading id={id("title")} className="text-center text-xl font-extrabold leading-tight text-neutral-900 sm:text-2xl">
        {heading}
      </Heading>
      <p className="mt-1 text-center text-sm text-neutral-600">Takes about 10 seconds. No obligation.</p>

      <form aria-labelledby={id("title")} onSubmit={onSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <fieldset className="sm:col-span-2">
          <legend className={LABEL}>I want to</legend>
          <div className="grid grid-cols-3 overflow-hidden rounded-md border border-neutral-300">
            {INTENTS.map((option) => (
              <label
                key={option}
                className={`cursor-pointer px-2 py-2.5 text-center text-sm font-bold transition-colors has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-theme-primary sm:text-[15px] ${
                  intent === option ? "bg-theme-primary text-white" : "bg-white text-neutral-800 hover:bg-neutral-100"
                } [&:not(:first-child)]:border-l [&:not(:first-child)]:border-neutral-300`}
              >
                <input
                  type="radio"
                  name="intent"
                  value={option}
                  checked={intent === option}
                  onChange={() => setIntent(option)}
                  className="sr-only"
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="sm:col-span-2">
          <label htmlFor={id("name")} className={LABEL}>Full Name</label>
          <input id={id("name")} name="name" required autoComplete="name" maxLength={120} placeholder="John Smith" className={INPUT} />
        </div>
        <div>
          <label htmlFor={id("phone")} className={LABEL}>Phone</label>
          <input id={id("phone")} name="phone" type="tel" required autoComplete="tel" maxLength={50} placeholder="(555) 000-0000" className={INPUT} />
        </div>
        <div>
          <label htmlFor={id("email")} className={LABEL}>Email</label>
          <input id={id("email")} name="email" type="email" required autoComplete="email" maxLength={100} placeholder="you@company.com" className={INPUT} />
        </div>
        <div>
          <label htmlFor={id("zip")} className={LABEL}>Delivery ZIP</label>
          <input id={id("zip")} name="zip" required autoComplete="postal-code" inputMode="text" maxLength={10} placeholder="90210" className={INPUT} />
        </div>
        <div>
          <label htmlFor={id("size")} className={LABEL}>Container Size</label>
          <select id={id("size")} name="size" required defaultValue="" className={INPUT}>
            <option value="" disabled>Select a size</option>
            {SIZES.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          {showNotes ? (
            <>
              <label htmlFor={id("notes")} className={LABEL}>Delivery or condition notes (optional)</label>
              <textarea id={id("notes")} name="notes" rows={3} maxLength={1000} placeholder="Anything we should know?" className={INPUT} />
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowNotes(true)}
              className="inline-flex items-center gap-1 text-sm font-bold text-theme-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary"
            >
              <Plus aria-hidden className="h-4 w-4" /> Add delivery or condition notes
            </button>
          )}
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-md bg-theme-primary py-3.5 text-base font-extrabold uppercase tracking-[.04em] text-white transition-colors hover:bg-theme-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary"
          >
            Get My Free Quote <ArrowRight aria-hidden className="h-4 w-4" />
          </button>
          <p className="mt-2 text-center text-[12px] text-neutral-500">
            <Lock aria-hidden className="inline h-3 w-3 align-[-0.125em]" /> Your information is secure and never shared. No spam, ever.
          </p>
          <p role="status" className="mt-2 text-center text-sm font-semibold text-amber-700 empty:hidden">
            {sent ? `Not connected yet: nothing was sent (${intent}). Please call us instead.` : ""}
          </p>
        </div>
      </form>
    </div>
  );
}
