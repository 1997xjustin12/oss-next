import type { CSSProperties, ReactNode } from 'react'
import { AccentText } from '@/components/shared/AccentText'
import type { RtoStepsProps } from '@/types/rtoPage'

type Props = {
  process: RtoStepsProps
  /** The heading's id (unique on the page). */
  headingId?: string
  /** Under the steps, inside the section (the rental page's ZIP box). */
  children?: ReactNode
}

/**
 * "How Rent-To-Own Works" (2026 redesign, docs/reference/rent-to-own-financing-page.md
 * §4.6): numbered circles joined by a line, the first in the accent colour, a
 * red title and a line of text under each. The rental page uses it too, with
 * every circle grey (`highlightFirst` off) and a ZIP box under the steps; the
 * for-sale page with a button under them. `[[…]]` in the heading takes the accent colour. Side by side from 768 px; on a
 * phone the steps stack, circle at the left, the line running down between
 * them.
 *
 * An ordered list: the numbers are the list's, drawn in the circles and
 * hidden from screen readers (which announce "1 of 4" themselves).
 */
export function RtoSteps({ process, headingId = 'rto-steps', children }: Props) {
  const { steps } = process
  // Heading and text colours as variables so dark mode can override them (an inline colour would win).
  const vars = {
    '--rto-accent': process.accentColor,
    '--rto-circle': process.circleColor,
    '--rto-heading': process.headingColor,
    '--rto-text': process.textColor,
  } as CSSProperties
  // The line runs between the first and last circles' centres: half a column in from each side.
  const inset = `${50 / steps.length}%`

  return (
    <section aria-labelledby={headingId} style={vars} className="bg-white px-[5%] py-12 sm:py-16 dark:bg-neutral-950">
      <div className="text-center">
        {process.eyebrow && (
          <p className="text-sm font-semibold uppercase tracking-wide text-(--rto-accent)">{process.eyebrow}</p>
        )}
        <h2 id={headingId} className="mt-1 text-2xl font-bold text-(--rto-heading) sm:text-[28px] dark:text-white">
          <AccentText text={process.heading} accentClassName="text-(--rto-accent)" />
        </h2>
      </div>

      <ol
        className="relative mt-8 grid gap-0 md:mt-10 md:gap-x-6 md:[grid-template-columns:repeat(var(--rto-n),minmax(0,1fr))]"
        style={{ '--rto-n': steps.length } as CSSProperties}
      >
        <span
          aria-hidden
          style={{ left: inset, right: inset }}
          className="absolute top-8.5 hidden h-0.75 bg-(--rto-accent) md:block"
        />
        {steps.map((step, i) => (
          <li key={`${step.title}-${i}`} className="relative flex gap-4 pb-8 last:pb-0 md:flex-col md:items-center md:pb-0 md:text-center">
            {/* Phone: the line down to the next circle. */}
            {i < steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-8 top-16 w-0.75 -translate-x-1/2 bg-(--rto-accent) md:hidden" />}
            <span
              aria-hidden
              className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-3xl font-bold text-white md:h-17 md:w-17 md:text-4xl ${
                i === 0 && process.highlightFirst ? 'bg-(--rto-accent)' : 'bg-(--rto-circle)'
              }`}
            >
              {i + 1}
            </span>
            <div className="min-w-0 pt-2 md:mt-5 md:pt-0">
              <h3 className="text-base font-bold leading-snug text-(--rto-accent) sm:text-lg">{step.title}</h3>
              {step.body && (
                <p className="mt-2 text-[15px] leading-snug text-(--rto-text) md:mx-auto md:max-w-60 dark:text-neutral-300">
                  {step.body}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      {children}
    </section>
  )
}
