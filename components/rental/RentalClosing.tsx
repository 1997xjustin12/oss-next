import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AccentText } from '@/components/shared/AccentText'
import type { RentalClosingProps } from '@/types/rentalPage'

type Props = { section: RentalClosingProps }

/**
 * The closing banner at the end of the rental page (2026 redesign,
 * docs/reference/shipping-container-rental-page.md §4.15): a heading and a
 * button centred on a light band, and a cut-out photo pinned to the bottom-left
 * corner of the band's content (absolute, left 0, bottom 0), standing up out
 * of the band. The white strip above the band leaves it room.
 *
 * From 768 px only: on a phone the photo would cover the centred words, so
 * the band shows the heading and button alone. Everything from Admin → Rental Page.
 */
export function RentalClosing({ section }: Props) {
  const { image, cta } = section
  const vars = {
    '--cl-bg': section.background,
    '--cl-heading': section.headingColor,
    '--cl-button': section.buttonColor,
    '--cl-button-text': section.buttonTextColor,
  } as CSSProperties
  const button =
    'inline-flex min-h-11 items-center justify-center rounded-[2px] bg-(--cl-button) px-10 py-2 text-center text-base font-bold text-(--cl-button-text) ' +
    'transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--cl-button)'

  return (
    <section aria-labelledby="rental-closing" style={vars} className="bg-white pt-10 sm:pt-12 dark:bg-neutral-950">
      <div className="bg-(--cl-bg) px-[5%] dark:bg-neutral-900">
        <div className={`relative py-8 sm:py-9 ${image ? 'md:min-h-36 md:pl-48 lg:pl-0' : ''}`}>
          {image && (
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width ?? 600}
              height={image.height ?? 600}
              sizes="240px"
              // Taller than the band by the white strip above it: the photo stands up out of the band.
              style={{ height: 'calc(100% + 2.5rem)', width: 'auto' }}
              className="pointer-events-none absolute bottom-0 left-0 hidden max-w-60 object-contain object-left-bottom md:block"
            />
          )}
          <div className="relative flex flex-col items-center gap-4 text-center">
            <h2 id="rental-closing" className="text-xl font-bold leading-snug text-(--cl-heading) sm:text-2xl dark:text-white">
              <AccentText text={section.heading} accentClassName="text-(--cl-button) dark:text-red-400" />
            </h2>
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
    </section>
  )
}
