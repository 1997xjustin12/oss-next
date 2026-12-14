import type { ReactNode } from 'react'
import { RtoApplicationForm } from './RtoApplicationForm'
import { RtoFinancingForm } from './RtoFinancingForm'

type Props = {
  heading: string
  body: string
  points: readonly string[]
  /** Id for the panel's heading. */
  headingId: string
  /** The heading that names the form: the page's h1 where there is one, else this panel's. */
  formLabelledBy?: string
  /** Hex; default the site's dark grey. */
  background?: string
  textColor?: string
  /** The rent-to-own page's larger words (its 2026 design); the application page keeps its own. */
  large?: boolean
  /** Which Zoho form: the rent-to-own page's "New RTO Form", or (default) the application page's own. */
  form?: 'application' | 'financing'
  /** In place of the Zoho form (the rental page's placeholder, until its form is chosen). */
  children?: ReactNode
}

/**
 * The rent-to-own application in its dark panel: the form (sends to Zoho, then
 * /thank-you/) and, beside it from 1024 px, why to send it. Shared by
 * /rent-to-own-application and the rent-to-own page (§4.8 of
 * docs/reference/rent-to-own-financing-page.md); each sends its own Zoho form.
 * The rental page uses the panel with a placeholder in the form's place.
 *
 * On a phone the words come first, then the form.
 */
export function RtoApplicationPanel({ heading, body, points, headingId, formLabelledBy, background, textColor, large = false, form = 'application', children }: Props) {
  return (
    <div
      style={{ backgroundColor: background, color: textColor }}
      className={`grid items-center gap-8 p-5 sm:p-9 lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:px-12 ${background ? '' : 'bg-theme-dark-2'} ${textColor ? '' : 'text-white'}`}
    >
      <div className="lg:order-2">
        <h2 id={headingId} className={`font-bold ${large ? 'text-2xl leading-tight sm:text-[28px]' : 'text-xl sm:text-2xl'}`}>
          {heading}
        </h2>
        {body && <p className={`mt-4 leading-relaxed ${large ? 'text-[15px] sm:mt-6 sm:text-base' : 'text-base sm:text-lg'}`}>{body}</p>}
        {points.length > 0 && (
          <ul className={`mt-6 list-disc space-y-1 pl-6 sm:mt-8 ${large ? 'text-[15px] sm:text-base' : 'text-base sm:text-lg'}`}>
            {points.map((point, i) => (
              <li key={`${point}-${i}`}>{point}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="bg-white p-5 text-theme-dark sm:p-7 lg:order-1 dark:bg-gray-800 dark:text-white">
        {children ?? (form === 'financing' ? (
          <RtoFinancingForm labelledBy={formLabelledBy ?? headingId} />
        ) : (
          <RtoApplicationForm labelledBy={formLabelledBy ?? headingId} />
        ))}
      </div>
    </div>
  )
}
