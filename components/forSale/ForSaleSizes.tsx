'use client'

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import { AccentText } from '@/components/shared/AccentText'
import { fetchConfiguratorProducts } from '@/hooks/useConfiguratorProducts'
import { useStoredZip } from '@/hooks/useStoredZip'
import { FOR_SALE_CONFIGURATOR } from '@/lib/data/forSaleContent'
import { formatMoney } from '@/lib/formatters'
import { CONTACT_NUMBER, telHref } from '@/lib/helpers'
import { sizePrices, type SizeCompareSize, type SizeOffer } from '@/lib/sizeCompare'
import type { ForSaleSizesColumn, ForSaleSizesLabel, ForSaleSizesProps } from '@/types/forSalePage'

type Props = {
  section: ForSaleSizesProps
  /** The default depot's prices, found on the server (null: the search failed). */
  initial: SizeOffer | null
}

type ColumnKey = 'standard20' | 'standard40' | 'highCube40'

/** The columns, by the settings' key and the configurator's size code. */
const COLUMNS: readonly { key: ColumnKey; size: SizeCompareSize }[] = [
  { key: 'standard20', size: '20s' },
  { key: 'standard40', size: '40s' },
  { key: 'highCube40', size: '40h' },
]

/**
 * "Find The Right Container Size For You" (2026 redesign,
 * docs/reference/shipping-containers-for-sale-page.md §4.8): the three sizes
 * side by side, their starting price, outside and inside sizes, and uses.
 *
 * Every price is a real depot's: each size's lowest purchase price among the
 * containers the configurator offers there (lib/sizeCompare.ts). Whose depot:
 * the visitor's (`zipcode_depot`, through useStoredZip, so a ZIP saved
 * anywhere on the page reprices it) once the browser has read it; without
 * one, the default depot's, rendered on the server. While a visitor's depot
 * loads, placeholders: never another depot's price to someone who has their
 * own. The request is the configurator's own (shared while in flight).
 *
 * A table from 768 px; on a phone, one card per size (the same words).
 */
