import { SITE_IMAGE_HOSTS } from '@/config/media'
import { RTO_APPLICATION_SECTION_DEFAULT, RTO_CHECKS_DEFAULT, RTO_COMPARE_DEFAULT, RTO_CONFIGURATOR_DEFAULT, RTO_REVIEWS_DEFAULT, RTO_NEAR_ME_DEFAULT, RTO_TRUSTED_BY_DEFAULT, RTO_VIDEO_DEFAULT, RTO_HERO_DEFAULT, RTO_OFFER_DEFAULT, RTO_PAGE_DEFAULT, RTO_STEPS_DEFAULT, RTO_SECTION_DEFAULTS, RTO_SECTION_ORDER, hasRtoSettings } from '@/lib/data/rtoPageTemplate'
import { youtubeId } from '@/lib/gbpValidate'
import type { RtoAlign, RtoApplicationProps, RtoChecksProps, RtoCompareCard, RtoCompareProps, RtoConfiguratorProps, RtoOptionStyle, RtoReviewsProps, RtoNearMeProps, RtoTrustedByProps, RtoVideoProps, RtoHeroProps, RtoImage, RtoLink, RtoOfferProps, RtoPageTemplate, RtoSectionInstance, RtoSectionProps, RtoSectionType, RtoStepsProps } from '@/types/rtoPage'

/**
 * Checks the rent-to-own page's template (types/rtoPage.ts) field by field,
 * on every read and on every save: a stored record that is old, partial or
 * hand-edited still renders, each bad field falling back to its default
 * rather than breaking the page. Pure, unit-tested.
 */

export const MAX_HERO_IMAGES = 3

const ALIGNS: readonly RtoAlign[] = ['left', 'center', 'right']

type Raw = Record<string, unknown>
const obj = (v: unknown): Raw | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : null)

/** A hex colour, `#RRGGBB`, uppercased; else the fallback. */
export function hexOr(v: unknown, fallback: string): string {
  return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toUpperCase() : fallback
}

/** Trimmed text up to `max` characters; else the fallback (also for empty text when `required`). */
export function textOr(v: unknown, fallback: string, max: number, required = true): string {
  if (typeof v !== 'string') return fallback
  const s = v.trim()
  if (s.length > max) return fallback
  return s || (required ? fallback : '')
}

/** A link next/image can load: a site path, or https on one of the site's image hosts (Admin → Media's included). */
export function isSiteImage(src: string): boolean {
  if (src.startsWith('/') && !src.startsWith('//')) return true
  try {
    const url = new URL(src)
    return url.protocol === 'https:' && SITE_IMAGE_HOSTS.includes(url.hostname)
  } catch {
    return false
  }
}

const size = (v: unknown): number | undefined => (Number.isInteger(v) && (v as number) > 0 && (v as number) <= 10_000 ? (v as number) : undefined)

export function conformImage(raw: unknown): RtoImage | null {
  const r = obj(raw)
  const src = typeof r?.src === 'string' ? r.src.trim() : ''
  if (!r || !src || !isSiteImage(src)) return null
  const image: RtoImage = { src, alt: textOr(r.alt, '', 200, false) }
  const width = size(r.width)
  const height = size(r.height)
  if (width && height) Object.assign(image, { width, height })
  return image
}

export function conformHero(raw: unknown, base: RtoHeroProps = RTO_HERO_DEFAULT): RtoHeroProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const ribbon = obj(r.ribbon)
  const overlay = Number(r.overlay)
  return {
    images: Array.isArray(r.images) ? r.images.map(conformImage).filter((i): i is RtoImage => !!i).slice(0, MAX_HERO_IMAGES) : structuredClone(base.images),
    fallbackColor: hexOr(r.fallbackColor, base.fallbackColor),
    overlay: Number.isFinite(overlay) ? Math.min(90, Math.max(0, Math.round(overlay))) : base.overlay,
    ribbon: {
      show: typeof ribbon?.show === 'boolean' ? ribbon.show : base.ribbon.show,
      text: textOr(ribbon?.text, base.ribbon.text, 60),
      background: hexOr(ribbon?.background, base.ribbon.background),
      color: hexOr(ribbon?.color, base.ribbon.color),
    },
    heading: textOr(r.heading, base.heading, 120),
    subheading: textOr(r.subheading, base.subheading, 400, false),
    headingColor: hexOr(r.headingColor, base.headingColor),
    textColor: hexOr(r.textColor, base.textColor),
    highlightColor: hexOr(r.highlightColor, base.highlightColor),
    align: ALIGNS.includes(r.align as RtoAlign) ? (r.align as RtoAlign) : base.align,
  }
}

