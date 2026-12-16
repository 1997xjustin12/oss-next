import { FOR_SALE_FAQ_DEFAULT, FOR_SALE_STATES_DEFAULT, FOR_SALE_ACCESSORIES_DEFAULT, FOR_SALE_CONDITIONS_DEFAULT, FOR_SALE_HOW_TO_BUY_DEFAULT, FOR_SALE_PAGE_DEFAULT, FOR_SALE_QUOTE_DEFAULT, FOR_SALE_SIZES_DEFAULT, FOR_SALE_SECTION_DEFAULTS, FOR_SALE_SPECIALS_DEFAULT, FOR_SALE_SECTION_ORDER, FOR_SALE_TOP_BAR_DEFAULT, hasForSaleSettings } from '@/lib/data/forSalePageTemplate'
import { conformTopBar } from '@/lib/rentalPageValidate'
import { isSafeHref, conformApplication, conformChecks, conformConfigurator, conformHero, conformImage, conformLink, conformReviews, conformSteps, conformTrustedBy, conformVideo, hexOr, textOr } from '@/lib/rtoPageValidate'
import { conformSectionList } from '@/lib/sectionTemplate'
import type { ForSalePageTemplate, ForSaleSectionInstance, ForSaleSectionProps, ForSaleSectionType, ForSaleSpecialsProps, ForSaleTopBarProps, ForSaleHowToBuyProps, ForSaleQuoteProps, ForSaleSizesColumn, ForSaleSizesLabel, ForSaleSizesProps, ForSaleCard, ForSaleCardsProps, ForSaleAccessoriesProps, ForSaleStatesProps, ForSaleFaqProps } from '@/types/forSalePage'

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

/** Lines of text: trimmed, empty ones dropped, at most `max`; none left: the base's. */
function lines(v: unknown, base: string[], max: number, maxLength: number): string[] {
  const out = Array.isArray(v) ? v.map((line) => textOr(line, '', maxLength, false)).filter(Boolean).slice(0, max) : []
  return out.length ? out : structuredClone(base)
}

function conformSizesLabel(raw: unknown, base: ForSaleSizesLabel): ForSaleSizesLabel {
  const r = obj(raw)
  return { label: textOr(r?.label, base.label, 60), note: textOr(r?.note, base.note, 60, false) }
}

function conformSizesColumn(raw: unknown, base: ForSaleSizesColumn): ForSaleSizesColumn {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  return {
    label: textOr(r.label, base.label, 30),
    exterior: textOr(r.exterior, base.exterior, 80, false),
    interior: textOr(r.interior, base.interior, 80, false),
    uses: lines(r.uses, base.uses, 8, 200),
  }
}

/** The size table's words and colours (the prices are live, not stored). */
export function conformSizes(raw: unknown, base: ForSaleSizesProps = FOR_SALE_SIZES_DEFAULT): ForSaleSizesProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const labels = obj(r.labels)
  const readMore = obj(r.readMore)
  return {
    heading: textOr(r.heading, base.heading, 120),
    headingColor: hexOr(r.headingColor, base.headingColor),
    accentColor: hexOr(r.accentColor, base.accentColor),
    labels: {
      feature: textOr(labels?.feature, base.labels.feature, 40, false),
      price: conformSizesLabel(labels?.price, base.labels.price),
      exterior: conformSizesLabel(labels?.exterior, base.labels.exterior),
      interior: conformSizesLabel(labels?.interior, base.labels.interior),
      uses: conformSizesLabel(labels?.uses, base.labels.uses),
    },
    standard20: conformSizesColumn(r.standard20, base.standard20),
    standard40: conformSizesColumn(r.standard40, base.standard40),
    highCube40: conformSizesColumn(r.highCube40, base.highCube40),
    footnote: textOr(r.footnote, base.footnote, 200, false),
    // An empty label hides the link; its target is kept for when it comes back.
    readMore: { label: textOr(readMore?.label, base.readMore.label, 80, false), href: conformLink(readMore, base.readMore).href },
    shadeColor: hexOr(r.shadeColor, base.shadeColor),
  }
}

function conformCard(raw: unknown, base: ForSaleCard | undefined): ForSaleCard {
  const r = obj(raw)
  const href = typeof r?.href === 'string' ? r.href.trim() : ''
  return {
    // null: no photo; a bad link: none.
    image: r?.image == null ? null : conformImage(r.image),
    title: textOr(r?.title, '', 60, false),
    body: textOr(r?.body, '', 400, false),
    // Empty: the card is not a link. A link that isn't safe falls back to the base's (or none).
    href: href === '' ? '' : isSafeHref(href) ? href : (base?.href ?? ''),
  }
}

