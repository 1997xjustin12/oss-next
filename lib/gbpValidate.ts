/**
 * Validation for the GBP records the admin writes to Redis: a location page,
 * the shared content and the template.
 *
 * Every read goes through here, so a malformed or out-of-date record can never
 * break or blank a page: each top-level field that fails validation falls back
 * to the code seed (lib/data/gbpPages.ts, gbpShared.ts, gbpTemplate.ts), and a
 * bad item in a list is dropped. The admin's save actions use the same
 * validators, so what is stored is what renders.
 *
 * Pure (no I/O); tested in tests/unit/gbpValidate.test.ts.
 */

import { GBP_TEMPLATE_IDS, MINIMAL_FOOTER_TEXT } from '@/lib/data/gbpTemplate'
import { cleanImageLink } from '@/lib/media'
import type {
  GbpBlogCard,
  GbpFaq,
  GbpManualBlogCard,
  GbpPostBlogCard,
  GbpImage,
  GbpLibraryProps,
  GbpListing,
  GbpOpeningHours,
  GbpPage,
  GbpSectionInstance,
  GbpSectionStyle,
  GbpSectionType,
  GbpSharedContent,
  GbpTemplate,
} from '@/types/gbp'

/** A validator: the value if valid, otherwise undefined. */
export type V<T> = (raw: unknown) => T | undefined

const isObj = (r: unknown): r is Record<string, unknown> => !!r && typeof r === 'object' && !Array.isArray(r)

export const str: V<string> = (r) => (typeof r === 'string' ? r : undefined)
/** A string with something in it, trimmed. */
export const text: V<string> = (r) => (typeof r === 'string' && r.trim() ? r.trim() : undefined)
export const num: V<number> = (r) => (typeof r === 'number' && Number.isFinite(r) ? r : undefined)
export const bool: V<boolean> = (r) => (typeof r === 'boolean' ? r : undefined)
export const nullable = <T>(v: V<T>): V<T | null> => (r) => (r === null ? null : v(r))
export const oneOf = <T extends string>(...values: T[]): V<T> => (r) => (values.includes(r as T) ? (r as T) : undefined)
/** A list; invalid items are dropped rather than failing the list. */
export const list = <T>(v: V<T>): V<T[]> => (r) =>
  Array.isArray(r) ? r.map(v).filter((x): x is T => x !== undefined) : undefined

/** An object whose required keys all validate. Optional keys are dropped when invalid. */
export function shape<T extends object>(fields: { [K in keyof T]-?: V<T[K]> }, optional: (keyof T)[] = []): V<T> {
  return (r) => {
    if (!isObj(r)) return undefined
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(fields) as (keyof T & string)[]) {
      const value = fields[key](r[key])
      if (value === undefined) {
        if (optional.includes(key)) continue
        return undefined
      }
      out[key] = value
    }
    return out as T
  }
}

/**
 * The record with every top-level field validated, each falling back to the
 * seed's. Nested objects validate whole (they are small and belong together).
 */
export function withSeed<T extends object>(fields: { [K in keyof T]-?: V<T[K]> }, seed: T, raw: unknown): T {
  const record = isObj(raw) ? raw : {}
  const out = { ...seed } as Record<string, unknown>
  for (const key of Object.keys(fields) as (keyof T & string)[]) {
    if (!(key in record)) continue
    const value = fields[key](record[key])
    if (value !== undefined) out[key] = value
  }
  return out as T
}

// ─── Values with a format ────────────────────────────────────────────────────

