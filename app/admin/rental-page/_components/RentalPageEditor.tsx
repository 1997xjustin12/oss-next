'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronRight, GripVertical } from 'lucide-react'
import { discardRentalPageAction, publishRentalPageAction, saveRentalPageDraftAction } from '@/actions/rentalPage'
import { EditorShell } from '@/components/admin/EditorShell'
import { CHECKS_HINTS, CONFIGURATOR_HINTS, HERO_HINTS, STEPS_HINTS } from '@/components/admin/rtoSectionHints'
import { DrawerPanel, Switch, same } from '@/components/admin/SectionDrawers'
import { ValueEditor, type FieldHints } from '@/components/admin/ValueEditor'
import { RENTAL_SECTION_DEFAULTS, RENTAL_SECTION_LABELS, RENTAL_TOP_BAR_DEFAULT } from '@/lib/data/rentalPageTemplate'
import type { RentalPageTemplate, RentalSectionInstance } from '@/types/rentalPage'

const TOP_BAR_HINTS: FieldHints = {
  text: { label: 'Text', help: 'Up to 120 characters, centred (on a phone, left-aligned and allowed to wrap). “My Account” sits at its right.' },
  background: { label: 'Bar colour', kind: 'color' },
  textColor: { label: 'Text colour', kind: 'color', help: 'Also “My Account”. Keep it readable on the bar colour (4.5:1).' },
}

const OFFER_HINTS: FieldHints = {
  heading: { label: 'Heading' },
  subheading: { label: 'Line under the heading', help: 'Empty: none.' },
  cta: { label: 'Button' },
  'cta.label': { label: 'Button text' },
  'cta.href': { label: 'Button link', help: 'tel:+18889779085 (shows a phone icon), #rental-configurator (the configurator above), or a page on this site (/…).' },
  background: { label: 'Banner colour', kind: 'color' },
  textColor: { label: 'Text colour', kind: 'color' },
  buttonColor: { label: 'Button colour', kind: 'color' },
  buttonTextColor: { label: 'Button text colour', kind: 'color' },
}

const RENTAL_STEPS_HINTS: FieldHints = {
  ...STEPS_HINTS,
  zip: { label: 'ZIP box under the steps' },
  'zip.show': { label: 'Show the ZIP box', help: 'A picked ZIP opens the rental listing at the nearest depot.' },
  'zip.placeholder': { label: 'Text in the empty field' },
  'zip.buttonLabel': { label: 'Button text' },
}

const FORM_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Beside the form. The form itself is Zoho’s rental form: its fields are set in Zoho, not here.' },
  body: { label: 'Text', multiline: true },
  points: { label: 'Points', itemLabel: 'Point', newItem: '', help: 'Up to six bullet points.' },
  background: { label: 'Panel colour', kind: 'color' },
  textColor: { label: 'Text colour', kind: 'color' },
}

const COLUMN_HINTS = (name: string): FieldHints => ({
  [name]: { label: `${name === 'rto' ? 'Rent-to-own' : name === 'buy' ? 'Buy' : 'Rent'} column` },
  [`${name}.label`]: { label: 'Column heading' },
  [`${name}.benefits`]: { label: 'What you get', itemLabel: 'Line', newItem: '', help: 'Up to eight. Mark the bold start of a line with [[ ]].' },
  [`${name}.uses`]: { label: 'Best used for', itemLabel: 'Line', newItem: '', help: 'Up to eight.' },
})

