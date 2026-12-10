import { HOME_VARIANTS } from '@/config/homeAb'
import { SCROLL_MARKS, type HomeAbTotals, type HomeVariant } from '@/lib/homeAb'
import type { HomeAbDay } from '@/lib/homeAbStore'

/**
 * Charts for /admin/home-ab, drawn from the numbers the page already reads
 * (no extra Redis reads, nothing new stored). Plain HTML and CSS, no client
 * JavaScript: each mark has a hover/focus tooltip, every chart has a legend,
 * and the "Versions compared" table on the page is their table view.
 *
 * Colours: the data-viz reference palette's first three categorical slots
 * (blue, orange, aqua), each stepped for light and dark, validated against the
 * cards' white and neutral-900 surfaces. Orange and aqua sit under 3:1 on
 * white, so values are also given as text (rate bars, tooltips, the table).
 */

/** Fixed order, never cycled: the version keeps its colour in every chart. */
const SERIES: Record<HomeVariant, string> = {
  1: 'bg-[#257de0] dark:bg-[#338ced]',
  2: 'bg-[#f47230] dark:bg-[#e76624]',
  3: 'bg-[#00b894] dark:bg-[#00a888]',
}
const NAME: Record<HomeVariant, string> = { 1: 'Version 1 (control)', 2: 'Version 2', 3: 'Version 3' }

const num = (n: number) => n.toLocaleString('en-US')
const pct = (part: number, whole: number) => (whole ? (part / whole) * 100 : 0)
const pctText = (part: number, whole: number) => (whole ? `${pct(part, whole).toFixed(1)} %` : '—')
const short = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

/** A clean top for the axis: 1, 2 or 5 × a power of ten, at or above the largest value. */
function niceMax(value: number): number {
  if (value <= 4) return 4
  const power = 10 ** Math.floor(Math.log10(value))
  return [1, 2, 5, 10].map((m) => m * power).find((n) => n >= value) ?? value
}

const CARD = 'rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900'
const TOOLTIP =
  'pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-left text-xs text-white shadow group-hover:block group-focus-visible:block dark:bg-neutral-100 dark:text-neutral-900'

/** Centred over its mark, but opening inwards near the chart's edges so it stays inside the card. */
function tipAt(i: number, count: number): string {
  if (i < 3) return 'left-0'
  if (i >= count - 3) return 'right-0'
  return 'left-1/2 -translate-x-1/2'
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-600 dark:text-neutral-400">
      {HOME_VARIANTS.map((v) => (
        <li key={v} className="flex items-center gap-1.5">
          <span aria-hidden className={`h-2.5 w-2.5 rounded-[2px] ${SERIES[v]}`} />
          {NAME[v]}
        </li>
      ))}
    </ul>
  )
}

/** The y axis and hairline grid shared by the column charts. */
function Grid({ ticks, top, format }: { ticks: number[]; top: number; format: (n: number) => string }) {
  return (
    <>
      <div className="flex h-44 w-10 shrink-0 flex-col justify-between text-right text-[11px] tabular-nums text-neutral-500 dark:text-neutral-500">
        {ticks.map((t) => (
          <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
            {format(t)}
          </span>
        ))}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 left-12">
        {ticks.map((t) => (
          <div
            key={t}
            className={`absolute inset-x-0 border-t ${t === 0 ? 'border-neutral-300 dark:border-neutral-700' : 'border-neutral-200 dark:border-neutral-800'}`}
            style={{ bottom: `${(t / top) * 100}%` }}
          />
        ))}
      </div>
    </>
  )
}

/** Homepage views per day, stacked by version (V1 at the base). */
export function ViewsByDay({ days }: { days: HomeAbDay[] }) {
  const totalOf = (d: HomeAbDay) => HOME_VARIANTS.reduce((sum, v) => sum + d.views[v], 0)
  const top = niceMax(Math.max(...days.map(totalOf), 0))
  const ticks = [top, top / 2, 0]
  const labelEvery = days.length > 31 ? 14 : days.length > 10 ? 5 : 1

  return (
    <figure className={`${CARD} space-y-3`}>
      <Legend />
      <div className="relative flex gap-2">
        <Grid ticks={ticks} top={top} format={num} />
        <ol className="relative flex h-44 flex-1 items-end gap-[2px]">
          {days.map((d, index) => {
            const total = totalOf(d)
            // Under ~8 % of the axis the 2px gaps would outweigh the segments: draw them flush.
            const gap = total / top >= 0.08 ? 'gap-[2px]' : ''
            return (
              <li key={d.day} tabIndex={0} className="group relative flex h-full flex-1 flex-col items-center justify-end outline-none">
                {/* Segments top to bottom (V3, V2, V1), a 2px surface gap between them; only the top one is rounded. */}
                <div className={`flex w-full max-w-6 flex-col ${gap} group-hover:opacity-80 group-focus-visible:opacity-80`} style={{ height: `${(total / top) * 100}%` }}>
                  {[...HOME_VARIANTS].reverse()
                    .filter((v) => d.views[v] > 0)
                    .map((v, i) => (
                      <div key={v} className={`${SERIES[v]} ${i === 0 ? 'rounded-t-[4px]' : ''} min-h-px`} style={{ flexGrow: d.views[v], flexBasis: 0 }} />
                    ))}
                </div>
                <span role="tooltip" className={`${TOOLTIP} ${tipAt(index, days.length)}`}>
                  <strong>{short(d.day)}</strong>
                  {d.read ? (
                    <>
                      {' '}· {num(total)} view{total === 1 ? '' : 's'}
                      {HOME_VARIANTS.map((v) => (
                        <span key={v} className="block">
                          V{v}: {num(d.views[v])}
                        </span>
                      ))}
                    </>
                  ) : (
                    ' · could not be read'
                  )}
                </span>
              </li>
            )
          })}
        </ol>
      </div>
      <div className="flex gap-[2px] pl-12 text-[11px] text-neutral-500 dark:text-neutral-500">
        {days.map((d, i) => (
          <span key={d.day} className="flex-1 whitespace-nowrap text-center">
            {(days.length - 1 - i) % labelEvery === 0 ? short(d.day) : ''}
          </span>
        ))}
      </div>
    </figure>
  )
}

