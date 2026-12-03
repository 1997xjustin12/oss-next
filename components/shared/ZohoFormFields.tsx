import type { ZohoField } from '@/lib/zohoWebFields'

const CONTROL =
  'w-full rounded-md border bg-white px-4 text-base text-theme-dark outline-none transition-colors focus:ring-2 dark:bg-neutral-950 dark:text-white dark:scheme-dark ' +
  'aria-[invalid=true]:border-theme-primary dark:aria-[invalid=true]:border-red-400 ' +
  'border-neutral-300 focus:border-theme-primary focus:ring-theme-primary/15 dark:border-neutral-700 dark:focus:border-red-400 dark:focus:ring-red-400/20'
const LABEL = 'mb-1.5 block text-sm font-semibold text-theme-dark dark:text-neutral-200'
export const ZOHO_FIELD_ERROR = 'mt-1.5 text-sm font-semibold text-theme-primary dark:text-red-400'

type Props<K extends string> = {
  /** The form's id prefix. */
  id: string
  fields: Readonly<Record<K, ZohoField>>
  values: Record<K, string>
  errors: Partial<Record<K, string>>
  onChange: (key: K, value: string) => void
  /** Fields that take the whole row; the rest share one from `sm` up. */
  wide: readonly NoInfer<K>[]
  /** Extra text describing a field, by its element id. */
  describedBy?: Partial<Record<NoInfer<K>, string>>
}

/** A native Zoho form's labelled fields with their inline errors, two to a row from `sm` up. */
export function ZohoFormFields<K extends string>({ id, fields, values, errors, onChange, wide, describedBy }: Props<K>) {
  return (
    <div className="mt-6 grid gap-5 sm:grid-cols-2">
      {(Object.keys(fields) as K[]).map((key) => {
        const field = fields[key]
        const kind = field.kind ?? 'text'
        const fieldId = `${id}-${key}`
        const error = errors[key]
        const common = {
          id: fieldId,
          'data-field': key,
          value: values[key],
          required: field.required,
          'aria-invalid': error ? true : undefined,
          'aria-describedby': [error ? `${fieldId}-error` : '', describedBy?.[key] ?? ''].filter(Boolean).join(' ') || undefined,
        }
        return (
          <div key={key} className={(wide as readonly K[]).includes(key) ? 'sm:col-span-2' : undefined}>
            <label htmlFor={fieldId} className={LABEL}>
              {field.label}
              {field.required && <span className="text-theme-primary dark:text-red-400"> *</span>}
            </label>
            {kind === 'select' ? (
              <select {...common} onChange={(e) => onChange(key, e.target.value)} className={`h-12 ${CONTROL}`}>
                <option value="">Select an option</option>
                {field.options?.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            ) : kind === 'textarea' ? (
              <textarea {...common} rows={4} maxLength={field.maxLength} onChange={(e) => onChange(key, e.target.value)} className={`py-3 ${CONTROL}`} />
            ) : (
              <input
                {...common}
                type={kind}
                maxLength={field.maxLength}
                autoComplete={field.autoComplete}
                onChange={(e) => onChange(key, e.target.value)}
                className={`h-12 ${CONTROL}`}
              />
            )}
            {error && <p id={`${fieldId}-error`} className={ZOHO_FIELD_ERROR}>{error}</p>}
          </div>
        )
      })}
    </div>
  )
}
