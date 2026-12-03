import Image from 'next/image'
import { CityQuoteForm } from '@/components/allCity/CityQuoteForm'
import { GoogleReviewsBadge } from '@/components/shared/GoogleReviewsBadge'
import { TemplateRichText } from '@/components/shared/TemplateRichText'
import type { AllCityHeroText, AllCityQuoteCardText } from '@/types/allCity'

type Props = {
  /** The hero's wording, filled (the template's `sections.hero`). */
  text: AllCityHeroText
  /** The port photo (the template's media.heroBackground), the page's LCP image. */
  background: string
}

const ACCENT = 'text-amber-300'

/**
 * The /all-city/ hero (the 2026-11-18 design): the Google rating, the red
 * label, the page's h1 (its own SEO heading, the city part in amber), a line
 * on buying, renting and delivery, the free-quote card, and the figures
 * underneath. A Server Component; only the card's form needs script. Without
 * the card (`quote.show`) the text takes the full width.
 */
export function CityHero({ text, background }: Props) {
  return (
    <section aria-labelledby="city-hero-title" className="relative isolate overflow-hidden bg-[#0f3a59] px-[5%] py-8 sm:py-10 lg:py-12">
      <Image src={background} alt="" fill preload fetchPriority="high" sizes="100vw" className="-z-20 object-cover" />
      {/* Darker on a phone, where the text runs over the busiest part of the photo. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[#0b2b44]/80 lg:bg-[#0b2b44]/60 dark:bg-[#06192a]/85" />

      <div
        className={
          text.quote.show ? 'grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:items-center lg:gap-12 xl:gap-20' : undefined
        }
      >
        <div>
          <GoogleReviewsBadge tone="onDark" showRating size="sm" />
          {text.badge.trim() && (
            <p className="mt-4 inline-block bg-theme-primary px-4 py-1.5 text-sm text-white sm:text-lg">
              <TemplateRichText text={text.badge} accentClassName="font-bold" />
            </p>
          )}
          <h1
            id="city-hero-title"
            className="mt-4 text-[32px] leading-[1.08] font-extrabold text-balance text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.35)] sm:text-5xl xl:text-6xl"
          >
            <TemplateRichText text={text.heading} accentClassName={ACCENT} />
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-snug text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.35)] sm:text-[22px]">
            <TemplateRichText text={text.body} accentClassName={ACCENT} linkClassName="font-semibold underline underline-offset-2" />
          </p>
        </div>

        {text.quote.show && <QuoteCard text={text.quote} />}
      </div>

      {text.stats.length > 0 && (
        <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] sm:gap-4 lg:mt-10 lg:gap-6">
          {text.stats.map((stat, i) => (
            <li key={i} className="rounded-sm bg-[#0f3a59]/90 px-5 py-4 text-white shadow-lg sm:px-6 sm:py-5 dark:bg-[#0b2b44]/95 dark:ring-1 dark:ring-white/10">
              <p className="text-4xl leading-none font-extrabold sm:text-5xl">
                <TemplateRichText text={stat.value} accentClassName={ACCENT} />
              </p>
              <p className="mt-2 text-sm text-white/90 sm:text-base">
                <TemplateRichText text={stat.label} accentClassName={ACCENT} />
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** "Get your free quote": the card; its form is the only client code here. */
function QuoteCard({ text }: { text: AllCityQuoteCardText }) {
  return (
    <div className="rounded-lg bg-white p-5 text-neutral-900 shadow-xl sm:p-6 dark:bg-neutral-900 dark:text-white dark:ring-1 dark:ring-white/10">
      <h2 className="text-2xl font-bold">{text.heading}</h2>
      <p className="mt-1 text-[15px] text-neutral-700 dark:text-neutral-300">{text.subheading}</p>
      <CityQuoteForm text={text} />
    </div>
  )
}
