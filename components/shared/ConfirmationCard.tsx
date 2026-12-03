import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  /** The page's h1. */
  heading: string
  headingId: string
  children: ReactNode
}

/** A form's "we got it" message: the whole section of a thank-you page. */
export function ConfirmationCard({ heading, headingId, children }: Props) {
  return (
    <section aria-labelledby={headingId} className="bg-theme-subtle px-[5%] py-12 sm:py-20 dark:bg-neutral-900">
      <div className="mx-auto max-w-3xl rounded-xl border border-t-4 border-theme-border border-t-theme-primary bg-white p-6 text-center shadow-sm sm:p-12 dark:border-neutral-800 dark:border-t-theme-primary dark:bg-neutral-950">
        <span aria-hidden className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-theme-primary text-white">
          <Check className="h-9 w-9" strokeWidth={3} />
        </span>
        <h1 id={headingId} className="mt-6 text-2xl font-extrabold leading-tight text-theme-dark sm:text-4xl dark:text-white">
          {heading}
        </h1>
        {children}
      </div>
    </section>
  )
}
