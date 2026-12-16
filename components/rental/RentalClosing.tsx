import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AccentText } from '@/components/shared/AccentText'
import type { RentalClosingProps } from '@/types/rentalPage'

type Props = { section: RentalClosingProps }

/**
 * The band's height (px), from 1024 px and from 768 px: exactly its padding,
 * a one-line heading, the gap and the button (24 + 32 + 16 + 44 + 24), so it
 * doesn't grow and the photo, taller, stands the same amount above it. A
 * heading long enough to wrap makes the band taller and the photo rise less.
 */
const BAND = { desktop: 140, tablet: 140 } as const
/** The widest the photo may be (px): a wide cut-out is scaled into it rather than running under the words. */
const MAX_WIDTH = { desktop: 320, tablet: 240 } as const
/** Space between the photo and the words (px). */
const GAP = 16

/**
 * The closing banner at the end of the rental page (2026 redesign,
 * docs/reference/shipping-container-rental-page.md §4.15): a heading and a
 * button centred on a light band, and a cut-out photo pinned to the bottom-left
 * corner of the band's content (absolute, left 0, bottom 0), standing up out
 * of the band.
 *
 * Sizes are fixed, so the result is the same whatever the words do: the photo
 * has the height set in the admin (desktop / tablet) and the width that
 * follows from it; the band has a fixed height; the white strip above the band
 * is exactly as tall as the part of the photo above it. The words keep clear
 * of the photo: on its right below 1280 px (so the heading stays on one line),
 * and on both sides from 1280 px, so they are centred on the page as in the design.
 *
 * From 768 px only: on a phone the photo would cover the centred words, so the
 * band shows the heading and button alone. Everything from Admin → Rental Page.
 */
export function RentalClosing({ section }: Props) {
  const { image, cta, imageHeight } = section
  const ratio = image?.width && image.height ? image.width / image.height : 1
  const size = (device: 'desktop' | 'tablet') => {
    const width = Math.min(MAX_WIDTH[device], Math.round(imageHeight[device] * ratio))
    // A photo scaled down to fit the width is shorter than set: it stands that much less above the band.
    const height = Math.round(width / ratio)
    return { width, height, lift: Math.max(0, height - BAND[device]) }
  }
  const desktop = size('desktop')
  const tablet = size('tablet')

  const vars = {
    '--cl-bg': section.background,
    '--cl-heading': section.headingColor,
    '--cl-button': section.buttonColor,
    '--cl-button-text': section.buttonTextColor,
    '--cl-band-d': `${BAND.desktop}px`,
    '--cl-band-t': `${BAND.tablet}px`,
    '--cl-w-d': `${desktop.width}px`,
    '--cl-w-t': `${tablet.width}px`,
    '--cl-h-d': `${desktop.height}px`,
    '--cl-h-t': `${tablet.height}px`,
    '--cl-clear-d': `${desktop.width + GAP}px`,
    '--cl-clear-t': `${tablet.width + GAP}px`,
    '--cl-lift-d': `${desktop.lift}px`,
    '--cl-lift-t': `${tablet.lift}px`,
  } as CSSProperties
  const button =
    'inline-flex min-h-11 items-center justify-center rounded-[2px] bg-(--cl-button) px-10 py-2 text-center text-base font-bold text-(--cl-button-text) ' +
    'transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--cl-button)'

  return (
    <section
      aria-labelledby="rental-closing"
      style={vars}
      className={`bg-white pt-6 dark:bg-neutral-950 ${image ? 'md:pt-(--cl-lift-t) lg:pt-(--cl-lift-d)' : ''}`}
    >
      <div className="bg-(--cl-bg) px-[5%] dark:bg-neutral-900">
        <div className="relative flex min-h-(--cl-band-t) items-center py-6 lg:min-h-(--cl-band-d)">
          {image && (
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width ?? 600}
              height={image.height ?? 600}
              sizes={`${MAX_WIDTH.desktop}px`}
              className="pointer-events-none absolute bottom-0 left-0 hidden h-(--cl-h-t) w-(--cl-w-t) max-w-none object-contain object-left-bottom md:block lg:h-(--cl-h-d) lg:w-(--cl-w-d)"
            />
          )}
          <div className={`flex w-full flex-col items-center gap-4 text-center ${image ? 'md:pl-(--cl-clear-t) lg:pl-(--cl-clear-d) xl:pr-(--cl-clear-d)' : ''}`}>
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
