/** What the native Zoho web forms share: their field shape, and the checks run in the browser and again on the server. */

export type ZohoField = {
  /** Zoho's field name. */
  name: string
  label: string
  required: boolean
  maxLength?: number
  kind?: 'text' | 'email' | 'tel' | 'select' | 'textarea'
  options?: readonly string[]
  autoComplete?: string
}

/** Our own honeypot field: never shown to a person, never sent to Zoho. */
export const ZOHO_FORM_HONEYPOT = 'website'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function emptyZohoValues<K extends string>(fields: Readonly<Record<K, ZohoField>>): Record<K, string> {
  return Object.fromEntries(Object.keys(fields).map((key) => [key, ''])) as Record<K, string>
}

/** Only the form's fields, only strings: anything else in a request body is dropped. */
export function pickZohoValues<K extends string>(fields: Readonly<Record<K, ZohoField>>, input: unknown): Record<K, string> {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const values = emptyZohoValues(fields)
  for (const key of Object.keys(fields) as K[]) {
    const value = source[key]
    if (typeof value === 'string') values[key] = value
  }
  return values
}

/** Every problem, by field, as a sentence for the visitor. Empty when valid. */
export function validateZohoValues<K extends string>(
  fields: Readonly<Record<K, ZohoField>>,
  values: Record<K, string>,
): Partial<Record<K, string>> {
  const errors: Partial<Record<K, string>> = {}
  for (const key of Object.keys(fields) as K[]) {
    const field = fields[key]
    const value = values[key].trim()
    if (field.required && !value) {
      errors[key] = field.kind === 'select' ? `Choose a ${field.label.toLowerCase()}.` : `Enter your ${field.label.toLowerCase()}.`
    } else if (field.kind === 'select' && value && !field.options?.includes(value)) {
      errors[key] = `Choose a ${field.label.toLowerCase()}.`
    } else if (field.kind === 'email' && value && !EMAIL.test(value)) {
      errors[key] = 'Enter a valid email address.'
    }
  }
  return errors
}

/** The body Zoho's form posts: its hidden values, then each field under Zoho's name, cut to its length. */
export function zohoFieldsBody<K extends string>(
  hidden: Readonly<Record<string, string>>,
  fields: Readonly<Record<K, ZohoField>>,
  values: Record<K, string>,
): URLSearchParams {
  const body = new URLSearchParams({ ...hidden })
  for (const key of Object.keys(fields) as K[]) {
    const { name, maxLength } = fields[key]
    const value = values[key].trim()
    body.set(name, maxLength ? value.slice(0, maxLength) : value)
  }
  return body
}