export function ForSaleSizes({ section, initial }: Props) {
  const stored = useStoredZip()
  const depot = stored.resolved && stored.depot ? stored.depot : null
  const [own, setOwn] = useState<SizeOffer | null>(null)
  const [failedFor, setFailedFor] = useState<string | null>(null)

  useEffect(() => {
    if (!depot) return
    let superseded = false
    fetchConfiguratorProducts(depot, 'buy')
      .then((products) => {
        if (!superseded) setOwn({ location: depot, prices: sizePrices(products, FOR_SALE_CONFIGURATOR.groups) })
      })
      .catch(() => {
        if (!superseded) setFailedFor(depot)
      })
    return () => {
      superseded = true
    }
  }, [depot])

  // A failed fetch for the visitor's depot falls back to the default depot's, with its name in the notes.
  const offer = depot && failedFor !== depot ? (own?.location === depot ? own : null) : initial
  const loading = !!depot && failedFor !== depot && own?.location !== depot
  const vars = { '--sz-heading': section.headingColor, '--sz-accent': section.accentColor, '--sz-shade': section.shadeColor } as CSSProperties
  const { labels } = section
  // No depot to name (the search failed and no ZIP): leave those lines out.
  const named = (text: string) => (text.includes('{location}') && !offer ? '' : text.replaceAll('{location}', offer?.location ?? ''))

  const price = (size: SizeCompareSize): ReactNode => {
    if (loading) return <span aria-hidden className="inline-block h-5 w-20 animate-pulse rounded bg-neutral-300/70 dark:bg-neutral-700" />
    const value = offer?.prices[size] ?? null
    if (value === null) {
      return (
        <a href={telHref(CONTACT_NUMBER)} className="font-semibold text-(--sz-accent) underline underline-offset-2 dark:text-red-400">
          Call for pricing
        </a>
      )
    }
    return <span className="font-bold">{formatMoney(value)}</span>
  }

  const rowHead = (label: ForSaleSizesLabel) => {
    const note = named(label.note)
    return (
      <>
        <span className="block font-bold">{label.label}</span>
        {note && <span className="block text-xs font-light italic">{note}</span>}
      </>
    )
  }
  const shade = 'bg-(--sz-shade) dark:bg-neutral-900'
  const column = (key: ColumnKey): ForSaleSizesColumn => section[key]
  const footnote = named(section.footnote)
  const small = 'text-xs font-bold uppercase text-neutral-500 dark:text-neutral-400'

  return (
    <section
      aria-labelledby="for-sale-sizes"
      style={vars}
      className="bg-white px-[5%] py-12 text-theme-dark sm:py-16 dark:bg-neutral-950 dark:text-neutral-200"
    >
      <h2 id="for-sale-sizes" className="text-center text-2xl font-bold text-(--sz-heading) sm:text-[32px] dark:text-white">
        <AccentText text={section.heading} accentClassName="text-(--sz-accent) dark:text-red-400" />
      </h2>

      <div aria-busy={loading} className="mt-8 sm:mt-10">
        {/* From 768 px: the table. */}
        <table className="hidden w-full table-fixed border border-neutral-200 text-left text-[15px] md:table lg:text-base dark:border-neutral-800">
          <thead>
            <tr className={`border-b border-neutral-200 dark:border-neutral-800 ${shade}`}>
              <th scope="col" className="w-[22%] px-6 py-5 font-bold">
                {labels.feature}
              </th>
              {COLUMNS.map(({ key }) => (
                <th key={key} scope="col" className="px-5 py-5 font-bold">
                  {column(key).label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <th scope="row" className={`px-6 py-4 font-normal ${shade}`}>
                {rowHead(labels.price)}
              </th>
              {COLUMNS.map(({ key, size }) => (
                <td key={key} className="px-5 py-4">
                  {price(size)}
                </td>
              ))}
            </tr>
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <th scope="row" className={`px-6 py-4 font-normal ${shade}`}>
                {rowHead(labels.exterior)}
              </th>
              {COLUMNS.map(({ key }) => (
                <td key={key} className="px-5 py-4 font-medium">
                  {column(key).exterior}
                </td>
              ))}
            </tr>
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <th scope="row" className={`px-6 py-4 font-normal ${shade}`}>
                {rowHead(labels.interior)}
              </th>
              {COLUMNS.map(({ key }) => (
                <td key={key} className="px-5 py-4 font-medium">
                  {column(key).interior}
                </td>
              ))}
            </tr>
            <tr className="align-top">
              <th scope="row" className={`px-6 py-5 font-normal ${shade}`}>
                {rowHead(labels.uses)}
              </th>
              {COLUMNS.map(({ key }) => (
                <td key={key} className="px-5 pb-10 pt-5">
                  <Bullets items={column(key).uses} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* Phone: a card per size. */}
        <div className="space-y-4 md:hidden">
          {COLUMNS.map(({ key, size }) => (
            <article key={key} className="border border-neutral-200 dark:border-neutral-800">
              <h3 className={`px-5 py-3 font-bold ${shade}`}>{column(key).label}</h3>
              <dl className="space-y-4 p-5 text-[15px]">
                <div>
                  <dt className={small}>
                    {labels.price.label} {named(labels.price.note)}
                  </dt>
                  <dd className="mt-1">{price(size)}</dd>
                </div>
                <div>
                  <dt className={small}>{labels.exterior.label}</dt>
                  <dd className="mt-1 font-medium">{column(key).exterior}</dd>
                </div>
                <div>
                  <dt className={small}>{labels.interior.label}</dt>
                  <dd className="mt-1 font-medium">{column(key).interior}</dd>
                </div>
                <div>
                  <dt className={small}>{labels.uses.label}</dt>
                  <dd className="mt-1">
                    <Bullets items={column(key).uses} />
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        {footnote ? <p className="text-[11.5px] text-neutral-600 dark:text-neutral-400">{footnote}</p> : <span />}
        {section.readMore.label && (
          <Link
            href={section.readMore.href}
            className="shrink-0 text-base font-bold text-(--sz-accent) underline underline-offset-2 hover:opacity-80 sm:text-lg dark:text-red-400"
          >
            {section.readMore.label} <span aria-hidden>→</span>
          </Link>
        )}
      </div>
    </section>
  )
}

/** A list; each line's `[[…]]` is its bold start. */
function Bullets({ items }: { items: readonly string[] }) {
  if (items.length === 0) return null
  return (
    <ul className="list-disc space-y-1 pl-5 leading-snug">
      {items.map((item, i) => (
        <li key={`${item}-${i}`}>
          <AccentText text={item} accentClassName="font-bold" />
        </li>
      ))}
    </ul>
  )
}
