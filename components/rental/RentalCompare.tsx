'use client'

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import { AccentText } from '@/components/shared/AccentText'
import { fetchConfiguratorProducts } from '@/hooks/useConfiguratorProducts'
import { useStoredZip } from '@/hooks/useStoredZip'
import { formatMoney } from '@/lib/formatters'
import { CONTACT_NUMBER, telHref } from '@/lib/helpers'
import { COMPARE_TERM, comparePrices, type CompareOffer } from '@/lib/rentalCompare'
import type { RentalCompareColumn, RentalCompareProps } from '@/types/rentalPage'

type Props = {
  compare: RentalCompareProps
  /** The cheapest depot's prices, found on the server (null: the search failed). */
  initial: CompareOffer | null
}

type Key = 'rent' | 'buy' | 'rto'
const KEYS: readonly Key[] = ['rent', 'buy', 'rto']
/** The rent and rent-to-own columns are shaded, as in the design. */
const SHADED: Record<Key, boolean> = { rent: true, buy: false, rto: true }

/**
 * Rent vs. buy vs. rent-to-own (2026 redesign,
 * docs/reference/shipping-container-rental-page.md §4.8): a used 20 ft WWT,
 * three ways to pay, priced at one depot.
 *
 * Whose prices: the visitor's depot (`zipcode_depot`, through useStoredZip, so
 * a ZIP saved anywhere on the page reprices it) once the browser has read it;
 * without one, the cheapest depot's, rendered on the server. While a visitor's
 * depot loads, placeholders: never the cheapest depot's price to someone who
 * has their own. The rental request is shared with the configurator above.
 *
 * A table from 768 px; on a phone, one card per way to pay (the same words).
 */
