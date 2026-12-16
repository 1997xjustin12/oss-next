/**
 * The section list of a page template (the rental and for-sale pages,
 * types/rentalPage.ts, types/forSalePage.ts), checked: the known sections in
 * the saved order, each once; a section the record lacks (one added to the
 * code since) goes in after the section it follows in the code's order,
 * with its fallback's visibility (shown, by default); a section type the code
 * no longer has is dropped. Each section's settings go through `conform`.
 * Pure, unit-tested through each page's validator.
 */

type Raw = Record<string, unknown>
const obj = (v: unknown): Raw | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : null)

export type TemplateSection<T extends string, P> = { id: T; type: T; enabled: boolean; props?: P }

export function conformSectionList<T extends string, P>(
  raw: unknown,
  {
    order,
    baseOf,
    conform,
  }: {
    /** Every section type, in the code's order. */
    order: readonly T[]
    /** The section to fall back to (the stored record's when saving, else the default). */
    baseOf: (type: T) => TemplateSection<T, P>
    /** The section's settings, checked; undefined for a section without settings. */
    conform: (type: T, rawProps: unknown, base: P | undefined) => P | undefined
  },
): TemplateSection<T, P>[] {
  const list = Array.isArray(raw) ? raw : []
  const isType = (v: unknown): v is T => (order as readonly unknown[]).includes(v)
  const seen = new Set<T>()
  const sections: TemplateSection<T, P>[] = []

  const build = (type: T, item: Raw | null): TemplateSection<T, P> => {
    const fallback = baseOf(type)
    const section: TemplateSection<T, P> = { id: type, type, enabled: typeof item?.enabled === 'boolean' ? item.enabled : fallback.enabled }
    const props = conform(type, item ? item.props : undefined, fallback.props)
    if (props !== undefined) section.props = props
    return section
  }

  for (const entry of list) {
    const item = obj(entry)
    if (!item || !isType(item.type) || seen.has(item.type)) continue
    seen.add(item.type)
    sections.push(build(item.type, item))
  }
  order.forEach((type, i) => {
    if (seen.has(type)) return
    const section = build(type, list.length ? null : (obj(baseOf(type)) as Raw))
    // After the nearest section before it in the code's order (first if none).
    const before = order.slice(0, i).reverse()
    const at = before.reduce((found, prev) => (found >= 0 ? found : sections.findIndex((s) => s.type === prev)), -1)
    sections.splice(at + 1, 0, section)
    seen.add(type)
  })
  return sections
}
