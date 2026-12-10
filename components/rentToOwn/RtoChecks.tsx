import type { RtoChecksProps } from '@/types/rtoPage'

type Props = { checks: RtoChecksProps }

/**
 * The dark strip of short selling points under the hero (2026 redesign,
 * docs/reference/rent-to-own-financing-page.md §4.3): a round check mark and
 * a bold line each, spread across the width. On a phone they stack, left
 * aligned as a block in the middle, so the marks line up.
 *
 * A list, so a screen reader announces how many points there are. The marks
 * are decorative (the words carry it). Text and colours from Admin →
 * Rent-To-Own Page.
 */
export function RtoChecks({ checks }: Props) {
  return (
    <section aria-label="Why it’s easy" style={{ backgroundColor: checks.background }} className="px-[5%] py-5 sm:py-4">
      <ul className="mx-auto flex w-fit flex-col gap-3 sm:w-full sm:flex-row sm:flex-wrap sm:justify-around sm:gap-x-8 sm:gap-y-2">
        {checks.items.map((item, i) => (
          <li key={`${item}-${i}`} style={{ color: checks.textColor }} className="flex items-center gap-3 text-base font-bold sm:text-[17px]">
            <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 shrink-0">
              <circle cx="12" cy="12" r="12" fill={checks.iconColor} />
              <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke={checks.background} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {item}
          </li>
        ))}
      </ul>
    </section>
  )
}
