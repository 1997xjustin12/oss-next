import Link from 'next/link'
import { Phone } from 'lucide-react'
import type { RentalOfferProps } from '@/types/rentalPage'

type Props = { offer: RentalOfferProps }

/**
 * The yellow offer banner under the configurator (2026 redesign,
 * docs/reference/shipping-container-rental-page.md §4.5): a big heading and a
 * line under it at the left, a button at the right (the sales line by default,
 * with a phone icon). Stacked on a phone.
 *
 * Inside the page's gutter on a white band, as the rent-to-own page's offer
 * box. Text, link and colours from Admin → Rental Page.
 */
export function RentalOffer({ offer }: Props) {
  const { cta } = offer
  const isPhone = cta.href.startsWith('tel:')
  const className =
    'inline-flex min-h-12 items-center justify-center gap-3 rounded-[2px] px-8 py-2 text-center text-xl font-medium transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current sm:text-2xl'
  const style = { backgroundColor: offer.buttonColor, color: offer.buttonTextColor }
  const label = (
    <>
      {isPhone && <Phone aria-hidden className="h-6 w-6 fill-current" strokeWidth={0} />}
      {cta.label}
    </>
  )

  return (
    <section aria-labelledby="rental-offer" className="bg-white px-[5%] py-8 sm:py-10 dark:bg-neutral-950">
      <div
        style={{ backgroundColor: offer.background, color: offer.textColor }}
        className="flex flex-col gap-6 px-6 py-8 sm:px-10 md:flex-row md:items-center md:justify-between md:gap-10 md:py-9"
      >
        <div>
          <h2 id="rental-offer" className="text-3xl font-bold leading-tight sm:text-4xl">
            {offer.heading}
          </h2>
          {offer.subheading && <p className="mt-1 text-base font-bold sm:text-lg">{offer.subheading}</p>}
        </div>
        <div className="shrink-0">
          {isPhone ? (
            <a href={cta.href} style={style} className={className}>
              {label}
            </a>
          ) : (
            <Link href={cta.href} style={style} className={className}>
              {label}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
