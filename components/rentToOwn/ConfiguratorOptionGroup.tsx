/** Square boxes, the chosen one filled navy: the 2026 Figma design. */
const FIGMA_BOX = [
  'flex h-full min-h-10 cursor-pointer flex-col items-center justify-center rounded-[2px] border px-2 py-1.5 text-center text-[13px] leading-tight transition-colors',
  'border-neutral-500 bg-white text-theme-dark hover:border-[#123d5f] dark:border-neutral-500 dark:bg-neutral-900 dark:text-neutral-100',
  'peer-checked:border-[#123d5f] peer-checked:bg-[#123d5f] peer-checked:text-white dark:peer-checked:border-sky-700 dark:peer-checked:bg-sky-800',
  'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#123d5f]',
  'peer-disabled:cursor-not-allowed peer-disabled:border-neutral-200 peer-disabled:bg-neutral-100 peer-disabled:text-neutral-400 peer-disabled:hover:border-neutral-200',
  'dark:peer-disabled:border-neutral-800 dark:peer-disabled:bg-neutral-800/60 dark:peer-disabled:text-neutral-500',
].join(' ')

/**
 * The product page's option keys (OptionBtn in
 * app/(market)/product/[slug]/_components/ProductInfoPanelV2.tsx), on this
 * radio group: light grey keys; the chosen one outlined red on a phone and,
 * from 640 px, the dark bevelled key. Keep the two in step.
 */
const PDP_BOX = [
  'flex h-full min-h-10 cursor-pointer flex-col items-center justify-center gap-0.5 rounded border px-2 py-1.5 text-center leading-tight transition-colors sm:rounded-[5px] sm:px-3.5 sm:py-2',
  'border-[#DEDEDE] bg-[#F5F5F5] text-[#3A3A3A] hover:bg-[#EBEBEB] sm:border-[#E4E4E4] sm:bg-linear-to-b sm:from-[#FDFDFD] sm:to-[#F1F1F1] sm:text-[#4A4A4A] sm:hover:from-[#F6F6F6] sm:hover:to-[#E9E9E9]',
  'dark:border-neutral-700 dark:bg-neutral-800 dark:text-gray-100',
  'peer-checked:border-theme-primary peer-checked:bg-theme-bg peer-checked:text-theme-primary',
  'sm:peer-checked:border-transparent sm:peer-checked:bg-none sm:peer-checked:bg-[#474747] sm:peer-checked:text-white',
  'sm:peer-checked:shadow-[0_0_0_1px_rgba(71,71,71,0.10),inset_-2px_0_0_0_rgba(255,255,255,0.20),inset_2px_0_0_0_rgba(255,255,255,0.20),inset_0_4px_0_-1px_rgba(255,255,255,0.20),inset_0_-2px_0_1px_rgba(0,0,0,0.20),inset_0_0_0_0.5px_rgba(0,0,0,0.15)]',
  'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-theme-primary',
  'peer-disabled:cursor-not-allowed peer-disabled:border-theme-border peer-disabled:bg-none peer-disabled:bg-theme-bg peer-disabled:opacity-35 peer-disabled:hover:bg-theme-bg',
].join(' ')

/** Which look the boxes take (Admin → Rent-To-Own Page → Configurator). */
export type OptionStyle = 'figma' | 'pdp'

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
  /** The boxes' look. Default the Figma design's. */
  look?: OptionStyle
  className?: string
}

/**
 * One configurator choice as a row of boxes: the chosen one filled navy (the
 * 2026 design), or the product page's keys (`look="pdp"`). A real radio group, so arrow keys move between options and
 * a screen reader announces the group and each option's state. An option the
 * depot doesn't stock is `disabled`, not only greyed out, so it can't be
 * picked by mouse or keyboard.
 */
export function ConfiguratorOptionGroup({ name, legend, options, value, available, onChange, disabled = false, look = 'figma', className }: Props) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 text-[13px] text-theme-dark dark:text-neutral-300">{legend}</legend>
      <div className={`grid gap-3 ${className ?? ''}`}>
        {options.map((option) => {
          const id = `${name}-${option.value}`
          const unavailable = !available.has(option.value)
          const chosen = value === option.value
          return (
            <div key={option.value}>
              <input
                type="radio"
                id={id}
                name={name}
                value={option.value}
                checked={chosen}
                disabled={unavailable}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              <label htmlFor={id} className={look === 'pdp' ? PDP_BOX : FIGMA_BOX}>
                {/* With a price under it (the terms, four abreast), the label
                    shrinks on phones rather than wrapping. */}
                {look === 'pdp' ? (
                  <>
                    <span className={`text-[12px] font-bold sm:text-[13px] ${option.detail ? 'whitespace-nowrap' : ''}`}>{option.label}</span>
                    {/* As on the product page: red on the outlined phone key, gold on the dark one. */}
                    {option.detail && (
                      <span
                        className={`whitespace-nowrap text-[12px] font-semibold sm:text-[14px] sm:font-bold ${
                          chosen && !unavailable ? 'text-theme-primary sm:text-[#F5A623]' : 'text-[#666666] dark:text-gray-400'
                        }`}
                      >
                        {option.detail}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span className={option.detail ? 'whitespace-nowrap text-[11px]' : undefined}>{option.label}</span>
                    {option.detail && <span className="text-base font-semibold">{option.detail}</span>}
                  </>
                )}
                {unavailable && <span className="sr-only"> (not available at this location)</span>}
              </label>
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}
