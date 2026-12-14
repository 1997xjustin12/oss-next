import { RENTAL_PAGE_DEFAULT, RENTAL_SECTION_DEFAULTS, RENTAL_SECTION_ORDER, RENTAL_TOP_BAR_DEFAULT, hasRentalSettings } from '@/lib/data/rentalPageTemplate'
import { conformChecks, conformConfigurator, conformHero, hexOr, textOr } from '@/lib/rtoPageValidate'
import type { RentalPageTemplate, RentalSectionInstance, RentalSectionProps, RentalSectionType, RentalTopBarProps } from '@/types/rentalPage'

/**
 * Checks the rental page's template (types/rentalPage.ts) field by field, on
 * every read and on every save: a stored record that is old, partial or
 * hand-edited still renders, each bad field falling back to its default rather
 * than breaking the page. The sections shared with the rent-to-own page use
 * its checks (lib/rtoPageValidate.ts), with this page's defaults. Pure, unit-tested.
 */

type Raw = Record<string, unknown>
const obj = (v: unknown): Raw | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : null)

export const MAX_TOP_BAR_TEXT = 120

export function conformTopBar(raw: unknown, base: RentalTopBarProps = RENTAL_TOP_BAR_DEFAULT): RentalTopBarProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  return {
    // Never empty: an empty bar is a yellow stripe. The text is the bar's point.
    text: textOr(r.text, base.text, MAX_TOP_BAR_TEXT),
    background: hexOr(r.background, base.background),
    textColor: hexOr(r.textColor, base.textColor),
  }
}

/** Each editable section's check, by type. */
const CONFORM: { [K in keyof RentalSectionProps]: (raw: unknown, base: RentalSectionProps[K]) => RentalSectionProps[K] } = {
  hero: conformHero,
  checks: conformChecks,
  configurator: conformConfigurator,
}

const isType = (v: unknown): v is RentalSectionType => (RENTAL_SECTION_ORDER as readonly unknown[]).includes(v)

/**
 * The template: the top bar, and the known sections in the saved order, each
 * once. A section the record lacks (one added to the code since) goes in after
 * the section it follows in the code's order, shown. `base` is what fields
 * fall back to (the stored record when saving, else the default).
 */
export function conformRentalPage(raw: unknown, base: RentalPageTemplate = RENTAL_PAGE_DEFAULT): RentalPageTemplate {
  const r = obj(raw)
  const list = Array.isArray(r?.sections) ? r.sections : []
  const baseOf = (type: RentalSectionType) =>
    base.sections.find((s) => s.type === type) ?? RENTAL_PAGE_DEFAULT.sections.find((s) => s.type === type)!
  const seen = new Set<RentalSectionType>()
  const sections: RentalSectionInstance[] = []

  const build = (type: RentalSectionType, item: Raw | null): RentalSectionInstance => {
    const fallback = baseOf(type)
    const section: RentalSectionInstance = { id: type, type, enabled: typeof item?.enabled === 'boolean' ? item.enabled : fallback.enabled }
    if (hasRentalSettings(type)) {
      const conform = CONFORM[type] as (raw: unknown, base: unknown) => RentalSectionInstance['props']
      section.props = conform(item ? item.props : undefined, fallback.props ?? RENTAL_SECTION_DEFAULTS[type])
    }
    return section
  }

  for (const entry of list) {
    const item = obj(entry)
    if (!item || !isType(item.type) || seen.has(item.type)) continue
    seen.add(item.type)
    sections.push(build(item.type, item))
  }
  RENTAL_SECTION_ORDER.forEach((type, i) => {
    if (seen.has(type)) return
    const section = build(type, list.length ? null : (obj(baseOf(type)) as Raw))
    // After the nearest section before it in the code's order (first if none).
    const before = RENTAL_SECTION_ORDER.slice(0, i).reverse()
    const at = before.reduce((found, prev) => (found >= 0 ? found : sections.findIndex((s) => s.type === prev)), -1)
    sections.splice(at + 1, 0, section)
    seen.add(type)
  })
  return { topBar: conformTopBar(r?.topBar, base.topBar), sections }
}

/** A section's settings in a template (always present after conformRentalPage). */
export function rentalPropsOf<K extends keyof RentalSectionProps>(template: RentalPageTemplate, type: K): RentalSectionProps[K] {
  return (template.sections.find((s) => s.type === type)?.props as RentalSectionProps[K] | undefined) ?? RENTAL_SECTION_DEFAULTS[type]
}

/** Whether two top bars read and look the same (Publish refreshes every page's bar only when they don't). */
export function sameTopBar(a: RentalTopBarProps, b: RentalTopBarProps): boolean {
  return a.text === b.text && a.background === b.background && a.textColor === b.textColor
}
