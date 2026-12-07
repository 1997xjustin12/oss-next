import { Check } from "lucide-react";
import { CallButton } from "./CallButton";
import { LandingQuoteForm } from "./LandingQuoteForm";
import type { LandingPhone } from "./landingPhone";

/**
 * The closing repeat of the quote form and the phone call (client brief,
 * point 5), in the homepage's red quote band.
 */
export function ClosingQuote({ heading, points, phone }: { heading: string; points: readonly string[]; phone: LandingPhone }) {
  return (
    <section aria-labelledby="lp-closing-title" className="bg-theme-primary px-[5%] py-12 sm:py-16">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:gap-12">
        <div className="flex flex-col gap-5 text-center text-white lg:text-left">
          <h2 id="lp-closing-title" className="text-3xl font-bold leading-[1.1] tracking-[-0.02em] sm:text-[42px]">
            {heading}
          </h2>
          <ul className="mx-auto flex flex-col gap-2.5 text-left lg:mx-0">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-2.5 text-[15px] font-medium text-white/90">
                <span className="flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full bg-white/20">
                  <Check aria-hidden className="h-3 w-3" />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <p className="text-lg font-semibold">Prefer to talk? A container specialist answers right away.</p>
          <CallButton phone={phone} className="mx-auto w-fit bg-white !text-theme-primary hover:!bg-neutral-100 lg:mx-0" />
        </div>
        <LandingQuoteForm idPrefix="closing" heading="Get Your Free Quote" headingLevel="h3" />
      </div>
    </section>
  );
}