/** Share of each version's views that reached 25 / 50 / 75 / 100 % of the page, versions side by side. */
export function ScrollDepth({ totals }: { totals: Record<HomeVariant, HomeAbTotals> }) {
  const ticks = [100, 50, 0]
  return (
    <figure className={`${CARD} space-y-3`}>
      <Legend />
      <div className="relative flex gap-2">
        <Grid ticks={ticks} top={100} format={(t) => `${t} %`} />
        <ol className="relative flex h-44 flex-1 items-end gap-6 px-2">
          {SCROLL_MARKS.map((mark) => (
            <li key={mark} className="flex h-full flex-1 items-end justify-center gap-[2px]">
              {HOME_VARIANTS.map((v) => {
                const t = totals[v]
                const edge = mark === SCROLL_MARKS[0] ? 'left-0' : mark === SCROLL_MARKS[SCROLL_MARKS.length - 1] ? 'right-0' : 'left-1/2 -translate-x-1/2'
                return (
                  <div key={v} tabIndex={0} className="group relative flex h-full max-w-8 flex-1 items-end outline-none">
                    <div
                      className={`w-full rounded-t-[4px] ${SERIES[v]} group-hover:opacity-80 group-focus-visible:opacity-80`}
                      style={{ height: `${pct(t.scroll[mark], t.views)}%` }}
                    />
                    <span role="tooltip" className={`${TOOLTIP} ${edge}`}>
                      <strong>V{v}</strong> · reached {mark} %: {pctText(t.scroll[mark], t.views)} ({num(t.scroll[mark])} of {num(t.views)})
                    </span>
                  </div>
                )
              })}
            </li>
          ))}
        </ol>
      </div>
      <div className="flex gap-6 px-2 pl-14 text-[11px] text-neutral-500 dark:text-neutral-500">
        {SCROLL_MARKS.map((mark) => (
          <span key={mark} className="flex-1 text-center">
            Reached {mark} %
          </span>
        ))}
      </div>
    </figure>
  )
}

/** One rate per version as horizontal bars, the value written beside each bar. */
export function RateBars({ title, hint, totals, hits }: { title: string; hint: string; totals: Record<HomeVariant, HomeAbTotals>; hits: (t: HomeAbTotals) => number }) {
  const rates = HOME_VARIANTS.map((v) => pct(hits(totals[v]), totals[v].views))
  const top = Math.max(niceMax(Math.ceil(Math.max(...rates, 0))), 1)
  return (
    <figure className={`${CARD} space-y-3`}>
      <figcaption>
        <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">{title}</span>
        <span className="block text-xs text-neutral-500 dark:text-neutral-400">{hint}</span>
      </figcaption>
      <ul className="space-y-2">
        {HOME_VARIANTS.map((v, i) => {
          const t = totals[v]
          return (
            <li key={v} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
                <span aria-hidden className={`h-2.5 w-2.5 rounded-[2px] ${SERIES[v]}`} />
                Version {v}
              </span>
              <span className="h-3 rounded-[4px] bg-neutral-100 dark:bg-neutral-800">
                <span className={`block h-full rounded-[4px] ${SERIES[v]}`} style={{ width: `${(rates[i] / top) * 100}%` }} />
              </span>
              <span className="tabular-nums text-neutral-900 dark:text-neutral-100">
                {pctText(hits(t), t.views)} <span className="text-neutral-500 dark:text-neutral-400">({num(hits(t))} of {num(t.views)})</span>
              </span>
            </li>
          )
        })}
      </ul>
      <p className="text-[11px] text-neutral-500 dark:text-neutral-500">Bar scale: 0 to {top} %.</p>
    </figure>
  )
}
