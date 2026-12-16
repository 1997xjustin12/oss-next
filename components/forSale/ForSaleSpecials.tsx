import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AccentText } from '@/components/shared/AccentText'
import type { ForSaleSpecialsProps } from '@/types/forSalePage'

type Props = { section: ForSaleSpecialsProps }

/** `#RRGGBB` at an opacity (0–1), for the glow's gradient. */
function rgba(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/** The four-point star either side of the label. */
function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 shrink-0 fill-(--sp-star) sm:h-8 sm:w-8 lg:h-10 lg:w-10">
      <path d="M12 0c.9 6.6 4.8 10.6 12 12-7.2 1.4-11.1 5.4-12 12-.9-6.6-4.8-10.6-12-12C7.2 10.6 11.1 6.6 12 0z" />
    </svg>
  )
}

/**
 * "Onsite Specials" (2026 redesign, docs/reference/shipping-containers-for-sale-page.md
 * §4.5), in two parts:
 *
 * 1. A photo across the full width with the words on one side, over a soft
 *    round glow (a radial gradient, so they read over the photo): the label
 *    box with a star each side, the heading (capitals; the accent words
 *    italic, on their own line), a line of text and a round button.
 * 2. A plain band under it: a bold line and small print.
 *
 * On a phone the photo sits above the words, which get the glow colour as a
 * plain background. Not the LCP (below the configurator), so the photo loads
 * lazily. Everything from Admin → For-Sale Page.
 */
export function ForSaleSpecials({ section }: Props) {
  const { image, badge, band, cta } = section
  const right = section.textSide === 'right'
  const s = section.glowStrength / 100

  const vars = {
    '--sp-fallback': section.fallbackColor,
    '--sp-glow': section.glowColor,
    '--sp-badge-bg': badge.background,
    '--sp-badge': badge.color,
    '--sp-star': badge.starColor,
    '--sp-heading': section.headingColor,
    '--sp-accent': section.accentColor,
    '--sp-text': section.textColor,
    '--sp-button': section.buttonColor,
    '--sp-button-text': section.buttonTextColor,
    '--sp-band-bg': band.background,
    '--sp-band': band.textColor,
  } as CSSProperties
  const glow = `radial-gradient(closest-side, ${rgba(section.glowColor, s)} 0%, ${rgba(section.glowColor, s * 0.85)} 60%, ${rgba(section.glowColor, 0)} 100%)`
  const button =
    'inline-flex min-h-12 items-center justify-center self-center rounded-full bg-(--sp-button) px-10 py-2.5 text-center text-lg font-bold uppercase text-(--sp-button-text) sm:min-h-14 sm:px-16 sm:text-2xl ' +
    'transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--sp-button)'

  return (
    <section aria-labelledby="for-sale-specials" style={vars}>
      {/* Part one: the photo and the words. */}
      <div className="relative overflow-hidden bg-(--sp-fallback) md:min-h-[420px] lg:min-h-[500px]">
        <div className="relative aspect-2/1 md:absolute md:inset-0 md:aspect-auto">
          {image && (
            <Image
              src={image.src}
              alt={image.alt}
              fill
              sizes="100vw"
              className={`object-cover ${right ? 'object-left' : 'object-right'}`}
            />
          )}
        </div>
        <div className={`relative bg-(--sp-glow) px-[5%] py-8 md:w-3/5 md:bg-transparent md:py-12 lg:w-1/2 ${right ? 'md:ml-auto md:pl-0' : 'md:pr-0'}`}>
          {/* The glow: larger than the words, so its soft edge falls on the photo. */}
          <div aria-hidden="true" className="absolute -inset-x-[15%] -inset-y-[20%] hidden md:block" style={{ background: glow }} />
          <div className="relative flex flex-col gap-4 lg:gap-5">
            {badge.show && (
              <p className="flex items-center justify-center gap-2 bg-(--sp-badge-bg) px-4 py-2 sm:gap-3">
                <Star />
                <span className="font-anton text-3xl uppercase leading-none tracking-wide text-(--sp-badge) sm:text-4xl lg:text-5xl">{badge.text}</span>
                <Star />
              </p>
            )}
            <h2
              id="for-sale-specials"
              className="text-4xl font-black uppercase leading-[0.95] text-(--sp-heading) sm:text-5xl lg:text-[clamp(3rem,5vw,4.5rem)]"
            >
              <AccentText text={section.heading} accentClassName="block italic text-(--sp-accent)" />
            </h2>
            {section.text && <p className="text-base text-(--sp-text) sm:text-lg lg:text-xl">{section.text}</p>}
            {cta.label &&
              (cta.href.startsWith('tel:') ? (
                <a href={cta.href} className={button}>
                  {cta.label}
                </a>
              ) : (
                <Link href={cta.href} className={button}>
                  {cta.label}
                </Link>
              ))}
          </div>
        </div>
      </div>

      {/* Part two: the band. */}
      {band.show && (
        <div className="bg-(--sp-band-bg) px-[5%] py-3 text-center text-(--sp-band) sm:py-4">
          <p className="text-base font-bold leading-snug sm:text-xl">{band.heading}</p>
          {band.note && <p className="mt-1 text-xs opacity-90 sm:text-sm">{band.note}</p>}
        </div>
      )}
    </section>
  )
}
