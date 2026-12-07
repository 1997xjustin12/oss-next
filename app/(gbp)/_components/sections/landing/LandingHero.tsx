import Image from "next/image";
import { Check } from "lucide-react";
import { AccentText } from "@/components/shared/AccentText";
import { LandingQuoteForm } from "./LandingQuoteForm";
import { HERO_FORM_ID } from "./landingIds";
import type { GbpLibraryProps } from "@/types/gbp";

type Props = Omit<GbpLibraryProps["landingHero"], "heading" | "subheading" | "badge" | "formHeading"> & {
  /** Already filled in for the page ({city}, {state}, {phone}). */
  heading: string;
  subheading: string;
  badge: string;
  formHeading: string;
  /** The section's id: its form's field ids start with it, so two forms never share one. */
  formId: string;
};

/**
 * The hero as a two-column split (the client's brief, point 2): the photo,
 * badge, headline, bullets and stats on the left, the quote form on the right,
 * visible without scrolling on a desktop. On a phone the form follows the
 * headline. The page's only h1.
 */
export function LandingHero({ badge, heading, subheading, bullets, stats, formHeading, background, formId }: Props) {
  return (
    <section aria-labelledby="lp-hero-title" className="relative isolate px-[5%] py-8 sm:py-12 lg:py-14">
      {background && <Image src={background} alt="" fill preload sizes="100vw" className="-z-20 object-cover" />}
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/55" />

      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,500px)]">
        <div className="flex flex-col gap-5 text-center text-white lg:text-left">
          {badge && <p className="mx-auto w-fit rounded-sm bg-theme-primary px-3 py-1 text-sm font-semibold shadow-lg sm:text-lg lg:mx-0">{badge}</p>}
          <h1 id="lp-hero-title" className="text-3xl leading-tight font-extrabold text-shadow-lg sm:text-5xl xl:text-6xl">
            <AccentText text={heading} accentClassName="text-[#F4BF3C]" />
          </h1>
          {subheading && (
            <p className="text-lg leading-relaxed font-medium text-shadow-lg sm:text-2xl">
              <AccentText text={subheading} accentClassName="text-[#F4BF3C] font-extrabold" />
            </p>
          )}
          {bullets.length > 0 && (
            <ul className="mx-auto flex flex-col gap-2 text-left text-base font-medium sm:text-lg lg:mx-0">
              {bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2 text-shadow-lg">
                  <Check aria-hidden className="mt-1 h-5 w-5 shrink-0 text-[#F4BF3C]" strokeWidth={3} />
                  {bullet}
                </li>
              ))}
            </ul>
          )}
          {stats.length > 0 && (
            <ul className="flex justify-center gap-6 sm:gap-10 lg:justify-start">
              {stats.map((stat) => (
                <li key={stat.figure + stat.label} className="flex items-center gap-2 text-shadow-lg">
                  <span className="text-4xl leading-none font-extrabold sm:text-6xl">
                    {stat.figure}
                    <sup>+</sup>
                  </span>
                  <span className="max-w-[9rem] text-left text-[12px] leading-tight font-medium sm:max-w-[12rem] sm:text-base">{stat.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div id={HERO_FORM_ID} className="scroll-mt-4">
          <LandingQuoteForm idPrefix={formId} heading={formHeading} />
        </div>
      </div>
    </section>
  );
}
