import Image from "next/image";
import { Check } from "lucide-react";
import { AccentText } from "@/components/shared/AccentText";
import { LandingQuoteForm } from "./LandingQuoteForm";
import { HERO_FORM_ID } from "./landingPhone";

type Props = { h1: string; h2: string; formHeading: string; bullets: readonly string[] };

const STATS = [
  { figure: "70", label: "Hubs strategically located" },
  { figure: "85%", label: "Of the U.S. & Canada population in our delivery network" },
] as const;

/**
 * The hero as a two-column split (client brief, point 2): homepage version 1's
 * photo, headline and stats on the left, the quote form on the right, visible
 * without scrolling on a desktop. The Buy / Rent / Rent-To-Own buttons are
 * gone; the form's toggle replaces them. On a phone the form follows the
 * headline.
 */
export function LandingHero({ h1, h2, formHeading, bullets }: Props) {
  return (
    <section aria-labelledby="lp-hero-title" className="relative isolate px-[5%] py-8 sm:py-12 lg:py-14">
      <Image
        src="/images/home-banners/hero-image.webp"
        alt=""
        fill
        preload
        sizes="100vw"
        className="-z-20 object-cover"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/55" />

      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,500px)]">
        <div className="flex flex-col gap-5 text-center text-white lg:text-left">
          <p className="mx-auto w-fit rounded-sm bg-theme-primary px-3 py-1 text-sm font-semibold shadow-lg sm:text-lg lg:mx-0">
            America&apos;s #1 Container Wholesaler &middot; Since 2002
          </p>
          <h1 id="lp-hero-title" className="text-3xl font-extrabold leading-tight text-shadow-lg sm:text-5xl xl:text-6xl">
            {h1}
          </h1>
          <p className="text-lg font-medium leading-relaxed text-shadow-lg sm:text-2xl">
            <AccentText text={h2} accentClassName="text-[#F4BF3C] font-extrabold" />
          </p>
          <ul className="mx-auto flex flex-col gap-2 text-left text-base font-medium sm:text-lg lg:mx-0">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex items-start gap-2 text-shadow-lg">
                <Check aria-hidden className="mt-1 h-5 w-5 shrink-0 text-[#F4BF3C]" strokeWidth={3} />
                {bullet}
              </li>
            ))}
          </ul>
          <ul className="flex justify-center gap-6 sm:gap-10 lg:justify-start">
            {STATS.map((stat) => (
              <li key={stat.figure} className="flex items-center gap-2 text-shadow-lg">
                <span className="text-4xl font-extrabold leading-none sm:text-6xl">
                  {stat.figure}
                  <sup>+</sup>
                </span>
                <span className="max-w-[9rem] text-left text-[12px] font-medium leading-tight sm:max-w-[12rem] sm:text-base">{stat.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div id={HERO_FORM_ID} className="scroll-mt-4">
          <LandingQuoteForm idPrefix="hero" heading={formHeading} />
        </div>
      </div>
    </section>
  );
}
