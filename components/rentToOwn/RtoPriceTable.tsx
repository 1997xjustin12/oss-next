'use client'

import { useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/config/routes'
import { useConfiguratorProducts, type ConfiguratorData } from '@/hooks/useConfiguratorProducts'
import { useStoredZip } from '@/hooks/useStoredZip'
import { formatMoney } from '@/lib/formatters'
import { CONTACT_NUMBER, telHref } from '@/lib/helpers'
import { RTO_TABLE_TERMS, placeName, rtoPriceTable } from '@/lib/rtoPriceTable'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { ConfiguratorZipBox } from './ConfiguratorZipBox'
import type { GeoapifyResult } from '@/hooks/useGeoapify'

type Props = {
  /** The generic listing's rent-to-own products (the sample prices); null if that failed. */
  initial: ConfiguratorData | null
}

/**
 * "Pick Your Rent-To-Own Payment Plan In <place>" (2026 redesign,
 * docs/reference/rent-to-own-financing-page.md §4.7): monthly prices by size,
 * condition and term at the visitor's depot.
 *
 * It follows the saved ZIP like the configurator (useConfiguratorProducts,
 * one request per depot change for both), so a ZIP entered anywhere on the
 * page reprices it in place.
 *
 * With no ZIP yet it shows the generic listing's prices, rendered on the
 * server, labelled as samples, with a line asking for the ZIP: the table is
 * never empty or hidden (no layout shift, and the prices are in the page's
 * HTML), and a ZIP turns it into that depot's.
 *
 * The box under it: picking a ZIP only saves it (the table follows); "View
 * All Containers & Pricing" goes on to the rent-to-own listing for the depot.
 */
export function RtoPriceTable({ initial }: Props) {
  const router = useRouter()
  const stored = useStoredZip()
  const { location, products, loading, failed, retry } = useConfiguratorProducts('rto', initial)
  const rows = useMemo(() => rtoPriceTable(products), [products])

  const located = stored.resolved && !!stored.depot
  const place = located ? placeName(stored.label, stored.postcode) : ''
  // Prices for the visitor's depot are on screen (rather than the samples, or the previous depot's).
  const showingDepot = located && location === stored.depot && !loading

  function showListing(result: GeoapifyResult) {
    const params = new URLSearchParams({ location: result.nearestLocation ?? '', zipcode: result.postcode, ptype: 'rto' })
    router.push(withTrailingSlash(`${ROUTES.PLP}?${params}`))
  }

  const LINK = 'font-semibold text-theme-primary underline underline-offset-2 dark:text-red-400'

  return (
    <section aria-labelledby="rto-plan" className="bg-white px-[5%] py-8 sm:py-10 dark:bg-neutral-950">
      <div className="bg-neutral-100 px-3 py-8 sm:px-8 sm:py-10 dark:bg-neutral-900">
        <div className="mx-auto max-w-4xl">
          <header className="text-center">
            <h2 id="rto-plan" className="text-2xl font-bold leading-tight text-[#333333] sm:text-[28px] dark:text-white">
              Pick Your Rent-To-Own Payment Plan
              {place && (
                <>
                  {' '}
                  In <span className="text-theme-primary dark:text-red-400">{place}</span>
                </>
              )}
            </h2>
            <p className="mt-1 text-[15px] text-theme-mid sm:text-base dark:text-neutral-300">Choose your shipping container size and the monthly term that fits your budget</p>
          </header>

          <div aria-busy={loading} className={`mt-6 overflow-x-auto bg-white transition-opacity dark:bg-neutral-950 ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full border-collapse text-left text-[13px] text-theme-dark sm:text-[15px] dark:text-neutral-200">
              <caption className="sr-only">
                Monthly rent-to-own prices by container and term{showingDepot ? `, from our ${location} depot` : ', sample prices'}
              </caption>
              <thead>
                <tr className="bg-neutral-50 dark:bg-neutral-900">
                  <th scope="col" className="px-2 py-3 font-semibold sm:px-5 sm:py-4">Size</th>
                  {RTO_TABLE_TERMS.map((term) => (
                    <th key={term} scope="col" className="px-2 py-3 font-semibold whitespace-nowrap sm:px-5 sm:py-4">
                      {term}
                      <span className="sm:hidden"> mo</span>
                      <span className="hidden sm:inline"> months</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} className="border-t border-neutral-200 dark:border-neutral-800">
                    <th scope="row" className="px-2 py-2.5 font-medium sm:px-5 sm:py-3 sm:whitespace-nowrap">{row.label}</th>
                    {row.prices.map((price, i) => (
                      <td key={RTO_TABLE_TERMS[i]} className="px-2 py-2.5 tabular-nums sm:px-5 sm:py-3">
                        {price !== null ? formatMoney(price) : <span aria-label="not available">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
                {rows.length === 0 && !loading && (
                  <tr className="border-t border-neutral-200 dark:border-neutral-800">
                    <td colSpan={RTO_TABLE_TERMS.length + 1} className="px-5 py-6 text-center">
                      {failed ? (
                        <>
                          We couldn&apos;t load prices for this location.{' '}
                          <button type="button" onClick={retry} className={LINK}>
                            Try again
                          </button>{' '}
                          or call{' '}
                          <a href={telHref(CONTACT_NUMBER)} className={LINK}>
                            {CONTACT_NUMBER}
                          </a>
                          .
                        </>
                      ) : (
                        <>
                          Rent-to-own isn&apos;t available at this location yet. Call{' '}
                          <a href={telHref(CONTACT_NUMBER)} className={LINK}>
                            {CONTACT_NUMBER}
                          </a>
                          .
                        </>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="mt-2 text-xs text-theme-mid dark:text-neutral-400">
            {showingDepot
              ? `**Lowest monthly price per size and term from our ${location} depot, for ZIP ${stored.postcode}. Prices vary by location.`
              : '**Sample rent-to-own pricing. Prices vary by location.'}
          </p>

          {/* The ask, while the table shows samples (also in the server HTML; it goes once a saved ZIP is read, below the fold). */}
          {!located && (
            <p className="mt-5 text-center text-[15px] font-semibold text-theme-dark dark:text-white">
              Enter your ZIP code to see the prices at your nearest depot.
            </p>
          )}

          <div className={`mx-auto max-w-3xl ${located ? 'mt-6' : 'mt-3'}`}>
            <ConfiguratorZipBox compact stack submitLabel="View All Containers & Pricing" busy={loading} onGo={showListing} />
          </div>
        </div>
      </div>
    </section>
  )
}
