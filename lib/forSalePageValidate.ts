import { FOR_SALE_PAGE_DEFAULT, FOR_SALE_SECTION_DEFAULTS, FOR_SALE_SECTION_ORDER, FOR_SALE_TOP_BAR_DEFAULT, hasForSaleSettings } from '@/lib/data/forSalePageTemplate'
import { conformTopBar } from '@/lib/rentalPageValidate'
import { conformChecks, conformConfigurator, conformHero } from '@/lib/rtoPageValidate'
import { conformSectionList } from '@/lib/sectionTemplate'
import type { ForSalePageTemplate, ForSaleSectionInstance, ForSaleSectionProps, ForSaleSectionType, ForSaleTopBarProps } from '@/types/forSalePage'

/**
 * Checks the for-sale page's template (types/forSalePage.ts) field by field,
 * on every read and on every save: a stored record that is old, partial or
 * hand-edited still renders, each bad field falling back to its default
 * rather than breaking the page. The sections shared with the rental and
 * rent-to-own pages use their checks, with this page's defaults. Pure, unit-tested.
 */

type Raw = Record<string, unknown>
const obj = (v: unknown): Raw | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : null)

/** Each editable section's check, by type. */
const CONFORM: { [K in keyof ForSaleSectionProps]: (raw: unknown, base: ForSaleSectionProps[K]) => ForSaleSectionProps[K] } = {
  hero: conformHero,
  checks: conformChecks,
  configurator: conformConfigurator,
}

export function conformForSaleTopBar(raw: unknown, base: ForSaleTopBarProps = FOR_SALE_TOP_BAR_DEFAULT): ForSaleTopBarProps {
  return conformTopBar(raw, base)
}

/**
 * The template: the top bar, and the known sections in the saved order, each
 * once (lib/sectionTemplate.ts). `base` is what fields fall back to (the
 * stored record when saving, else the default).
 */
export function conformForSalePage(raw: unknown, base: ForSalePageTemplate = FOR_SALE_PAGE_DEFAULT): ForSalePageTemplate {
  const r = obj(raw)
  const sections = conformSectionList<ForSaleSectionType, ForSaleSectionInstance['props']>(r?.sections, {
    order: FOR_SALE_SECTION_ORDER,
    baseOf: (type) => base.sections.find((s) => s.type === type) ?? FOR_SALE_PAGE_DEFAULT.sections.find((s) => s.type === type)!,
    conform: (type, rawProps, fallback) => {
      if (!hasForSaleSettings(type)) return undefined
      const conform = CONFORM[type] as (raw: unknown, base: unknown) => ForSaleSectionInstance['props']
      return conform(rawProps, fallback ?? FOR_SALE_SECTION_DEFAULTS[type])
    },
  })
  return { topBar: conformForSaleTopBar(r?.topBar, base.topBar), sections: sections as ForSaleSectionInstance[] }
}

/** A section's settings in a template (always present after conformForSalePage). */
export function forSalePropsOf<K extends keyof ForSaleSectionProps>(template: ForSalePageTemplate, type: K): ForSaleSectionProps[K] {
  return (template.sections.find((s) => s.type === type)?.props as ForSaleSectionProps[K] | undefined) ?? FOR_SALE_SECTION_DEFAULTS[type]
}