/** `#rrggbb`, lowercase-insensitive. */
export const hex: V<string> = (r) => (typeof r === 'string' && /^#[0-9a-f]{6}$/i.test(r.trim()) ? r.trim().toUpperCase() : undefined)

/** An http(s) URL, or a root-relative path / in-page anchor where links allow it. */
export const url: V<string> = (r) => {
  if (typeof r !== 'string') return undefined
  const value = r.trim()
  if (/^(\/|#)/.test(value)) return value
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? value : undefined
  } catch {
    return undefined
  }
}

/** An image link: a site path or an http(s) link (lib/media.ts cleanImageLink). Not an in-page anchor. */
export const imageLink: V<string> = (r) => cleanImageLink(r)

/** Only a Google Maps embed, the one iframe source the page renders. */
export const mapsEmbedUrl: V<string> = (r) => {
  const value = url(r)
  return value && /^https:\/\/www\.google\.com\/maps\/embed\?/.test(value) ? value : undefined
}

/**
 * The quote form's map: a Google Maps embed, or '' for none (the form then
 * takes the section's full width; the national page has no listing to show).
 */
export const optionalMapsEmbedUrl: V<string> = (r) => (typeof r === 'string' && r.trim() === '' ? '' : mapsEmbedUrl(r))

/** A YouTube video id (11 characters), or the id out of a pasted YouTube URL. */
export const youtubeId: V<string> = (r) => {
  if (typeof r !== 'string') return undefined
  const value = r.trim()
  const id = value.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1] ?? value
  return /^[\w-]{11}$/.test(id) ? id : undefined
}

/**
 * A location page's FAQ video: a YouTube id as above, or '' for none (the FAQ
 * then takes the section's full width). Empty must be a value of its own here:
 * otherwise clearing the field failed validation and the page fell back to the
 * seed's video. (Oakland, 2026-10-30: its video was Newark's.)
 */
export const optionalYoutubeId: V<string> = (r) => (typeof r === 'string' && r.trim() === '' ? '' : youtubeId(r))

/** `+1XXXXXXXXXX` from any North American number as typed. */
export const phoneE164: V<string> = (r) => {
  if (typeof r !== 'string') return undefined
  const digits = r.replace(/\D/g, '')
  const national = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  return /^[2-9]\d{9}$/.test(national) ? `+1${national}` : undefined
}

export const email: V<string> = (r) => (typeof r === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.trim()) ? r.trim().toLowerCase() : undefined)

const time: V<string> = (r) => (typeof r === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.trim()) ? r.trim() : undefined)

const json: V<Record<string, unknown>> = (r) => (isObj(r) ? r : undefined)

// ─── Location page ───────────────────────────────────────────────────────────

const image = shape<GbpImage>({ src: imageLink, alt: str, width: num, height: num })

const NAMED_ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', hellip: '…', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' }

/**
 * Text with HTML entities decoded (`20&#8242;` → `20′`, `&#8230;` → `…`). Copy
 * extracted from WordPress kept some, and React prints them as typed.
 */
export const decodeEntities = (value: string): string =>
  value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] !== '#') return NAMED_ENTITIES[code.toLowerCase()] ?? match
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match
  })

/** `text` / `str` for copy shown as text, with entities decoded. */
const copy: V<string> = (r) => {
  const value = text(r)
  return value === undefined ? undefined : decodeEntities(value)
}
const copyOrEmpty: V<string> = (r) => (typeof r === 'string' ? decodeEntities(r) : undefined)

const manualBlogCard = shape<GbpManualBlogCard>({ title: copy, excerpt: copyOrEmpty, url: nullable(url), image: imageLink, imageAlt: copyOrEmpty })
const postSlug: V<string> = (r) => (typeof r === 'string' && /^[a-z0-9][a-z0-9-]*$/i.test(r.trim()) ? r.trim() : undefined)
const postBlogCard = shape<GbpPostBlogCard>({ post: postSlug })
/** A post card is told apart by its `post` key; one without a valid slug is dropped. */
const blogCard: V<GbpBlogCard> = (r) => (isObj(r) && 'post' in r ? postBlogCard(r) : manualBlogCard(r))
const faq = shape<GbpFaq>({ question: copy, answer: copy })

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
const openingHours = shape<GbpOpeningHours>({ days: list(oneOf(...DAYS)), opens: time, closes: time })
const listing = shape<GbpListing>(
  { name: text, openingHours: list(openingHours), extraJsonLd: list(json) },
  ['name', 'openingHours', 'extraJsonLd'],
)