export const MAX_CHECK_ITEMS = 6

export function conformChecks(raw: unknown, base: RtoChecksProps = RTO_CHECKS_DEFAULT): RtoChecksProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const items = Array.isArray(r.items)
    ? r.items
        .map((item) => textOr(item, '', 80, false))
        .filter(Boolean)
        .slice(0, MAX_CHECK_ITEMS)
    : []
  return {
    // The strip with nothing in it is no strip: hide the section instead.
    items: items.length ? items : structuredClone(base.items),
    background: hexOr(r.background, base.background),
    textColor: hexOr(r.textColor, base.textColor),
    iconColor: hexOr(r.iconColor, base.iconColor),
  }
}

/** A button's destination: `#anchor` on this page, a site path, or `tel:`. No other sites, no scripts. */
export function isSafeHref(href: string): boolean {
  if (/^#[A-Za-z][\w-]*$/.test(href)) return true
  if (/^tel:\+?[\d\s().-]{7,20}$/.test(href)) return true
  return href.startsWith('/') && !href.startsWith('//') && !/[\s\\]/.test(href)
}

export function conformLink(raw: unknown, base: RtoLink): RtoLink {
  const r = obj(raw)
  const href = typeof r?.href === 'string' ? r.href.trim() : ''
  return { label: textOr(r?.label, base.label, 40), href: isSafeHref(href) ? href : base.href }
}

/** Lines of text: trimmed, empty ones dropped, at most `max`; none left: the base's. */
function linesOr(v: unknown, base: string[], max: number, maxLength: number): string[] {
  const lines = Array.isArray(v) ? v.map((line) => textOr(line, '', maxLength, false)).filter(Boolean).slice(0, max) : []
  return lines.length ? lines : structuredClone(base)
}

export const MAX_OFFER_POINTS = 4

export function conformOffer(raw: unknown, base: RtoOfferProps = RTO_OFFER_DEFAULT): RtoOfferProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  return {
    heading: textOr(r.heading, base.heading, 160),
    footnote: textOr(r.footnote, base.footnote, 300, false),
    points: linesOr(r.points, base.points, MAX_OFFER_POINTS, 160),
    cta: conformLink(r.cta, base.cta),
    background: hexOr(r.background, base.background),
    textColor: hexOr(r.textColor, base.textColor),
    iconColor: hexOr(r.iconColor, base.iconColor),
    buttonColor: hexOr(r.buttonColor, base.buttonColor),
    buttonTextColor: hexOr(r.buttonTextColor, base.buttonTextColor),
  }
}

export const MIN_STEPS = 2
export const MAX_STEPS = 6

export function conformSteps(raw: unknown, base: RtoStepsProps = RTO_STEPS_DEFAULT): RtoStepsProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const steps = Array.isArray(r.steps)
    ? r.steps
        .map((step) => {
          const s = obj(step)
          return { title: textOr(s?.title, '', 80, false), body: textOr(s?.body, '', 300, false) }
        })
        .filter((step) => step.title)
        .slice(0, MAX_STEPS)
    : []
  return {
    eyebrow: textOr(r.eyebrow, base.eyebrow, 60, false),
    heading: textOr(r.heading, base.heading, 120),
    // Fewer than two is no process: keep what there was.
    steps: steps.length >= MIN_STEPS ? steps : structuredClone(base.steps),
    accentColor: hexOr(r.accentColor, base.accentColor),
    circleColor: hexOr(r.circleColor, base.circleColor),
    // Records saved before the switch existed keep the RTO look.
    highlightFirst: typeof r.highlightFirst === 'boolean' ? r.highlightFirst : (base.highlightFirst ?? true),
    headingColor: hexOr(r.headingColor, base.headingColor),
    textColor: hexOr(r.textColor, base.textColor),
  }
}

