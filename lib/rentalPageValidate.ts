import { RENTAL_CARDS_DEFAULT, RENTAL_CLOSING_DEFAULT, RENTAL_COMPARE_DEFAULT, RENTAL_OFFER_DEFAULT, RENTAL_SELF_STORAGE_DEFAULT, RENTAL_PAGE_DEFAULT, RENTAL_SECTION_DEFAULTS, RENTAL_SECTION_ORDER, RENTAL_STEPS_DEFAULT, RENTAL_TOP_BAR_DEFAULT, hasRentalSettings } from '@/lib/data/rentalPageTemplate'
import { conformApplication, conformChecks, conformConfigurator, conformHero, conformImage, conformLink, conformReviews, conformSteps, conformTrustedBy, conformVideo, hexOr, textOr } from '@/lib/rtoPageValidate'
import { RENTAL_CARD_SPECS, RENTAL_POINT_ICONS } from '@/types/rentalPage'
import type { RentalCard, RentalCardSpec, RentalCardsProps, RentalClosingProps, RentalCompareColumn, RentalCompareProps, RentalOfferProps, RentalPageTemplate, RentalPointIcon, RentalSectionInstance, RentalSectionProps, RentalSectionType, RentalSelfStoragePoint, RentalSelfStorageProps, RentalStepsProps, RentalTopBarProps } from '@/types/rentalPage'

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

export function conformOffer(raw: unknown, base: RentalOfferProps = RENTAL_OFFER_DEFAULT): RentalOfferProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  return {
    heading: textOr(r.heading, base.heading, 120),
    subheading: textOr(r.subheading, base.subheading, 200, false),
    cta: conformLink(r.cta, base.cta),
    background: hexOr(r.background, base.background),
    textColor: hexOr(r.textColor, base.textColor),
    buttonColor: hexOr(r.buttonColor, base.buttonColor),
    buttonTextColor: hexOr(r.buttonTextColor, base.buttonTextColor),
  }
}

export function conformRentalSteps(raw: unknown, base: RentalStepsProps = RENTAL_STEPS_DEFAULT): RentalStepsProps {
  const r = obj(raw)
  const zip = obj(r?.zip)
  return {
    ...conformSteps(raw, base),
    zip: {
      show: typeof zip?.show === 'boolean' ? zip.show : base.zip.show,
      placeholder: textOr(zip?.placeholder, base.zip.placeholder, 40),
      buttonLabel: textOr(zip?.buttonLabel, base.zip.buttonLabel, 40),
    },
  }
}

export const MAX_COMPARE_LINES = 8

/** Lines of text: trimmed, empty ones dropped, at most `max`. An empty list is allowed (the cell is then empty). */
function lines(v: unknown, base: readonly string[], max: number, maxLength: number): string[] {
  if (!Array.isArray(v)) return [...base]
  return v.map((line) => textOr(line, '', maxLength, false)).filter(Boolean).slice(0, max)
}

function conformCompareColumn(raw: unknown, base: RentalCompareColumn): RentalCompareColumn {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  return {
    label: textOr(r.label, base.label, 30),
    benefits: lines(r.benefits, base.benefits, MAX_COMPARE_LINES, 200),
    uses: lines(r.uses, base.uses, MAX_COMPARE_LINES, 200),
  }
}

export function conformCompare(raw: unknown, base: RentalCompareProps = RENTAL_COMPARE_DEFAULT): RentalCompareProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const labels = obj(r.labels)
  const readMore = obj(r.readMore)
  return {
    heading: textOr(r.heading, base.heading, 120),
    subheading: textOr(r.subheading, base.subheading, 200, false),
    accentColor: hexOr(r.accentColor, base.accentColor),
    labels: {
      pricing: textOr(labels?.pricing, base.labels.pricing, 60),
      benefits: textOr(labels?.benefits, base.labels.benefits, 60),
      uses: textOr(labels?.uses, base.labels.uses, 60),
    },
    rent: conformCompareColumn(r.rent, base.rent),
    buy: conformCompareColumn(r.buy, base.buy),
    rto: conformCompareColumn(r.rto, base.rto),
    footnotes: lines(r.footnotes, base.footnotes, 5, 200),
    // An empty label hides the link; its address is kept for when it comes back.
    readMore: { label: textOr(readMore?.label, base.readMore.label, 80, false), href: conformLink(readMore, base.readMore).href },
    shadeColor: hexOr(r.shadeColor, base.shadeColor),
  }
}

export const MAX_SELF_STORAGE_POINTS = 6

const isPointIcon = (v: unknown): v is RentalPointIcon => (RENTAL_POINT_ICONS as readonly unknown[]).includes(v)

function conformPoint(raw: unknown, base: RentalSelfStoragePoint | undefined): RentalSelfStoragePoint | null {
  const r = obj(raw)
  if (!r) return null
  const title = textOr(r.title, '', 80, false)
  const body = textOr(r.body, '', 600, false)
  // A point with no words is dropped, not shown as an empty row.
  if (!title && !body) return null
  return { icon: isPointIcon(r.icon) ? r.icon : (base?.icon ?? 'check'), title, body }
}

