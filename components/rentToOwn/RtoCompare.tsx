'use client'

import { useMemo, type CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AccentText } from '@/components/shared/AccentText'
import { ROUTES } from '@/config/routes'
import { useConfiguratorProducts, type ConfiguratorData } from '@/hooks/useConfiguratorProducts'
import { useStoredZip } from '@/hooks/useStoredZip'
import { formatMoney } from '@/lib/formatters'
import { withTrailingSlash } from '@/lib/trailingSlash'
import type { ConfiguratorProduct } from '@/lib/configurator'
import type { RtoCompareCard, RtoCompareProps } from '@/types/rtoPage'

type Props = {
  compare: RtoCompareProps
  /** The generic listing's rent-to-own products (prices and photos before a ZIP); null if that failed. */
  initial: ConfiguratorData | null
}

type Condition = 'new' | 'used'

/** The cheapest product in a condition: its price is the card's "From", its photo the default one. */
function cheapest(products: readonly ConfiguratorProduct[], condition: Condition): ConfiguratorProduct | null {
  let best: ConfiguratorProduct | null = null
  for (const p of products) if (p.specs.condition === condition && p.price > 0 && (!best || p.price < best.price)) best = p
  return best
}

/**
 * "Compare New Vs. Used Rent-To-Own Containers" (2026 redesign,
 * docs/reference/rent-to-own-financing-page.md §4.9): two cards, each a photo
 * with its label, the points, a live "From $X /mo" and a button to the
 * rent-to-own listing in that condition; a "Read more" link under them.
 *
 * Prices follow the visitor's depot like the configurator and the table
 * (useConfiguratorProducts, one shared request); before a ZIP they are the
 * generic listing's, as everywhere on the page. Words, photos and colours
 * from Admin → Rent-To-Own Page.
 */
export function RtoCompare({ compare, initial }: Props) {
  const stored = useStoredZip()
  const { products, loading } = useConfiguratorProducts('rto', initial)
  const best = useMemo(() => ({ new: cheapest(products, 'new'), used: cheapest(products, 'used') }), [products])

  function listingHref(condition: Condition) {
    const params = new URLSearchParams({ ptype: 'rto', condition: condition === 'new' ? 'New' : 'Used' })
    if (stored.depot) {
      params.set('location', stored.depot)
      if (stored.postcode) params.set('zipcode', stored.postcode)
    }
    return withTrailingSlash(`${ROUTES.PLP}?${params}`)
  }

  const vars = { '--rto-accent': compare.accentColor } as CSSProperties
  const cards: [Condition, RtoCompareCard][] = [
    ['new', compare.newCard],
    ['used', compare.usedCard],
  ]

  return (
    <section aria-labelledby="rto-compare" style={vars} className="bg-white px-[5%] py-12 sm:py-16 dark:bg-neutral-950">
      <h2 id="rto-compare" className="text-center text-2xl font-bold leading-tight text-[#333333] sm:text-[28px] dark:text-white">
        <AccentText text={compare.heading} accentClassName="text-(--rto-accent)" />
      </h2>

      <div className="mx-auto mt-8 grid max-w-6xl gap-6 md:grid-cols-2 lg:gap-12">
        {cards.map(([condition, card]) => {
          const product = best[condition]
          const photo = card.image ?? (product?.images[0] ? { src: product.images[0], alt: '' } : null)
          const titleId = `rto-compare-${condition}`
          return (
            <article
              key={condition}
              aria-labelledby={titleId}
              className="flex flex-col border border-neutral-400 bg-white p-5 sm:p-9 dark:border-neutral-700 dark:bg-neutral-900"
            >
              <div className="relative aspect-3/2 overflow-hidden bg-white">
                {photo && (
                  <Image
                    src={photo.src}
                    // The title names the card; a picked photo's own description is kept.
                    alt={card.image ? card.image.alt : ''}
                    fill
                    sizes="(min-width: 1280px) 520px, (min-width: 768px) 42vw, 90vw"
                    // Whole, not cropped: the default photos are cut-outs on white; a 3:2 photo fills the frame.
                    className="object-contain"
                  />
                )}
                {card.badge && (
                  <span
                    style={{ backgroundColor: card.badgeColor }}
                    className="absolute left-[7%] top-[5%] px-8 py-1 text-base font-bold tracking-wide text-white sm:text-lg"
                  >
                    {card.badge}
                  </span>
                )}
              </div>

              <h3 id={titleId} className="mt-6 text-base font-bold sm:text-lg text-theme-dark dark:text-white">
                {card.title}
              </h3>
              {card.subtitle && <p className="mt-1 text-sm text-theme-mid dark:text-neutral-400">{card.subtitle}</p>}

              <ul className="mt-4 space-y-3.5 border-t border-neutral-200 pt-5 text-[15px] leading-snug text-theme-mid dark:border-neutral-700 dark:text-neutral-300">
                {card.points.map((point, i) => (
                  <li key={`${point.title}-${i}`}>
                    {point.title && <strong className="font-semibold text-theme-dark dark:text-white">{point.title}</strong>}
                    {point.title && point.body && ' — '}
                    <AccentText text={point.body} accentClassName="font-bold text-theme-dark dark:text-white" />
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                <p aria-live="polite" className={`text-lg font-bold text-theme-dark transition-opacity dark:text-white ${loading ? 'opacity-60' : ''}`}>
                  {product && (
                    <>
                      From <span className="text-2xl text-(--rto-accent) sm:text-[26px]">{formatMoney(product.price)}</span> /mo
                    </>
                  )}
                </p>
                <Link
                  href={listingHref(condition)}
                  style={{ backgroundColor: compare.buttonColor, color: compare.buttonTextColor }}
                  className="inline-flex min-h-11 items-center px-5 text-base font-semibold transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-dark"
                >
                  {card.buttonLabel}
                </Link>
              </div>
            </article>
          )
        })}
      </div>

      {compare.readMore.label && (
        <p className="mt-8 text-center">
          <Link
            href={compare.readMore.href}
            className="text-base font-bold text-theme-dark underline underline-offset-2 hover:text-(--rto-accent) dark:text-white"
          >
            {compare.readMore.label} <span aria-hidden>→</span>
          </Link>
        </p>
      )}
    </section>
  )
}