const PAGE_FIELDS: { [K in keyof GbpPage]-?: V<GbpPage[K]> } = {
  slug: text,
  subdomain: str,
  // An unknown preset id is dropped, so the page keeps its seed's (Classic).
  template: oneOf(...GBP_TEMPLATE_IDS),
  // Never null here: whether a page has a location is its seed's (conformGbpPage).
  location: shape({ city: text, stateCode: text, stateName: text }),
  contact: shape({
    phone: text,
    phoneE164,
    email,
    addressLine: text,
    address: shape({
      streetAddress: text,
      addressLocality: text,
      addressRegion: text,
      postalCode: text,
      addressCountry: oneOf('US', 'CA'),
    }),
    // '' shows no hours (the national page's footer has none).
    hours: str,
  }),
  geo: nullable(shape({ lat: num, lng: num })),
  areaServed: list(text),
  headings: shape({ hero: text, trustedBy: text, products: text, types: text, resources: text }),
  about: list(copy),
  blogCards: list(blogCard),
  faqs: list(faq),
  mapEmbedUrl: optionalMapsEmbedUrl,
  youtubeId: optionalYoutubeId,
  seo: shape<GbpPage['seo']>(
    {
      title: text,
      description: text,
      canonical: url,
      ogType: oneOf('article', 'website'),
      ogImage: nullable(shape<{ url: string; width?: number; height?: number }>({ url: imageLink, width: num, height: num }, ['width', 'height'])),
      modifiedTime: nullable(str),
      noindex: bool,
    },
    ['noindex'],
  ),
  jsonLd: list(json),
  listing,
}

/**
 * A location page from Redis (or a form), over its code seed. The slug is
 * always the seed's, and so is whether the page has a location: a record can
 * neither give the national page a city nor take a city page's away.
 */
export function conformGbpPage(raw: unknown, seed: GbpPage): GbpPage {
  const page = { ...withSeed(PAGE_FIELDS, seed, raw), slug: seed.slug }
  if (seed.location === null) page.location = null
  return page
}

// ─── Shared content ──────────────────────────────────────────────────────────

const SHARED_FIELDS: { [K in keyof GbpSharedContent]-?: V<GbpSharedContent[K]> } = {
  header: shape({ announcement: text, logo: image, nav: list(shape({ label: text, href: url })) }),
  hero: shape({ tagline: text, bullets: list(text), quoteCtaLabel: text, background: imageLink, badges: list(image) }),
  trustedLogos: list(shape({ src: imageLink, alt: str })),
  productCards: list(shape({ title: text, features: list(text), image })),
  reviewsHeading: text,
  containerTypes: list(shape({ accent: str, rest: str, body: text, image })),
  whyChoose: shape({
    heading: text,
    items: list(shape({ icon: oneOf('user-shield', 'medal', 'money-bill', 'retweet'), title: text, body: text })),
  }),
  about: shape({ image, cta: text }),
  quote: shape({ heading: text }),
  newsletter: shape({ heading: text, body: text, note: str, background: imageLink }),
  faqHeading: text,
  footer: shape({ tagline: str, logoHref: url }),
}

export function conformGbpShared(raw: unknown, seed: GbpSharedContent): GbpSharedContent {
  return withSeed(SHARED_FIELDS, seed, raw)
}

// ─── Template ────────────────────────────────────────────────────────────────

export const CORE_SECTION_TYPES = [
  'hero',
  'trustedBy',
  'products',
  'reviews',
  'types',
  'resources',
  'whyChoose',
  'about',
  'quote',
  'newsletter',
  'faq',
] as const
export const LIBRARY_SECTION_TYPES = [
  'textImage',
  'ctaBand',
  'video',
  'spacer',
  'landingHero',
  'containerCards',
  'onsiteDifference',
  'howItWorks',
  'reviewsSlider',
  'closingQuote',
] as const