export function conformSelfStorage(raw: unknown, base: RentalSelfStorageProps = RENTAL_SELF_STORAGE_DEFAULT): RentalSelfStorageProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const readMore = obj(r.readMore)
  const points = Array.isArray(r.points)
    ? r.points.map((p, i) => conformPoint(p, base.points[i])).filter((p): p is RentalSelfStoragePoint => !!p).slice(0, MAX_SELF_STORAGE_POINTS)
    : []
  return {
    heading: textOr(r.heading, base.heading, 160),
    // null: removed on purpose; missing: the base's; a bad link: none.
    image: r.image === null ? null : r.image === undefined ? structuredClone(base.image) : conformImage(r.image),
    points: points.length ? points : structuredClone(base.points),
    readMore: { label: textOr(readMore?.label, base.readMore.label, 80, false), href: conformLink(readMore, base.readMore).href },
    accentColor: hexOr(r.accentColor, base.accentColor),
    iconBackground: hexOr(r.iconBackground, base.iconBackground),
    headingColor: hexOr(r.headingColor, base.headingColor),
    textColor: hexOr(r.textColor, base.textColor),
  }
}

const isCardSpec = (v: unknown): v is RentalCardSpec => (RENTAL_CARD_SPECS as readonly unknown[]).includes(v)

function conformCard(raw: unknown): RentalCard | null {
  const r = obj(raw)
  if (!r || !isCardSpec(r.spec)) return null
  return {
    spec: r.spec,
    title: textOr(r.title, '', 100, false),
    body: textOr(r.body, '', 300, false),
    buttonLabel: textOr(r.buttonLabel, 'View Container', 30),
    image: r.image === null || r.image === undefined ? null : conformImage(r.image),
  }
}

export function conformCards(raw: unknown, base: RentalCardsProps = RENTAL_CARDS_DEFAULT): RentalCardsProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const cards: RentalCard[] = []
  if (Array.isArray(r.cards)) {
    for (const item of r.cards) {
      const card = conformCard(item)
      // Each container once: a second card for it would show the same price and link.
      if (card && card.title && !cards.some((c) => c.spec === card.spec)) cards.push(card)
    }
  }
  return {
    heading: textOr(r.heading, base.heading, 120),
    intro: textOr(r.intro, base.intro, 400, false),
    cards: cards.length ? cards.slice(0, RENTAL_CARD_SPECS.length) : structuredClone(base.cards),
    buttonLabel: textOr(r.buttonLabel, base.buttonLabel, 60),
  }
}

/** The closing banner's photo heights, px: desktop and tablet (the band is 140 px tall). */
export const CLOSING_IMAGE_HEIGHT = { desktop: { min: 120, max: 320 }, tablet: { min: 100, max: 260 } } as const

/** A whole number of px within [min, max]; anything else, the fallback. */
function pxOr(v: unknown, fallback: number, { min, max }: { min: number; max: number }): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback
}

export function conformClosing(raw: unknown, base: RentalClosingProps = RENTAL_CLOSING_DEFAULT): RentalClosingProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const cta = obj(r.cta)
  return {
    heading: textOr(r.heading, base.heading, 120),
    // An empty label hides the button; its link is kept for when it comes back.
    cta: { label: textOr(cta?.label, base.cta.label, 40, false), href: conformLink(cta, base.cta).href },
    // null: removed on purpose; missing: the base's; a bad link: none.
    image: r.image === null ? null : r.image === undefined ? structuredClone(base.image) : conformImage(r.image),
    imageHeight: {
      desktop: pxOr(obj(r.imageHeight)?.desktop, base.imageHeight.desktop, CLOSING_IMAGE_HEIGHT.desktop),
      tablet: pxOr(obj(r.imageHeight)?.tablet, base.imageHeight.tablet, CLOSING_IMAGE_HEIGHT.tablet),
    },
    background: hexOr(r.background, base.background),
    headingColor: hexOr(r.headingColor, base.headingColor),
    buttonColor: hexOr(r.buttonColor, base.buttonColor),
    buttonTextColor: hexOr(r.buttonTextColor, base.buttonTextColor),
  }
}

/** Each editable section's check, by type. */
const CONFORM: { [K in keyof RentalSectionProps]: (raw: unknown, base: RentalSectionProps[K]) => RentalSectionProps[K] } = {
  hero: conformHero,
  checks: conformChecks,
  configurator: conformConfigurator,
  offer: conformOffer,
  steps: conformRentalSteps,
  form: conformApplication,
  compare: conformCompare,
  selfStorage: conformSelfStorage,
  reviews: conformReviews,
  featured: conformCards,
  trustedBy: conformTrustedBy,
  video: conformVideo,
  closing: conformClosing,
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
