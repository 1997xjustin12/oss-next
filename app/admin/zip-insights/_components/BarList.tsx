type Row = { label: string; value: number; hint?: string }

type Props = {
  rows: Row[]
  /** What one unit is, for the hover text: "entries". */
  unit: string
  /** Shown when there are no rows. */
  empty?: string
}

const num = (n: number) => n.toLocaleString('en-US')

/**
 * Ranked horizontal bars, one series: the label above a thin bar, the value at
 * its tip. Hovering (or focusing) a row shows its share of the list. Plain
 * HTML, no client JavaScript.
 */
export function BarList({ rows, unit, empty = 'Nothing yet.' }: Props) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-theme-muted dark:text-neutral-500">{empty}</p>
  const max = Math.max(...rows.map((r) => r.value), 1)
  const total = rows.reduce((sum, r) => sum + r.value, 0)

  return (
    <ol className="space-y-2.5">
      {rows.map((row) => {
        const share = total ? ((row.value / total) * 100).toFixed(1) : '0'
        return (
          <li key={row.label} tabIndex={0} className="group relative rounded outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/40">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-theme-dark-2 dark:text-neutral-200">
                {row.label}
                {row.hint && <span className="ml-1.5 text-xs text-theme-muted dark:text-neutral-500">{row.hint}</span>}
              </span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-theme-dark dark:text-neutral-200">{num(row.value)}</span>
            </div>
            <div className="mt-1 h-2.5">
              <div
                className="h-full rounded-r-[4px] bg-[#257de0] transition-opacity group-hover:opacity-80 dark:bg-[#338ced]"
                style={{ width: `${Math.max((row.value / max) * 100, 1.5)}%` }}
              />
            </div>
            <span
              role="tooltip"
              className="pointer-events-none absolute -top-8 right-0 z-10 hidden whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-xs text-white shadow group-hover:block group-focus-visible:block dark:bg-neutral-100 dark:text-neutral-900"
            >
              {row.label}: {num(row.value)} {unit} · {share} %
            </span>
          </li>
        )
      })}
    </ol>
  )
}
