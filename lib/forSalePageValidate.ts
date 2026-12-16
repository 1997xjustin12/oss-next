import { FOR_SALE_HOW_TO_BUY_DEFAULT, FOR_SALE_PAGE_DEFAULT, FOR_SALE_QUOTE_DEFAULT, FOR_SALE_SECTION_DEFAULTS, FOR_SALE_SPECIALS_DEFAULT, FOR_SALE_SECTION_ORDER, FOR_SALE_TOP_BAR_DEFAULT, hasForSaleSettings } from '@/lib/data/forSalePageTemplate'
import { conformTopBar } from '@/lib/rentalPageValidate'
import { conformApplication, conformChecks, conformConfigurator, conformHero, conformImage, conformLink, conformSteps, hexOr, textOr } from '@/lib/rtoPageValidate'
import { conformSectionList } from '@/lib/sectionTemplate'
import type { ForSalePageTemplate, ForSaleSectionInstance, ForSaleSectionProps, ForSaleSectionType, ForSaleSpecialsProps, ForSaleTopBarProps, ForSaleHowToBuyProps, ForSaleQuoteProps } from '@/types/forSalePage'

/**
 * Checks the for-sale page's template (types/forSalePage.ts) field by field,
 * on every read and on every save: a stored record that is old, partial or
 * hand-edited still renders, each bad field falling back to its default
 * rather than breaking the page. The sections shared with the rental and
 * rent-to-own pages use their checks, with this page's defaults. Pure, unit-tested.
 */

type Raw = Record<string, unknown>
const obj = (v: unknown): Raw | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : null)

const boolOr = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback)

export function conformSpecials(raw: unknown, base: ForSaleSpecialsProps = FOR_SALE_SPECIALS_DEFAULT): ForSaleSpecialsProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const badge = obj(r.badge)
  const band = obj(r.band)
  const cta = obj(r.cta)
  const glow = Number(r.glowStrength)
  return {
    // null: removed on purpose; missing: the base's; a bad link: none.
    image: r.image === null ? null : r.image === undefined ? structuredClone(base.image) : conformImage(r.image),
    fallbackColor: hexOr(r.fallbackColor, base.fallbackColor),
    textSide: r.textSide === 'left' || r.textSide === 'right' ? r.textSide : base.textSide,
    glowColor: hexOr(r.glowColor, base.glowColor),
    glowStrength: Number.isFinite(glow) ? Math.min(100, Math.max(0, Math.round(glow))) : base.glowStrength,
    badge: {
      show: boolOr(badge?.show, base.badge.show),
      text: textOr(badge?.text, base.badge.text, 40),
      background: hexOr(badge?.background, base.badge.background),
      color: hexOr(badge?.color, base.badge.color),
      starColor: hexOr(badge?.starColor, base.badge.starColor),
    },
    heading: textOr(r.heading, base.heading, 120),
    headingColor: hexOr(r.headingColor, base.headingColor),
    accentColor: hexOr(r.accentColor, base.accentColor),
    text: textOr(r.text, base.text, 200, false),
    textColor: hexOr(r.textColor, base.textColor),
    // An empty label hides the button; its link is kept for when it comes back.
    cta: { label: textOr(cta?.label, base.cta.label, 40, false), href: conformLink(cta, base.cta).href },
    buttonColor: hexOr(r.buttonColor, base.buttonColor),
    buttonTextColor: hexOr(r.buttonTextColor, base.buttonTextColor),
    band: {
      show: boolOr(band?.show, base.band.show),
      heading: textOr(band?.heading, base.band.heading, 160),
      note: textOr(band?.note, base.band.note, 160, false),
      background: hexOr(band?.background, base.band.background),
      textColor: hexOr(band?.textColor, base.band.textColor),
    },
  }
}

/** The steps (the RTO and rental pages' check), and the button under them. */
export function conformHowToBuy(raw: unknown, base: ForSaleHowToBuyProps = FOR_SALE_HOW_TO_BUY_DEFAULT): ForSaleHowToBuyProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const cta = obj(r.cta)
  return {
    ...conformSteps(r, base),
    // An empty label hides the button; its link is kept for when it comes back.
    cta: { label: textOr(cta?.label, base.cta.label, 80, false), href: conformLink(cta, base.cta).href },
    buttonColor: hexOr(r.buttonColor, base.buttonColor),
    buttonTextColor: hexOr(r.buttonTextColor, base.buttonTextColor),
  }
}

/** The panel's words (the RTO and rental pages' check), and the heading above it. */
export function conformQuote(raw: unknown, base: ForSaleQuoteProps = FOR_SALE_QUOTE_DEFAULT): ForSaleQuoteProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  return {
    ...conformApplication(r, base),
    title: textOr(r.title, base.title, 120),
    titleColor: hexOr(r.titleColor, base.titleColor),
    accentColor: hexOr(r.accentColor, base.accentColor),
  }
}

/** Each editable section's check, by type. */
const CONFORM: { [K in keyof ForSaleSectionProps]: (raw: unknown, base: ForSaleSectionProps[K]) => ForSaleSectionProps[K] } = {
  hero: conformHero,
  checks: conformChecks,
  configurator: conformConfigurator,
  specials: conformSpecials,
  howToBuy: conformHowToBuy,
  quote: conformQuote,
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
