type Day = { day: string; entries: number; located: number }

type Props = {
  /** Oldest first. */
  days: Day[]
}

const num = (n: number) => n.toLocaleString('en-US')
const short = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

/** A clean top for the axis: 1, 2 or 5 × a power of ten, at or above the largest value. */
function niceMax(value: number): number {
  if (value <= 4) return 4
  const power = 10 ** Math.floor(Math.log10(value))
  return [1, 2, 5, 10].map((m) => m * power).find((n) => n >= value) ?? value
}

/**
 * Zip entries per day as columns (one series), with a hairline grid and a
 * hover tooltip per day giving the entries and the located visitors. Plain
 * HTML, no client JavaScript.
 */
export function DailyColumns({ days }: Props) {
  const top = niceMax(Math.max(...days.map((d) => d.entries), 0))
  const ticks = [top, top / 2, 0]
  const labelEvery = days.length > 31 ? 14 : days.length > 10 ? 5 : 1

  return (
    <figure>
      <div className="flex gap-2">
        <div className="flex h-44 flex-col justify-between py-0 text-right text-[11px] tabular-nums text-theme-muted dark:text-neutral-500">
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {num(t)}
            </span>
          ))}
        </div>
        <div className="relative h-44 flex-1">
          {ticks.map((t) => (
            <div
              key={t}
              className={`absolute inset-x-0 border-t ${t === 0 ? 'border-neutral-300 dark:border-neutral-700' : 'border-neutral-200 dark:border-neutral-800'}`}
              style={{ bottom: `${(t / top) * 100}%` }}
            />
          ))}
          <ol className="absolute inset-0 flex items-end gap-[2px]">
            {days.map((d) => (
              <li key={d.day} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center outline-none">
                <div
                  className="w-full max-w-6 rounded-t-[4px] bg-[#257de0] group-hover:opacity-80 group-focus-visible:opacity-80 dark:bg-[#338ced]"
                  style={{ height: `${(d.entries / top) * 100}%` }}
                />
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-xs text-white shadow group-hover:block group-focus-visible:block dark:bg-neutral-100 dark:text-neutral-900"
                >
                  <strong>{short(d.day)}</strong> · {num(d.entries)} entered · {num(d.located)} located
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="mt-1 flex gap-[2px] pl-9 text-[11px] text-theme-muted dark:text-neutral-500">
        {days.map((d, i) => (
          <span key={d.day} className="flex-1 whitespace-nowrap text-center">
            {(days.length - 1 - i) % labelEvery === 0 ? short(d.day) : ''}
          </span>
        ))}
      </div>
    </figure>
  )
}
