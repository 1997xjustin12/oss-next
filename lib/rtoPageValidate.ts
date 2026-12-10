import { SITE_IMAGE_HOSTS } from '@/config/media'
import { RTO_HERO_DEFAULT, RTO_PAGE_DEFAULT, RTO_SECTION_ORDER } from '@/lib/data/rtoPageTemplate'
import type { RtoAlign, RtoHeroProps, RtoImage, RtoPageTemplate, RtoSectionInstance, RtoSectionType } from '@/types/rtoPage'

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
function textOr(v: unknown, fallback: string, max: number, required = true): string {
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

function conformImage(raw: unknown): RtoImage | null {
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

const isType = (v: unknown): v is RtoSectionType => (RTO_SECTION_ORDER as readonly unknown[]).includes(v)

/**
 * The template: known sections in the saved order, each once. A section the
 * record lacks (one added to the code since) is appended, shown. `base` is
 * what fields fall back to (the stored record when saving, else the default).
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
    if (type === 'hero') section.props = conformHero(item ? item.props : undefined, (fallback.props as RtoHeroProps | undefined) ?? RTO_HERO_DEFAULT)
    return section
  }

  for (const entry of list) {
    const item = obj(entry)
    if (!item || !isType(item.type) || seen.has(item.type)) continue
    seen.add(item.type)
    sections.push(build(item.type, item))
  }
  for (const type of RTO_SECTION_ORDER) if (!seen.has(type)) sections.push(build(type, list.length ? null : (obj(baseOf(type)) as Raw)))
  return { sections }
}

/** The hero's settings in a template (always present after conformRtoPage). */
export function heroOf(template: RtoPageTemplate): RtoHeroProps {
  return (template.sections.find((s) => s.type === 'hero')?.props as RtoHeroProps | undefined) ?? RTO_HERO_DEFAULT
}