const COMPARE_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Mark the accent words with [[ ]].' },
  subheading: { label: 'Line under the heading', help: 'Empty: none.' },
  accentColor: { label: 'Accent colour', kind: 'color', help: 'The heading’s marked words and the link under the table.' },
  labels: { label: 'Row headings' },
  'labels.pricing': { label: 'Prices row', help: 'The prices are live: the visitor’s depot (from their ZIP), else the cheapest depot. Not edited here.' },
  'labels.benefits': { label: 'What-you-get row' },
  'labels.uses': { label: 'Best-used-for row' },
  ...COLUMN_HINTS('rent'),
  ...COLUMN_HINTS('buy'),
  ...COLUMN_HINTS('rto'),
  footnotes: { label: 'Small print', itemLabel: 'Line', newItem: '', help: 'Up to five. {location} becomes the depot the prices are from (e.g. Chicago, IL).' },
  readMore: { label: 'Link under the table' },
  'readMore.label': { label: 'Text', help: 'Empty: no link.' },
  'readMore.href': { label: 'Link', help: 'A page on this site (/…).' },
  shadeColor: { label: 'Shaded columns', kind: 'color', help: 'The rent and rent-to-own columns’ background.' },
}

const POINT_ICON_OPTIONS = [
  { value: 'pin', label: 'Map pin' },
  { value: 'shield', label: 'Shield' },
  { value: 'dollar', label: 'Dollar' },
  { value: 'key', label: 'Key' },
  { value: 'truck', label: 'Truck' },
  { value: 'clock', label: 'Clock' },
  { value: 'lock', label: 'Lock' },
  { value: 'check', label: 'Check mark' },
]

const SELF_STORAGE_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Mark the accent words with [[ ]].' },
  image: { label: 'Photo', nullable: true, newItem: { src: '', alt: '', width: 800, height: 670 }, help: 'Beside the text (above it on a phone), cropped to a square-ish frame. Removed: no photo, the text takes the full width.' },
  'image.alt': { label: 'Description', help: 'Read out to screen readers: say what the photo shows.' },
  'image.width': { kind: 'hidden' },
  'image.height': { kind: 'hidden' },
  points: { label: 'Points', itemLabel: 'Point', newItem: { icon: 'check', title: '', body: '' }, help: 'Up to six.' },
  'points.*.icon': { label: 'Icon', kind: 'select', options: POINT_ICON_OPTIONS },
  'points.*.title': { label: 'Bold title', help: 'A dash follows it.' },
  'points.*.body': { label: 'Text', multiline: true },
  readMore: { label: 'Link under the points' },
  'readMore.label': { label: 'Text', help: 'Empty: no link.' },
  'readMore.href': { label: 'Link', help: 'A page on this site (/…).' },
  accentColor: { label: 'Accent colour', kind: 'color', help: 'The heading’s marked words, the icons and the link.' },
  iconBackground: { label: 'Icon square colour', kind: 'color' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  textColor: { label: 'Text colour', kind: 'color' },
}

const REVIEWS_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]]. The reviews, the rating line and the Google badge are the site’s own (the rent-to-own page’s carousel) and are not edited here.' },
}

const CARD_SPEC_OPTIONS = [
  { value: 'used_20s_wwt', label: 'Used 20ft WWT' },
  { value: 'used_40s_wwt', label: 'Used 40ft WWT' },
  { value: 'used_40h_wwt', label: 'Used 40ft High Cube WWT' },
]

const CARDS_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]].' },
  intro: { label: 'Line under the heading', multiline: true, help: 'Empty: no line.' },
  cards: {
    label: 'Cards',
    itemLabel: 'Card',
    newItem: { spec: 'used_20s_wwt', title: '', body: '', buttonLabel: 'View Container', image: null },
    help: 'Up to three, each container once. Each price is live: the container’s 12-month rental price at the visitor’s depot (before a ZIP, the general listing’s). Not edited here.',
  },
  'cards.*.spec': { label: 'Container', kind: 'select', options: CARD_SPEC_OPTIONS, help: 'Sets the price and where the card goes (that container’s rental listing).' },
  'cards.*.title': { label: 'Title' },
  'cards.*.body': { label: 'Text', multiline: true },
  'cards.*.buttonLabel': { label: 'Button text' },
  'cards.*.image': { label: 'Photo', nullable: true, newItem: { src: '', alt: '', width: 800, height: 686 }, help: 'None: the photo of the depot’s rental listing.' },
  'cards.*.image.alt': { kind: 'hidden' },
  'cards.*.image.width': { kind: 'hidden' },
  'cards.*.image.height': { kind: 'hidden' },
  buttonLabel: { label: 'Button under the cards', help: 'Opens the rental listing at the visitor’s depot.' },
}