export function RentalCompare({ compare, initial }: Props) {
  const stored = useStoredZip()
  const depot = stored.resolved && stored.depot ? stored.depot : null
  const [own, setOwn] = useState<CompareOffer | null>(null)
  const [failedFor, setFailedFor] = useState<string | null>(null)

  useEffect(() => {
    if (!depot) return
    let superseded = false
    Promise.all([fetchConfiguratorProducts(depot, 'rental'), fetchConfiguratorProducts(depot, 'buy'), fetchConfiguratorProducts(depot, 'rto')])
      .then(([rental, buy, rto]) => {
        if (!superseded) setOwn({ location: depot, prices: comparePrices({ rental, buy, rto }) })
      })
      .catch(() => {
        if (!superseded) setFailedFor(depot)
      })
    return () => {
      superseded = true
    }
  }, [depot])

  // A failed fetch for the visitor's depot falls back to the cheapest depot's, with its name in the footnote.
  const offer = depot && failedFor !== depot ? (own?.location === depot ? own : null) : initial
  const loading = !!depot && failedFor !== depot && own?.location !== depot
  const vars = { '--cmp-accent': compare.accentColor, '--cmp-shade': compare.shadeColor } as CSSProperties

  const price = (key: Key): ReactNode => {
    if (loading) return <span aria-hidden className="inline-block h-5 w-24 animate-pulse rounded bg-neutral-300/70 dark:bg-neutral-700" />
    const value = offer?.prices[key] ?? null
    if (value === null) {
      return (
        <a href={telHref(CONTACT_NUMBER)} className="font-semibold text-(--cmp-accent) underline underline-offset-2 dark:text-red-400">
          Call for pricing
        </a>
      )
    }
    if (key === 'buy') return <span className="font-bold">{formatMoney(value)}</span>
    return (
      <>
        <span className="font-bold">{formatMoney(value)}/mo</span>
        <span className="block text-xs">({COMPARE_TERM} months)</span>
      </>
    )
  }

  const footnotes = compare.footnotes
    // No depot to name (the search failed and no ZIP): leave that line out.
    .filter((line) => !line.includes('{location}') || offer)
    .map((line) => line.replaceAll('{location}', offer?.location ?? ''))

  const shade = (key: Key) => (SHADED[key] ? 'bg-(--cmp-shade) dark:bg-neutral-900' : '')
  const column = (key: Key): RentalCompareColumn => compare[key]

  return (
    <section aria-labelledby="rental-compare" style={vars} className="bg-white px-[5%] py-12 text-theme-dark sm:py-16 dark:bg-neutral-950 dark:text-neutral-200">
      <div className="text-center">
        <h2 id="rental-compare" className="text-2xl font-bold sm:text-[28px] dark:text-white">
          <AccentText text={compare.heading} accentClassName="text-(--cmp-accent) dark:text-red-400" />
        </h2>
        {compare.subheading && <p className="mt-2 text-[15px]">{compare.subheading}</p>}
      </div>

      <div aria-busy={loading} className="mt-8">
        {/* From 768 px: the table. */}
        <table className="hidden w-full table-fixed border border-neutral-200 text-left text-[15px] md:table dark:border-neutral-800">
          <thead>
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <td className="w-[22%]" />
              {KEYS.map((key) => (
                <th key={key} scope="col" className={`px-5 py-5 text-sm font-bold uppercase tracking-wide ${shade(key)}`}>
                  {column(key).label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <th scope="row" className="px-5 py-5 font-bold">{compare.labels.pricing}</th>
              {KEYS.map((key) => (
                <td key={key} className={`px-5 py-5 ${shade(key)}`}>{price(key)}</td>
              ))}
            </tr>
            <tr className="border-b border-neutral-200 align-top dark:border-neutral-800">
              <th scope="row" className="px-5 py-5 font-bold">{compare.labels.benefits}</th>
              {KEYS.map((key) => (
                <td key={key} className={`px-5 py-5 ${shade(key)}`}>
                  <Bullets items={column(key).benefits} bold />
                </td>
              ))}
            </tr>
            <tr className="align-top">
              <th scope="row" className="px-5 py-5 font-bold">{compare.labels.uses}</th>
              {KEYS.map((key) => (
                <td key={key} className={`px-5 pb-10 pt-5 ${shade(key)}`}>
                  <Bullets items={column(key).uses} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* Phone: a card per way to pay. */}
        <div className="space-y-4 md:hidden">
          {KEYS.map((key) => (
            <article key={key} className={`border border-neutral-200 p-5 dark:border-neutral-800 ${shade(key)}`}>
              <h3 className="text-sm font-bold uppercase tracking-wide">{column(key).label}</h3>
              <p className="mt-3 text-xs font-bold uppercase text-neutral-500 dark:text-neutral-400">{compare.labels.pricing}</p>
              <div className="mt-1">{price(key)}</div>
              <p className="mt-4 text-xs font-bold uppercase text-neutral-500 dark:text-neutral-400">{compare.labels.benefits}</p>
              <div className="mt-1 text-[15px]">
                <Bullets items={column(key).benefits} bold />
              </div>
              <p className="mt-4 text-xs font-bold uppercase text-neutral-500 dark:text-neutral-400">{compare.labels.uses}</p>
              <div className="mt-1 text-[15px]">
                <Bullets items={column(key).uses} />
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        {footnotes.length > 0 && (
          <div className="space-y-0.5 text-[11.5px] text-neutral-600 dark:text-neutral-400">
            {footnotes.map((line, i) => (
              <p key={`${line}-${i}`}>{line}</p>
            ))}
          </div>
        )}
        {compare.readMore.label && (
          <Link
            href={compare.readMore.href}
            className="shrink-0 text-base font-bold text-(--cmp-accent) underline underline-offset-2 hover:opacity-80 sm:text-lg dark:text-red-400"
          >
            {compare.readMore.label} <span aria-hidden>→</span>
          </Link>
        )}
      </div>
    </section>
  )
}

/** A list; `bold` turns each line's `[[…]]` into its bold start. */
function Bullets({ items, bold = false }: { items: readonly string[]; bold?: boolean }) {
  if (items.length === 0) return null
  return (
    <ul className="list-disc space-y-1 pl-5 leading-snug">
      {items.map((item, i) => (
        <li key={`${item}-${i}`}>{bold ? <AccentText text={item} accentClassName="font-bold" /> : item}</li>
      ))}
    </ul>
  )
}