const sectionStyle = shape<GbpSectionStyle>(
  {
    background: hex,
    backgroundDark: hex,
    heading: hex,
    headingDark: hex,
    accent: hex,
    paddingY: oneOf('none', 'sm', 'md', 'lg'),
  },
  ['background', 'backgroundDark', 'heading', 'headingDark', 'accent', 'paddingY'],
)

const LIBRARY_PROPS: { [K in keyof GbpLibraryProps]: V<GbpLibraryProps[K]> } = {
  textImage: shape({ heading: str, body: str, image: nullable(image), imageSide: oneOf('left', 'right'), showCall: bool }),
  ctaBand: shape({ heading: str, body: str }),
  video: shape({ heading: str, youtubeId }),
  spacer: shape({ size: oneOf('sm', 'md', 'lg') }),
  landingHero: shape({
    badge: str,
    heading: str,
    subheading: str,
    bullets: list(text),
    stats: list(shape({ figure: text, label: text })),
    formHeading: str,
    background: imageLink,
  }),
  containerCards: shape({ heading: str, body: str, buttonLabel: text }),
  onsiteDifference: shape({ heading: str, body: str, points: list(shape({ title: text, desc: str })), image, buttonLabel: str }),
  howItWorks: shape({ eyebrow: str, heading: str, subtitle: str, steps: list(shape({ title: text, desc: str })) }),
  reviewsSlider: shape({ heading: str }),
  closingQuote: shape({ heading: str, points: list(text), callText: str, formHeading: str }),
}

const sectionType = oneOf<GbpSectionType>(...CORE_SECTION_TYPES, ...LIBRARY_SECTION_TYPES)

function section(raw: unknown): GbpSectionInstance | undefined {
  if (!isObj(raw)) return undefined
  const id = text(raw.id)
  const type = sectionType(raw.type)
  if (!id || !type) return undefined
  const out: GbpSectionInstance = { id, type, enabled: raw.enabled !== false }
  const style = sectionStyle(raw.style)
  if (style && Object.keys(style).length) out.style = style
  if (type in LIBRARY_PROPS) {
    const props = LIBRARY_PROPS[type as keyof GbpLibraryProps](raw.props)
    // A library section is nothing without its content.
    if (!props) return undefined
    out.props = props
  }
  return out
}

/** Sections with unique ids; a built-in section appears at most once. */
function sections(raw: unknown): GbpSectionInstance[] | undefined {
  const items = list(section)(raw)
  if (!items) return undefined
  const ids = new Set<string>()
  const cores = new Set<string>()
  return items.filter((s) => {
    if (ids.has(s.id)) return false
    if ((CORE_SECTION_TYPES as readonly string[]).includes(s.type)) {
      if (cores.has(s.type)) return false
      cores.add(s.type)
    }
    ids.add(s.id)
    return true
  })
}

/** The minimal footer's editable details, filled in so a template saved before them still shows them in the admin. */
function minimalFooterDefaults(v: V<GbpTemplate['footer']>): V<GbpTemplate['footer']> {
  return (r) => {
    const footer = v(r)
    if (!footer || footer.style !== 'minimal') return footer
    return { text: MINIMAL_FOOTER_TEXT, phone: '', email: '', address: '', ...footer }
  }
}

const TEMPLATE_FIELDS: { [K in keyof GbpTemplate]-?: V<GbpTemplate[K]> } = {
  sections,
  theme: shape({ brand: hex, accent: hex, font: oneOf('poppins', 'roboto') }),
  // style and callBar are optional (2026-12-07), so records saved before them still validate.
  header: shape({ showCallButton: bool, background: hex, backgroundDark: hex, style: oneOf('full', 'minimal') }, ['style']),
  footer: minimalFooterDefaults(
    shape(
      { showEmail: bool, showAddress: bool, showHours: bool, style: oneOf('full', 'minimal'), callBar: bool, text: str, phone: str, email: str, address: str },
      ['style', 'callBar', 'text', 'phone', 'email', 'address'],
    ),
  ),
}

export function conformGbpTemplate(raw: unknown, seed: GbpTemplate): GbpTemplate {
  return withSeed(TEMPLATE_FIELDS, seed, raw)
}