/** Sections with settings here; the rest are moved and hidden only, until their redesign. */
const TRUSTED_BY_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]]. The logos are the site’s own (the homepage’s) and are not edited here.' },
  intro: { label: 'Line under the heading', multiline: true, help: 'Empty: no line.' },
}

const VIDEO_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]].' },
  youtubeId: { label: 'Video', help: 'The YouTube id, or paste the YouTube link. The rent-to-own FAQ video is waZEXjqYRxM. To show no video, hide the section.' },
  title: { label: 'Video title', help: 'Read out by screen readers and shown on the player.' },
}

const CLOSING_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Mark accent words (in the button colour) with [[ ]].' },
  cta: { label: 'Button' },
  'cta.label': { label: 'Button text', help: 'Empty: no button.' },
  'cta.href': { label: 'Button link', help: '#rental-configurator (the configurator at the top), #rental-form-panel (the quote form), tel:+18889779085, or a page on this site (/…).' },
  image: {
    label: 'Photo',
    nullable: true,
    newItem: { src: '', alt: '', width: 600, height: 600 },
    help: 'Pinned to the banner’s bottom-left corner and standing up out of it, as in the design. A cut-out (transparent PNG or WebP) looks best. From 768 px wide; phones show the heading and button only.',
  },
  imageHeight: { label: 'Photo height', help: 'Its width follows the photo (at most 320 px on a computer, 240 px on a tablet; a wider photo is scaled down to fit). The band is 140 px tall: the rest stands above it (180 px: 40 px above).' },
  'imageHeight.desktop': { label: 'On a computer (from 1024 px wide), px', help: '120 to 320.' },
  'imageHeight.tablet': { label: 'On a tablet (768 to 1023 px wide), px', help: '100 to 260.' },
  'image.alt': { label: 'Description', help: 'Empty if the photo is only decoration (it is skipped by screen readers).' },
  'image.width': { kind: 'hidden' },
  'image.height': { kind: 'hidden' },
  background: { label: 'Banner colour', kind: 'color' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  buttonColor: { label: 'Button colour', kind: 'color' },
  buttonTextColor: { label: 'Button text colour', kind: 'color' },
}

const EDITABLE: Partial<Record<RentalSectionInstance['type'], { hints: FieldHints; seed: unknown }>> = {
  hero: { hints: HERO_HINTS, seed: RENTAL_SECTION_DEFAULTS.hero },
  checks: { hints: CHECKS_HINTS, seed: RENTAL_SECTION_DEFAULTS.checks },
  configurator: { hints: CONFIGURATOR_HINTS, seed: RENTAL_SECTION_DEFAULTS.configurator },
  offer: { hints: OFFER_HINTS, seed: RENTAL_SECTION_DEFAULTS.offer },
  steps: { hints: RENTAL_STEPS_HINTS, seed: RENTAL_SECTION_DEFAULTS.steps },
  form: { hints: FORM_HINTS, seed: RENTAL_SECTION_DEFAULTS.form },
  compare: { hints: COMPARE_HINTS, seed: RENTAL_SECTION_DEFAULTS.compare },
  selfStorage: { hints: SELF_STORAGE_HINTS, seed: RENTAL_SECTION_DEFAULTS.selfStorage },
  reviews: { hints: REVIEWS_HINTS, seed: RENTAL_SECTION_DEFAULTS.reviews },
  featured: { hints: CARDS_HINTS, seed: RENTAL_SECTION_DEFAULTS.featured },
  trustedBy: { hints: TRUSTED_BY_HINTS, seed: RENTAL_SECTION_DEFAULTS.trustedBy },
  video: { hints: VIDEO_HINTS, seed: RENTAL_SECTION_DEFAULTS.video },
  closing: { hints: CLOSING_HINTS, seed: RENTAL_SECTION_DEFAULTS.closing },
}

