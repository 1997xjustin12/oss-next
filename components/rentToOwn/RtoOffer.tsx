import Link from 'next/link'
import { AccentText } from '@/components/shared/AccentText'
import type { RtoOfferProps } from '@/types/rtoPage'

type Props = { offer: RtoOfferProps }

/**
 * The yellow offer box under the configurator (2026 redesign,
 * docs/reference/rent-to-own-financing-page.md §4.5): heading and small print,
 * check-marked points, and a button (by default up to the configurator, where
 * approval starts). Three columns on a wide screen, stacked below that.
 *
 * Inside the page's gutter on a white band, as in the design. Text and colours
 * from Admin → Rent-To-Own Page.
 */
export function RtoOffer({ offer }: Props) {
  const { cta } = offer
  const button = (
    <span
      style={{ backgroundColor: offer.buttonColor, color: offer.buttonTextColor }}
      className="inline-flex min-h-12 items-center justify-center rounded-[2px] px-7 py-2 text-center text-base font-semibold transition-opacity hover:opacity-90 sm:text-lg"
    >
      {cta.label}
    </span>
  )
  const focus = 'rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-dark'

  return (
    <section aria-labelledby="rto-offer" className="bg-white px-[5%] py-8 sm:py-10 dark:bg-neutral-950">
      <div
        style={{ backgroundColor: offer.background, color: offer.textColor }}
        className="grid gap-6 px-6 py-7 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-10 lg:px-7 lg:py-8"
      >
        <div>
          <h2 id="rto-offer" className="text-2xl font-extrabold leading-tight sm:text-[28px]">
            {offer.heading}
          </h2>
          {offer.footnote && <p className="mt-3 text-[11px] leading-snug">{offer.footnote}</p>}
        </div>

        <ul className="space-y-4">
          {offer.points.map((point, i) => (
            <li key={`${point}-${i}`} className="flex items-start gap-4 text-[15px] leading-snug">
              <svg aria-hidden viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0">
                <circle cx="12" cy="12" r="12" fill={offer.iconColor} />
                <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke={offer.background} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>
                <AccentText text={point} accentClassName="font-bold underline underline-offset-2" />
              </span>
            </li>
          ))}
        </ul>

        <div className="lg:justify-self-end">
          {cta.href.startsWith('tel:') ? (
            <a href={cta.href} className={`inline-block ${focus}`}>
              {button}
            </a>
          ) : (
            <Link href={cta.href} className={`inline-block ${focus}`}>
              {button}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