export const MAX_APPLICATION_POINTS = 6

export function conformApplication(raw: unknown, base: RtoApplicationProps = RTO_APPLICATION_SECTION_DEFAULT): RtoApplicationProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  return {
    heading: textOr(r.heading, base.heading, 120),
    body: textOr(r.body, base.body, 600, false),
    // An empty list is allowed here: the panel reads fine without points.
    points: Array.isArray(r.points) ? r.points.map((p) => textOr(p, '', 120, false)).filter(Boolean).slice(0, MAX_APPLICATION_POINTS) : structuredClone(base.points),
    background: hexOr(r.background, base.background),
    textColor: hexOr(r.textColor, base.textColor),
  }
}

export const MAX_COMPARE_POINTS = 6

function conformCompareCard(raw: unknown, base: RtoCompareCard): RtoCompareCard {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const points = Array.isArray(r.points)
    ? r.points
        .map((point) => {
          const p = obj(point)
          return { title: textOr(p?.title, '', 60, false), body: textOr(p?.body, '', 400, false) }
        })
        .filter((point) => point.title || point.body)
        .slice(0, MAX_COMPARE_POINTS)
    : structuredClone(base.points)
  return {
    badge: textOr(r.badge, base.badge, 20, false),
    badgeColor: hexOr(r.badgeColor, base.badgeColor),
    image: r.image === null ? null : r.image === undefined ? structuredClone(base.image) : conformImage(r.image),
    title: textOr(r.title, base.title, 80),
    subtitle: textOr(r.subtitle, base.subtitle, 120, false),
    points,
    buttonLabel: textOr(r.buttonLabel, base.buttonLabel, 40),
  }
}

export function conformCompare(raw: unknown, base: RtoCompareProps = RTO_COMPARE_DEFAULT): RtoCompareProps {
  const r = obj(raw)
  if (!r) return structuredClone(base)
  const readMore = obj(r.readMore)
  const label = textOr(readMore?.label, base.readMore.label, 80, false)
  return {
    heading: textOr(r.heading, base.heading, 120),
    accentColor: hexOr(r.accentColor, base.accentColor),
    newCard: conformCompareCard(r.newCard, base.newCard),
    usedCard: conformCompareCard(r.usedCard, base.usedCard),
    buttonColor: hexOr(r.buttonColor, base.buttonColor),
    buttonTextColor: hexOr(r.buttonTextColor, base.buttonTextColor),
    // An empty label hides the link; its address is kept for when it comes back.
    readMore: { label, href: conformLink(readMore, base.readMore).href },
  }
}

export function conformReviews(raw: unknown, base: RtoReviewsProps = RTO_REVIEWS_DEFAULT): RtoReviewsProps {
  const r = obj(raw)
  return { heading: textOr(r?.heading, base.heading, 120) }
}

export function conformNearMe(raw: unknown, base: RtoNearMeProps = RTO_NEAR_ME_DEFAULT): RtoNearMeProps {
  const r = obj(raw)
  return {
    heading: textOr(r?.heading, base.heading, 120),
    // Empty: no line.
    intro: textOr(r?.intro, base.intro, 400, false),
    buttonLabel: textOr(r?.buttonLabel, base.buttonLabel, 60),
  }
}

export function conformTrustedBy(raw: unknown, base: RtoTrustedByProps = RTO_TRUSTED_BY_DEFAULT): RtoTrustedByProps {
  const r = obj(raw)
  return {
    heading: textOr(r?.heading, base.heading, 120),
    // Empty: no line.
    intro: textOr(r?.intro, base.intro, 300, false),
  }
}