/** The drawer id of the top bar (not a section: it is not in the page's order). */
const TOP_BAR = 'topBar'

const CHANGED_BADGE = 'rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300'

function SectionRow({
  section,
  changed,
  onChange,
  onOpen,
}: {
  section: RentalSectionInstance
  changed: boolean
  onChange: (next: RentalSectionInstance) => void
  onOpen: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })
  const label = RENTAL_SECTION_LABELS[section.type]
  const editable = !!EDITABLE[section.type]

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-md border border-theme-border bg-theme-bg dark:border-neutral-800 dark:bg-neutral-900 ${isDragging ? 'relative z-10 shadow-lg' : ''} ${section.enabled ? '' : 'opacity-60'}`}
    >
      <div className="flex items-center gap-2 p-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder: ${label}. With the keyboard, press space, then the arrow keys.`}
          className="cursor-grab rounded p-1.5 text-theme-muted hover:bg-theme-subtle active:cursor-grabbing dark:hover:bg-neutral-800"
        >
          <GripVertical className="h-5 w-5" />
        </button>
        {editable ? (
          <button
            type="button"
            onClick={onOpen}
            data-drawer-row={section.id}
            className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded px-1 text-left text-sm font-semibold hover:bg-theme-subtle focus-visible:outline-2 focus-visible:outline-theme-primary dark:hover:bg-neutral-800"
          >
            <span className="min-w-0 truncate">{label}</span>
            {changed && <span className={CHANGED_BADGE}>Changed</span>}
            <span className="ml-auto inline-flex items-center gap-0.5 text-xs font-semibold text-theme-muted">
              Content & style
              <ChevronRight aria-hidden className="h-4 w-4" />
            </span>
          </button>
        ) : (
          <span className="flex min-h-10 min-w-0 flex-1 items-center gap-2 px-1 text-sm font-semibold">
            <span className="min-w-0 truncate">{label}</span>
            {changed && <span className={CHANGED_BADGE}>Changed</span>}
            <span className="ml-auto text-xs font-normal text-theme-muted">Not redesigned yet</span>
          </span>
        )}
        <Switch checked={section.enabled} onChange={(on) => onChange({ ...section, enabled: on })} label={`Show ${label}`} />
      </div>
    </li>
  )
}

function TopBarRow({ changed, onOpen }: { changed: boolean; onOpen: () => void }) {
  return (
    <section className="rounded-lg border border-theme-border bg-theme-bg p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 className="text-sm font-extrabold tracking-tight">Top bar</h2>
      <p className="mt-1 text-xs text-theme-muted dark:text-neutral-500">
        The yellow bar above the menu, on this page only. After publishing, other pages pick up a changed bar in the background, so the live page may need a second reload.
      </p>
      <button
        type="button"
        onClick={onOpen}
        data-drawer-row={TOP_BAR}
        className="mt-3 flex min-h-12 w-full items-center gap-2 rounded-md border border-theme-border px-3 text-left text-sm font-semibold hover:bg-theme-subtle focus-visible:outline-2 focus-visible:outline-theme-primary dark:border-neutral-800 dark:hover:bg-neutral-800"
      >
        <span className="min-w-0 truncate">Announcement bar</span>
        {changed && <span className={CHANGED_BADGE}>Changed</span>}
        <span className="ml-auto inline-flex items-center gap-0.5 text-xs font-semibold text-theme-muted">
          Text & colours
          <ChevronRight aria-hidden className="h-4 w-4" />
        </span>
      </button>
    </section>
  )
}

