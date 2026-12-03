import { ArrowRight } from 'lucide-react'
import { QUOTE_INPUT_CLS, QUOTE_LABEL_CLS, QUOTE_SUBMIT_CLS } from '@/components/shared/quoteFormClasses'
import { RTO_APPLICATION, RTO_APPLICATION_FIELDS } from '@/lib/data/rtoApplicationContent'

type Props = {
  /** Id of the page heading that names the form. */
  labelledBy: string
}

const id = (name: string) => `rto-application-${name}`

/**
 * Placeholder: sends nothing. The Zoho form is not ready (2026-12-03), so the
 * button is `type="button"`, which also stops Enter from submitting, and the
 * form needs no client code. Wire it up with Zoho's keys (migration doc §6).
 */
export function RtoApplicationForm({ labelledBy }: Props) {
  return (
    <form aria-labelledby={labelledBy} className="grid grid-cols-1 gap-[11px] sm:grid-cols-2">
      {RTO_APPLICATION_FIELDS.map((field) => (
        <div key={field.name} className={`flex flex-col gap-1 ${field.wide ? 'sm:col-span-2' : ''}`}>
          <label htmlFor={id(field.name)} className={QUOTE_LABEL_CLS}>
            {field.label}
          </label>
          {field.options ? (
            <select id={id(field.name)} name={field.name} defaultValue={field.selected} className={QUOTE_INPUT_CLS}>
              {field.options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : (
            <input
              id={id(field.name)}
              name={field.name}
              type={field.type ?? 'text'}
              placeholder={field.placeholder}
              autoComplete={field.autoComplete}
              className={QUOTE_INPUT_CLS}
            />
          )}
        </div>
      ))}
      <div className="mt-[2px] sm:col-span-2">
        <button type="button" className={QUOTE_SUBMIT_CLS}>
          {RTO_APPLICATION.button} <ArrowRight aria-hidden className="inline h-4 w-4 align-[-0.125em]" />
        </button>
        <p className="mt-[9px] text-center text-[11.5px] text-theme-muted dark:text-gray-400">{RTO_APPLICATION.footnote}</p>
      </div>
    </form>
  )
}