/** The card sections (conditions, types): one to four cards, each with a title; none left: the base's. */
export function conformCards(raw: unknown, base: ForSaleCardsProps = FOR_SALE_CONDITIONS_DEFAULT): ForSaleCardsProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const readMore = obj(r.readMore)
  const cards = Array.isArray(r.cards)
    ? r.cards.map((card, i) => conformCard(card, base.cards[i])).filter((card) => card.title).slice(0, 4)
    : []
  return {
    heading: textOr(r.heading, base.heading, 120),
    headingColor: hexOr(r.headingColor, base.headingColor),
    accentColor: hexOr(r.accentColor, base.accentColor),
    background: hexOr(r.background, base.background),
    cardColor: hexOr(r.cardColor, base.cardColor),
    cards: cards.length ? cards : structuredClone(base.cards),
    // An empty label hides the link; its target is kept for when it comes back.
    readMore: { label: textOr(readMore?.label, base.readMore.label, 80, false), href: conformLink(readMore, base.readMore).href },
  }
}

/** The accessory row: up to four product ids (digits only, each once). The products themselves are read live. */
export function conformAccessories(raw: unknown, base: ForSaleAccessoriesProps = FOR_SALE_ACCESSORIES_DEFAULT): ForSaleAccessoriesProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const cta = obj(r.cta)
  const ids = Array.isArray(r.products)
    ? [...new Set(r.products.map((id) => (typeof id === 'number' ? String(id) : typeof id === 'string' ? id.trim() : '')).filter((id) => /^\d{1,12}$/.test(id)))].slice(0, 4)
    : structuredClone(base.products)
  return {
    heading: textOr(r.heading, base.heading, 120),
    headingColor: hexOr(r.headingColor, base.headingColor),
    accentColor: hexOr(r.accentColor, base.accentColor),
    background: hexOr(r.background, base.background),
    products: ids,
    productButtonLabel: textOr(r.productButtonLabel, base.productButtonLabel, 30, false),
    // An empty label hides the button; its link is kept for when it comes back.
    cta: { label: textOr(cta?.label, base.cta.label, 60, false), href: conformLink(cta, base.cta).href },
    buttonColor: hexOr(r.buttonColor, base.buttonColor),
    buttonTextColor: hexOr(r.buttonTextColor, base.buttonTextColor),
  }
}

/** The states band's words; the eyebrow and the line may be emptied, the heading may not. */
export function conformStates(raw: unknown, base: ForSaleStatesProps = FOR_SALE_STATES_DEFAULT): ForSaleStatesProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  return {
    eyebrow: textOr(r.eyebrow, base.eyebrow, 40, false),
    heading: textOr(r.heading, base.heading, 120),
    text: textOr(r.text, base.text, 300, false),
  }
}

/** The FAQ: up to 30 questions, each with a question and an answer (one missing either is dropped). */
export function conformFaq(raw: unknown, base: ForSaleFaqProps = FOR_SALE_FAQ_DEFAULT): ForSaleFaqProps {
  const r = obj(raw)
  if (!r || !Array.isArray(r.items)) return structuredClone(base)
  const items = r.items.flatMap((item) => {
    const i = obj(item)
    const question = typeof i?.question === 'string' ? i.question.replace(/\s+/g, ' ').trim().slice(0, 200) : ''
    const answer = typeof i?.answer === 'string' ? i.answer.replace(/\r\n/g, '\n').trim().slice(0, 3000) : ''
    return question && answer ? [{ question, answer }] : []
  })
  return { items: items.slice(0, 30) }
}

/** Each editable section's check, by type. */
const CONFORM: { [K in keyof ForSaleSectionProps]: (raw: unknown, base: ForSaleSectionProps[K]) => ForSaleSectionProps[K] } = {
  hero: conformHero,
  checks: conformChecks,
  configurator: conformConfigurator,
  specials: conformSpecials,
  howToBuy: conformHowToBuy,
  quote: conformQuote,
  sizes: conformSizes,
  conditions: conformCards,
  types: conformCards,
  accessories: conformAccessories,
  reviews: conformReviews,
  states: conformStates,
  trustedBy: conformTrustedBy,
  video: conformVideo,
  faq: conformFaq,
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