function Sections({
  sections,
  published,
  onChange,
  onOpen,
}: {
  sections: RentalSectionInstance[]
  published: readonly RentalSectionInstance[]
  onChange: (next: RentalSectionInstance[]) => void
  onOpen: (id: string) => void
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  // A stable id: dnd-kit otherwise numbers its accessibility ids per render (a hydration mismatch).
  const dndId = useId()

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = sections.findIndex((s) => s.id === active.id)
    const to = sections.findIndex((s) => s.id === over.id)
    onChange(arrayMove(sections, from, to))
  }

  return (
    <section className="rounded-lg border border-theme-border bg-theme-bg p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 className="text-sm font-extrabold tracking-tight">
        Sections
        {!same(sections.map((s) => s.id), published.map((s) => s.id)) && <span className={`ml-2 ${CHANGED_BADGE}`}>Order changed</span>}
      </h2>
      <p className="mt-1 text-xs text-theme-muted dark:text-neutral-500">
        Drag to reorder (or focus the handle, press space, then the arrow keys); the switch shows or hides a section. The menu and footer stay where they are.
      </p>
      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <ol className="mt-3 space-y-2">
            {sections.map((section, i) => (
              <SectionRow
                key={section.id}
                section={section}
                changed={!same(section, published.find((p) => p.id === section.id))}
                onOpen={() => onOpen(section.id)}
                onChange={(next) => onChange(sections.map((s, j) => (j === i ? next : s)))}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </section>
  )
}

function Body({ value, setValue, published }: { value: RentalPageTemplate; setValue: (value: RentalPageTemplate) => void; published: RentalPageTemplate }) {
  const [openId, setOpenId] = useState<string | null>(null)
  // Closing a drawer puts focus back on the row that opened it.
  const lastOpened = useRef<string | null>(null)
  useEffect(() => {
    if (openId) lastOpened.current = openId
    else if (lastOpened.current) document.querySelector<HTMLElement>(`[data-drawer-row="${window.CSS.escape(lastOpened.current)}"]`)?.focus()
  }, [openId])

  if (openId === TOP_BAR) {
    return (
      <DrawerPanel
        title="Top bar"
        onBack={() => setOpenId(null)}
        onReset={() => setValue({ ...value, topBar: structuredClone(RENTAL_TOP_BAR_DEFAULT) })}
      >
        <ValueEditor value={value.topBar} onChange={(topBar) => setValue({ ...value, topBar: topBar as RentalPageTemplate['topBar'] })} hints={TOP_BAR_HINTS} />
      </DrawerPanel>
    )
  }

  const open = value.sections.find((s) => s.id === openId)
  const editable = open && EDITABLE[open.type]
  if (open && editable) {
    const update = (next: RentalSectionInstance) => setValue({ ...value, sections: value.sections.map((s) => (s.id === next.id ? next : s)) })
    return (
      <DrawerPanel
        title={RENTAL_SECTION_LABELS[open.type]}
        onBack={() => setOpenId(null)}
        onReset={() => update({ ...open, props: structuredClone(editable.seed) as RentalSectionInstance['props'] })}
        shown={{ checked: open.enabled, onChange: (on) => update({ ...open, enabled: on }) }}
      >
        <ValueEditor value={open.props} onChange={(props) => update({ ...open, props: props as RentalSectionInstance['props'] })} hints={editable.hints} />
      </DrawerPanel>
    )
  }
  return (
    <div className="space-y-4">
      <TopBarRow changed={!same(value.topBar, published.topBar)} onOpen={() => setOpenId(TOP_BAR)} />
      <Sections sections={value.sections} published={published.sections} onChange={(sections) => setValue({ ...value, sections })} onOpen={setOpenId} />
    </div>
  )
}

type Props = {
  initialValue: RentalPageTemplate
  /** What visitors see now: the list marks what the draft changes. */
  published: RentalPageTemplate
  hasDraft: boolean
  status: { draft?: string; published?: string }
  previewHref: string
}

/** Admin → Rental Page: the top bar, section order and visibility, and the redesigned sections' content and colours. */
export function RentalPageEditor({ published, previewHref, ...props }: Props) {
  return (
    <EditorShell
      {...props}
      layout="split"
      scope="the rental page"
      preview={{ href: previewHref }}
      save={(value) => saveRentalPageDraftAction(value as unknown as Record<string, unknown>)}
      publish={publishRentalPageAction}
      discard={discardRentalPageAction}
    >
      {(value, setValue) => <Body value={value} setValue={setValue} published={published} />}
    </EditorShell>
  )
}
