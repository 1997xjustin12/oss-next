const BOX = [
  'flex h-full min-h-10 cursor-pointer flex-col items-center justify-center rounded-[2px] border px-2 py-1.5 text-center text-[13px] leading-tight transition-colors',
  'border-neutral-500 bg-white text-theme-dark hover:border-[#123d5f] dark:border-neutral-500 dark:bg-neutral-900 dark:text-neutral-100',
  'peer-checked:border-[#123d5f] peer-checked:bg-[#123d5f] peer-checked:text-white dark:peer-checked:border-sky-700 dark:peer-checked:bg-sky-800',
  'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#123d5f]',
  'peer-disabled:cursor-not-allowed peer-disabled:border-neutral-200 peer-disabled:bg-neutral-100 peer-disabled:text-neutral-400 peer-disabled:hover:border-neutral-200',
  'dark:peer-disabled:border-neutral-800 dark:peer-disabled:bg-neutral-800/60 dark:peer-disabled:text-neutral-500',
].join(' ')

type Option = {
  value: string
  label: string
  /** A second line, e.g. the term's monthly price. Part of the radio's label. */
  detail?: string
}

type Props = {
  name: string
  legend: string
  options: readonly Option[]
  value: string | null
  /** Values that can be picked; the rest are disabled. */
  available: ReadonlySet<string>
  onChange: (value: string) => void
  /** Disable the whole group, e.g. while products load. */
  disabled?: boolean
  className?: string
}

/**
 * One configurator choice as a row of boxes, the chosen one filled navy
 * (2026 redesign). A real radio group, so arrow keys move between options and
 * a screen reader announces the group and each option's state. An option the
 * depot doesn't stock is `disabled`, not only greyed out, so it can't be
 * picked by mouse or keyboard.
 */
export function ConfiguratorOptionGroup({ name, legend, options, value, available, onChange, disabled = false, className }: Props) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 text-[13px] text-theme-dark dark:text-neutral-300">{legend}</legend>
      <div className={`grid gap-3 ${className ?? ''}`}>
        {options.map((option) => {
          const id = `${name}-${option.value}`
          const unavailable = !available.has(option.value)
          return (
            <div key={option.value}>
              <input
                type="radio"
                id={id}
                name={name}
                value={option.value}
                checked={value === option.value}
                disabled={unavailable}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              <label htmlFor={id} className={BOX}>
                {/* With a price under it (the terms, four abreast), the label
                    shrinks on phones rather than wrapping. */}
                <span className={option.detail ? 'whitespace-nowrap text-[11px]' : undefined}>{option.label}</span>
                {option.detail && <span className="text-base font-semibold">{option.detail}</span>}
                {unavailable && <span className="sr-only"> (not available at this location)</span>}
              </label>
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}
