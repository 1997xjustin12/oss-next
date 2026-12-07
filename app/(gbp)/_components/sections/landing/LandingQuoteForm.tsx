"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Lock, Plus } from "lucide-react";
import { getRecaptchaToken, preloadRecaptcha } from "@/lib/recaptchaClient";
import { identifySalesIqVisitor } from "@/lib/salesIqVisitor";
import { withTrailingSlash } from "@/lib/trailingSlash";
import {
  EMPTY_LANDING_QUOTE,
  LANDING_INTENTS,
  LANDING_QUOTE_FIELDS,
  ZOHO_LANDING_QUOTE,
  splitFullName,
  validateLandingQuote,
  type LandingQuoteErrors,
  type LandingQuoteField,
} from "@/lib/zohoLandingQuote";
import { ZOHO_FORM_HONEYPOT } from "@/lib/zohoWebFields";

const INPUT =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-[15px] text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/15 aria-[invalid=true]:border-theme-primary";
const LABEL = "mb-1 block text-[12px] font-bold uppercase tracking-[.04em] text-neutral-700";
const ERROR = "mt-1 text-[13px] font-semibold text-theme-primary";

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "";
const SEND_FAILED = "We couldn’t send your request just now. Please try again.";

type Props = {
  /** Unique per form on the page: the hero's and the closing one. */
  idPrefix: string;
  /** The form's heading, shown inside the card. */
  heading: string;
  headingLevel?: "h2" | "h3";
};

type Answer = { ok: boolean; error?: string; errors?: LandingQuoteErrors };

/**
 * The streamlined quote form (client brief, point 3): a Buy / Rent /
 * Rent-to-Own toggle (Buy by default), then five fields (full name, phone,
 * email, delivery ZIP, size), with the notes behind a "+ Add delivery or
 * condition notes" toggle. No visible captcha: an invisible reCAPTCHA v3.
 *
 * Sent through /api/zoho-landing-quote to the Zoho form made for this page
 * (lib/zohoLandingQuote.ts), then on to /thank-you/. The Google Ads click id
 * (`?gclid=` on the landing URL) goes with it.
 */
