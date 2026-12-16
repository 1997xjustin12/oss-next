'use client'

import { discardForSalePageAction, publishForSalePageAction, saveForSalePageDraftAction } from '@/actions/forSalePage'
import { CHECKS_HINTS, CONFIGURATOR_HINTS, HERO_HINTS, TOP_BAR_HINTS } from '@/components/admin/rtoSectionHints'
import { SectionPageEditor, type EditableSection, type SectionPageConfig } from '@/components/admin/SectionPageEditor'
import { FOR_SALE_SECTION_DEFAULTS, FOR_SALE_SECTION_LABELS, FOR_SALE_TOP_BAR_DEFAULT } from '@/lib/data/forSalePageTemplate'
import type { ForSalePageTemplate, ForSaleSectionType } from '@/types/forSalePage'

/** Sections with settings here; the rest are moved and hidden only, until their redesign. */
const EDITABLE: Partial<Record<ForSaleSectionType, EditableSection>> = {
  hero: { hints: HERO_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.hero },
  checks: { hints: CHECKS_HINTS, seed: FOR_SALE_SECTION_DEFAULTS.checks },
  configurator: {
    // No term here: a purchase is one price per container.
    hints: { optionStyle: { ...CONFIGURATOR_HINTS.optionStyle, help: 'How the size, condition and grade choices look. The options, prices and cart are the site’s own and are not edited here.' } },
    seed: FOR_SALE_SECTION_DEFAULTS.configurator,
  },
}

const CONFIG: SectionPageConfig = {
  labels: FOR_SALE_SECTION_LABELS,
  editable: EDITABLE,
  topBar: {
    default: FOR_SALE_TOP_BAR_DEFAULT,
    hints: TOP_BAR_HINTS,
    help: 'The yellow bar above the menu, on this page only. After publishing, other pages pick up a changed bar in the background, so the live page may need a second reload.',
  },
}

type Props = {
  initialValue: ForSalePageTemplate
  /** What visitors see now: the list marks what the draft changes. */
  published: ForSalePageTemplate
  hasDraft: boolean
  status: { draft?: string; published?: string }
  previewHref: string
}

/** Admin → For-Sale Page: the top bar, section order and visibility, and the redesigned sections' content and colours (SectionPageEditor, shared with Admin → Rental Page). */
export function ForSalePageEditor({ initialValue, published, ...props }: Props) {
  return (
    <SectionPageEditor
      {...props}
      config={CONFIG}
      initialValue={initialValue}
      published={published}
      scope="the for-sale page"
      save={(value) => saveForSalePageDraftAction(value as unknown as Record<string, unknown>)}
      publish={publishForSalePageAction}
      discard={discardForSalePageAction}
    />
  )
}