export function conformVideo(raw: unknown, base: RtoVideoProps = RTO_VIDEO_DEFAULT): RtoVideoProps {
  const r = obj(raw)
  return {
    heading: textOr(r?.heading, base.heading, 120),
    // An id, or the id out of a pasted YouTube link; anything else keeps the last one.
    youtubeId: youtubeId(r?.youtubeId) ?? base.youtubeId,
    title: textOr(r?.title, base.title, 160),
  }
}

const OPTION_STYLES: readonly RtoOptionStyle[] = ['figma', 'pdp']

export function conformConfigurator(raw: unknown, base: RtoConfiguratorProps = RTO_CONFIGURATOR_DEFAULT): RtoConfiguratorProps {
  const r = obj(raw)
  const style = r?.optionStyle
  return { optionStyle: OPTION_STYLES.includes(style as RtoOptionStyle) ? (style as RtoOptionStyle) : base.optionStyle }
}

/** Each editable section's check, by type. */
const CONFORM: { [K in keyof RtoSectionProps]: (raw: unknown, base: RtoSectionProps[K]) => RtoSectionProps[K] } = {
  hero: conformHero,
  checks: conformChecks,
  configurator: conformConfigurator,
  offer: conformOffer,
  process: conformSteps,
  application: conformApplication,
  compare: conformCompare,
  reviews: conformReviews,
  nearMe: conformNearMe,
  trustedBy: conformTrustedBy,
  video: conformVideo,
}

const isType = (v: unknown): v is RtoSectionType => (RTO_SECTION_ORDER as readonly unknown[]).includes(v)

/**
 * The template: known sections in the saved order, each once. A section the
 * record lacks (one added to the code since) goes in after the section it
 * follows in the code's order, shown. `base` is what fields fall back to (the
 * stored record when saving, else the default).
 */
export function conformRtoPage(raw: unknown, base: RtoPageTemplate = RTO_PAGE_DEFAULT): RtoPageTemplate {
  const r = obj(raw)
  const list = Array.isArray(r?.sections) ? r.sections : []
  const baseOf = (type: RtoSectionType) => base.sections.find((s) => s.type === type) ?? RTO_PAGE_DEFAULT.sections.find((s) => s.type === type)!
  const seen = new Set<RtoSectionType>()
  const sections: RtoSectionInstance[] = []

  const build = (type: RtoSectionType, item: Raw | null): RtoSectionInstance => {
    const fallback = baseOf(type)
    const section: RtoSectionInstance = { id: type, type, enabled: typeof item?.enabled === 'boolean' ? item.enabled : fallback.enabled }
    if (hasRtoSettings(type)) {
      const conform = CONFORM[type] as (raw: unknown, base: unknown) => RtoSectionInstance['props']
      section.props = conform(item ? item.props : undefined, fallback.props ?? RTO_SECTION_DEFAULTS[type])
    }
    return section
  }

  for (const entry of list) {
    const item = obj(entry)
    if (!item || !isType(item.type) || seen.has(item.type)) continue
    seen.add(item.type)
    sections.push(build(item.type, item))
  }
  RTO_SECTION_ORDER.forEach((type, i) => {
    if (seen.has(type)) return
    const section = build(type, list.length ? null : (obj(baseOf(type)) as Raw))
    // After the nearest section before it in the code's order (first if none).
    const before = RTO_SECTION_ORDER.slice(0, i).reverse()
    const at = before.reduce((found, prev) => (found >= 0 ? found : sections.findIndex((s) => s.type === prev)), -1)
    sections.splice(at + 1, 0, section)
    seen.add(type)
  })
  return { sections }
}

/** A section's settings in a template (always present after conformRtoPage). */
export function propsOf<K extends keyof RtoSectionProps>(template: RtoPageTemplate, type: K): RtoSectionProps[K] {
  return (template.sections.find((s) => s.type === type)?.props as RtoSectionProps[K] | undefined) ?? RTO_SECTION_DEFAULTS[type]
}

/** The hero's settings in a template (always present after conformRtoPage). */
export function heroOf(template: RtoPageTemplate): RtoHeroProps {
  return propsOf(template, 'hero')
}