export function LandingQuoteForm({ idPrefix, heading, headingLevel = "h2" }: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(EMPTY_LANDING_QUOTE);
  const [errors, setErrors] = useState<LandingQuoteErrors>({});
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const Heading = headingLevel;
  const id = (name: string) => `${idPrefix}-${name}`;

  function set(key: LandingQuoteField, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  /** Props shared by a field: its value, change handler and error wiring. */
  function field(key: LandingQuoteField) {
    return {
      id: id(key),
      name: key,
      "data-field": key,
      value: values[key],
      "aria-invalid": errors[key] ? true : undefined,
      "aria-describedby": errors[key] ? id(`${key}-error`) : undefined,
      onChange: (event: { target: { value: string } }) => set(key, event.target.value),
    };
  }

  function errorFor(key: LandingQuoteField) {
    return errors[key] ? <p id={id(`${key}-error`)} className={ERROR}>{errors[key]}</p> : null;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setNotice("");
    const found = validateLandingQuote(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      setNotice("Please check the highlighted fields.");
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      return;
    }

    setSending(true);
    const captchaToken = RECAPTCHA_SITE_KEY ? await getRecaptchaToken(RECAPTCHA_SITE_KEY, ZOHO_LANDING_QUOTE.recaptchaAction) : null;
    const honeypot = (formRef.current?.elements.namedItem(ZOHO_FORM_HONEYPOT) as HTMLInputElement | null)?.value ?? "";
    const gclid = new URLSearchParams(window.location.search).get("gclid") ?? "";
    const result = await fetch("/api/zoho-landing-quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, gclid, captchaToken, [ZOHO_FORM_HONEYPOT]: honeypot }),
    })
      .then((res) => res.json() as Promise<Answer>)
      .catch((): Answer => ({ ok: false, error: SEND_FAILED }));

    if (result.ok) {
      const name = splitFullName(values.name);
      if (name) identifySalesIqVisitor(name.first, name.last, values.email.trim());
      router.push(withTrailingSlash(ZOHO_LANDING_QUOTE.thankYouPath));
      return;
    }
    setSending(false);
    if (result.errors) setErrors(result.errors);
    setNotice(result.error ?? SEND_FAILED);
  }

  return (
    <div className="rounded-lg bg-white p-5 shadow-[0_10px_40px_rgba(0,0,0,0.35)] sm:p-7">
      <Heading id={id("title")} className="text-center text-xl font-extrabold leading-tight text-neutral-900 sm:text-2xl">
        {heading}
      </Heading>
      <p className="mt-1 text-center text-sm text-neutral-600">Takes about 10 seconds. No obligation.</p>

      <form
        ref={formRef}
        aria-labelledby={id("title")}
        aria-describedby={id("notice")}
        onSubmit={onSubmit}
        onFocus={() => preloadRecaptcha(RECAPTCHA_SITE_KEY)}
        noValidate
        className="relative mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {/* Off-screen, not display:none: some bots skip hidden inputs. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={id(ZOHO_FORM_HONEYPOT)}>Website</label>
          <input id={id(ZOHO_FORM_HONEYPOT)} name={ZOHO_FORM_HONEYPOT} type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <fieldset className="sm:col-span-2">
          <legend className={LABEL}>{LANDING_QUOTE_FIELDS.intent.label}</legend>
          <div className="grid grid-cols-3 overflow-hidden rounded-md border border-neutral-300">
            {LANDING_INTENTS.map((option) => (
              <label
                key={option.value}
                className={`cursor-pointer px-2 py-2.5 text-center text-sm font-bold transition-colors has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-theme-primary sm:text-[15px] ${
                  values.intent === option.value ? "bg-theme-primary text-white" : "bg-white text-neutral-800 hover:bg-neutral-100"
                } [&:not(:first-child)]:border-l [&:not(:first-child)]:border-neutral-300`}
              >
                <input
                  type="radio"
                  name="intent"
                  value={option.value}
                  checked={values.intent === option.value}
                  onChange={() => set("intent", option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
          {errorFor("intent")}
        </fieldset>

        <div className="sm:col-span-2">
          <label htmlFor={id("name")} className={LABEL}>Full Name</label>
          <input {...field("name")} required autoComplete="name" maxLength={LANDING_QUOTE_FIELDS.name.maxLength} placeholder="John Smith" className={INPUT} />
          {errorFor("name")}
        </div>
        <div>
          <label htmlFor={id("phone")} className={LABEL}>Phone</label>
          <input {...field("phone")} type="tel" required autoComplete="tel" maxLength={LANDING_QUOTE_FIELDS.phone.maxLength} placeholder="(555) 000-0000" className={INPUT} />
          {errorFor("phone")}
        </div>
        <div>
          <label htmlFor={id("email")} className={LABEL}>Email</label>
          <input {...field("email")} type="email" required autoComplete="email" maxLength={LANDING_QUOTE_FIELDS.email.maxLength} placeholder="you@company.com" className={INPUT} />
          {errorFor("email")}
        </div>
        <div>
          <label htmlFor={id("zip")} className={LABEL}>Delivery ZIP</label>
          <input {...field("zip")} required autoComplete="postal-code" inputMode="text" maxLength={LANDING_QUOTE_FIELDS.zip.maxLength} placeholder="90210" className={INPUT} />
          {errorFor("zip")}
        </div>
        <div>
          <label htmlFor={id("size")} className={LABEL}>Container Size</label>
          <select {...field("size")} required className={INPUT}>
            <option value="" disabled>Select a size</option>
            {LANDING_QUOTE_FIELDS.size.options.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
          {errorFor("size")}
        </div>

        <div className="sm:col-span-2">
          {showNotes ? (
            <>
              <label htmlFor={id("notes")} className={LABEL}>Delivery or condition notes (optional)</label>
              {/* Zoho keeps 255 characters of it. */}
              <textarea {...field("notes")} rows={3} maxLength={LANDING_QUOTE_FIELDS.notes.maxLength} placeholder="Anything we should know?" className={INPUT} autoFocus />
              {errorFor("notes")}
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
            disabled={sending}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-theme-primary py-3.5 text-base font-extrabold uppercase tracking-[.04em] text-white transition-colors hover:bg-theme-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary disabled:cursor-not-allowed disabled:opacity-70"
          >
            {sending ? (
              <>
                <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> Sending…
              </>
            ) : (
              <>
                Get My Free Quote <ArrowRight aria-hidden className="h-4 w-4" />
              </>
            )}
          </button>
          <p className="mt-2 text-center text-[12px] text-neutral-500">
            <Lock aria-hidden className="inline h-3 w-3 align-[-0.125em]" /> Your information is secure and never shared. No spam, ever.
          </p>
          <p id={id("notice")} role="status" className="mt-2 text-center text-sm font-semibold text-theme-primary empty:hidden">
            {notice}
          </p>
        </div>
      </form>
    </div>
  );
}
