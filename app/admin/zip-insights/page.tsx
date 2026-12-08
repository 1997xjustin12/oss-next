import { Suspense } from 'react'
import Link from 'next/link'
import { connection } from 'next/server'
import { ADMIN_ROUTES } from '@/config/admin'
import { PAGE_GROUPS, REGION_NAMES, byPlace, topRows, type PageGroup } from '@/lib/zipStats'
import { lastDays, readZipStats, zipStatsRecording } from '@/lib/zipStatsStore'
import { BarList } from './_components/BarList'
import { DailyColumns } from './_components/DailyColumns'

/**
 * Zip insights (lib/zipStats.ts): the zip codes visitors give the site, where
 * they are, and where on the site they give it. Counts only; nothing per
 * visitor is stored. Gated like the rest of /admin. Reads only.
 */

export const metadata = { title: 'Zip Insights' }

const RANGES = [7, 30, 90] as const
type Props = { searchParams: Promise<{ days?: string }> }

const num = (n: number) => n.toLocaleString('en-US')
const pct = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)} %` : '—')
const regionName = (code: string) => (code === 'unknown' ? 'Not known' : REGION_NAMES[code] ? `${REGION_NAMES[code]} (${code})` : code)
/** `US-GA` → `Georgia (GA)`. */
const ipName = (key: string) => regionName(key.split('-')[1] ?? key)

/** Canadian postal codes are stored without their space. */
const showZip = (zip: string) => (/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(zip) ? `${zip.slice(0, 3)} ${zip.slice(3)}` : zip)

const CARD = 'rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900'

function Card({ title, note, children, className = '' }: { title: string; note?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`${CARD} ${className}`}>
      <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</h2>
      {note && <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className={CARD}>
      <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-neutral-900 dark:text-neutral-100">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-500">{hint}</p>}
    </div>
  )
}

async function Report({ searchParams }: Props) {
  await connection()
  const search = await searchParams
  const range = RANGES.find((r) => String(r) === search.days) ?? 30
  const { totals, visitors, places, complete } = await readZipStats(lastDays(range))
  const { entered, located, cities } = byPlace(totals, places)

  const enteredZips = [...totals.byZip].filter(([, row]) => row.entered > 0)
  const ipEntries = [...totals.byIp.values()].reduce((a, b) => a + b, 0)

  // Came from (IP region) → wants delivery in (entered state).
  let pairedTotal = 0
  let elsewhere = 0
  const pairs = new Map<string, number>()
  for (const [key, n] of totals.ipToState) {
    const [ip, state] = key.split('>')
    const from = ip.split('-')[1]
    pairedTotal += n
    if (from !== state) {
      elsewhere += n
      pairs.set(`${regionName(from)} → ${regionName(state)}`, n)
    }
  }

  const zipRows = enteredZips.sort((a, b) => b[1].entered - a[1].entered || a[0].localeCompare(b[0])).slice(0, 25)
  const desktop = totals.byDevice.get('d') ?? 0
  const mobile = totals.byDevice.get('m') ?? 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`${ADMIN_ROUTES.ZIP_INSIGHTS}?days=${r}`}
              scroll={false}
              aria-current={r === range ? 'page' : undefined}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${r === range ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'}`}
            >
              Last {r} days
            </Link>
          ))}
        </div>
        {!complete && <p className="text-xs text-amber-700 dark:text-amber-400">Some days could not be read; the numbers are partial.</p>}
      </div>

      {totals.entries + totals.located === 0 && (
        <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 p-5 text-sm text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
          <p className="font-medium text-neutral-800 dark:text-neutral-200">No zip codes recorded in this range yet.</p>
          <p className="mt-1">
            {zipStatsRecording()
              ? 'Each zip a visitor enters is recorded on the live site and shows here within a few minutes.'
              : 'This deployment does not record (only the live site does, so test visits stay out). The numbers shown are the live site’s.'}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Zip entries" value={num(totals.entries)} hint={`${pct(desktop, desktop + mobile)} desktop · ${pct(mobile, desktop + mobile)} mobile`} />
        <Tile label="Visitors who entered a zip" value={num(visitors)} hint="unique browsers" />
        <Tile label="Different zip codes" value={num(enteredZips.length)} hint={`in ${num([...entered.keys()].filter((s) => s !== 'unknown').length)} states / provinces`} />
        <Tile label="Located by their browser" value={num(totals.located)} hint="visitors who allowed location" />
      </div>

      <Card title="Zip entries per day" note="Hover a day for its entries and located visitors.">
        <DailyColumns days={totals.daily} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Where they want containers" note="The state or province of each zip entered.">
          <BarList rows={topRows(entered, 12).map(([s, n]) => ({ label: regionName(s), value: n }))} unit="entries" />
        </Card>

        <Card
          title="Where they are browsing from"
          note={
            ipEntries
              ? 'The state or province of the visitor’s internet connection, for each zip entered.'
              : 'Not available yet: turn on Cloudflare’s “Add visitor location headers” (Rules → Managed Transforms) to see this for every visitor.'
          }
        >
          {ipEntries ? (
            <BarList rows={topRows(totals.byIp, 12).map(([k, n]) => ({ label: ipName(k), value: n }))} unit="entries" />
          ) : (
            <>
              <p className="mb-3 text-xs text-neutral-600 dark:text-neutral-400">Meanwhile, from visitors who allowed their browser’s location:</p>
              <BarList rows={topRows(located, 12).map(([s, n]) => ({ label: regionName(s), value: n }))} unit="located visitors" />
            </>
          )}
        </Card>

        <Card
          title="Shopping outside their own state"
          note={
            pairedTotal
              ? `${pct(elsewhere, pairedTotal)} of entries were for a different state from where the visitor was browsing.`
              : 'Needs the Cloudflare location headers (see above).'
          }
        >
          <BarList rows={topRows(pairs, 10).map(([label, n]) => ({ label, value: n }))} unit="entries" empty="No cross-state entries yet." />
        </Card>

        <Card title="Top cities entered">
          <BarList rows={topRows(cities, 12).map(([c, n]) => ({ label: c, value: n }))} unit="entries" />
        </Card>

        <Card title="Where on the site they entered it">
          <BarList rows={topRows(totals.byPage, 9).map(([g, n]) => ({ label: PAGE_GROUPS[g as PageGroup] ?? g, value: n }))} unit="entries" />
        </Card>

        <Card title="Depot matched" note="The depot each entered zip was served from.">
          <BarList rows={topRows(totals.byDepot, 12).map(([d, n]) => ({ label: d, value: n }))} unit="entries" />
        </Card>
      </div>

      <Card title="Top zip codes" note="Entered: typed or picked by visitors. Located: where visitors were, when they allowed location.">
        {zipRows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                <tr className="border-b border-neutral-200 dark:border-neutral-800">
                  <th scope="col" className="py-2 pr-4 font-semibold">Zip</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Place</th>
                  <th scope="col" className="py-2 pr-4 text-right font-semibold">Entered</th>
                  <th scope="col" className="py-2 pr-4 text-right font-semibold">Share</th>
                  <th scope="col" className="py-2 text-right font-semibold">Located</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {zipRows.map(([zip, row]) => {
                  const place = places.get(zip)
                  return (
                    <tr key={zip}>
                      <th scope="row" className="py-2 pr-4 font-mono font-semibold text-neutral-900 dark:text-neutral-100">{showZip(zip)}</th>
                      <td className="py-2 pr-4 text-neutral-700 dark:text-neutral-300">{place ? [place.city, place.state].filter(Boolean).join(', ') : '—'}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{num(row.entered)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums text-neutral-500 dark:text-neutral-400">{pct(row.entered, totals.entries)}</td>
                      <td className="py-2 text-right tabular-nums">{row.located ? num(row.located) : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-neutral-500">Nothing yet.</p>
        )}
      </Card>
    </div>
  )
}

export default function ZipInsightsPage({ searchParams }: Props) {
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">Zip Insights</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Every zip code visitors enter anywhere on the site (the zip boxes, the zip prompt and the delivery quote), and where they are when they do. Only counts are kept, for 90 days; nothing identifies a visitor.
        </p>
      </header>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-lg bg-neutral-100 dark:bg-neutral-900" />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
