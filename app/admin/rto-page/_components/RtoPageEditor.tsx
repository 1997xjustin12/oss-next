'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronRight, GripVertical } from 'lucide-react'
import { discardRtoPageAction, publishRtoPageAction, saveRtoPageDraftAction } from '@/actions/rtoPage'
import { EditorShell } from '@/components/admin/EditorShell'
import { DrawerPanel, Switch, same } from '@/components/admin/SectionDrawers'
import { ValueEditor, type FieldHints } from '@/components/admin/ValueEditor'
import { RTO_SECTION_DEFAULTS, RTO_SECTION_LABELS } from '@/lib/data/rtoPageTemplate'
import type { RtoPageTemplate, RtoSectionInstance } from '@/types/rtoPage'

const ALIGN_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Centre' },
  { value: 'right', label: 'Right' },
]

const HERO_HINTS: FieldHints = {
  images: {
    label: 'Background photos',
    itemLabel: 'Photo',
    newItem: { src: '', alt: '', width: 1600, height: 1067 },
    help: 'Up to three, side by side (a phone shows the first only). None: the fallback colour. Upload in Admin → Media, then pick.',
  },
  'images.*.alt': { label: 'Description', help: 'Decorative here, so it is not read out; it helps you tell photos apart.' },
  'images.*.width': { kind: 'hidden' },
  'images.*.height': { kind: 'hidden' },
  fallbackColor: { label: 'Fallback colour', kind: 'color', help: 'Shows while the photos load, and alone when there are none.' },
  overlay: { label: 'Dark layer over the photos (0–90 %)', help: 'Keeps white text readable. 0: none.' },
  ribbon: { label: 'Corner ribbon' },
  'ribbon.show': { label: 'Show the ribbon' },
  'ribbon.text': { label: 'Text', help: 'Up to 60 characters.' },
  'ribbon.background': { label: 'Ribbon colour', kind: 'color' },
  'ribbon.color': { label: 'Text colour', kind: 'color' },
  heading: { label: 'Heading (the page’s h1)' },
  subheading: { label: 'Subheading', multiline: true, help: 'Mark highlighted words with [[ ]].' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  textColor: { label: 'Subheading colour', kind: 'color' },
  highlightColor: { label: 'Highlight colour', kind: 'color', help: 'The [[marked]] words.' },
  align: { label: 'Text alignment', kind: 'select', options: ALIGN_OPTIONS },
}

const CHECKS_HINTS: FieldHints = {
  items: { label: 'Points', itemLabel: 'Point', newItem: '', help: 'One to six short lines (up to 80 characters each), spread across the strip.' },
  background: { label: 'Background', kind: 'color', help: 'The check marks’ tick takes this colour too.' },
  textColor: { label: 'Text colour', kind: 'color' },
  iconColor: { label: 'Check-mark colour', kind: 'color' },
}

const LINK_HELP = 'Where it goes: #rto-configurator (the configurator above), a page on this site (/…), or tel:+18889779085.'

const OFFER_HINTS: FieldHints = {
  heading: { label: 'Heading', multiline: true },
  footnote: { label: 'Small print', multiline: true, help: 'Under the heading. Empty: none.' },
  points: { label: 'Points', itemLabel: 'Point', newItem: '', help: 'One to four, each with a check mark. Mark bold, underlined words with [[ ]].' },
  cta: { label: 'Button' },
  'cta.label': { label: 'Button text' },
  'cta.href': { label: 'Button link', help: LINK_HELP },
  background: { label: 'Box colour', kind: 'color', help: 'The check marks’ tick takes this colour too.' },
  textColor: { label: 'Text colour', kind: 'color' },
  iconColor: { label: 'Check-mark colour', kind: 'color' },
  buttonColor: { label: 'Button colour', kind: 'color' },
  buttonTextColor: { label: 'Button text colour', kind: 'color' },
}

const STEPS_HINTS: FieldHints = {
  eyebrow: { label: 'Small line above the heading', help: 'Shown in capitals. Empty: none.' },
  heading: { label: 'Heading' },
  steps: { label: 'Steps', itemLabel: 'Step', newItem: { title: '', body: '' }, help: 'Two to six, numbered in order.' },
  'steps.*.body': { label: 'Text', multiline: true },
  accentColor: { label: 'Accent colour', kind: 'color', help: 'The small line, the step titles, the first circle and the line joining them.' },
  circleColor: { label: 'Other circles', kind: 'color' },
  headingColor: { label: 'Heading colour', kind: 'color' },
  textColor: { label: 'Step text colour', kind: 'color' },
}

const APPLICATION_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Beside the form. The form itself is the one on /rent-to-own-application (it sends to Zoho) and is not edited here.' },
  body: { label: 'Text', multiline: true },
  points: { label: 'Points', itemLabel: 'Point', newItem: '', help: 'Up to six bullet points.' },
  background: { label: 'Panel colour', kind: 'color' },
  textColor: { label: 'Text colour', kind: 'color' },
}

const COMPARE_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Mark the accent words with [[ ]].' },
  accentColor: { label: 'Accent colour', kind: 'color', help: 'The heading’s marked words and the prices.' },
  'newCard': { label: 'New card' },
  'newCard.badge': { label: 'Label on the photo', help: 'Empty: none.' },
  'newCard.badgeColor': { label: 'Label colour', kind: 'color' },
  'newCard.image': { label: 'Photo', nullable: true, newItem: { src: '', alt: '', width: 1200, height: 800 }, help: 'Shown whole on white; a 3:2 photo fills the frame. Removed: the photo of the cheapest container in this condition.' },
  'newCard.title': { label: 'Title' },
  'newCard.subtitle': { label: 'Line under the title' },
  'newCard.points': { label: 'Points', itemLabel: 'Point', newItem: { title: '', body: '' }, help: 'Up to six. Bold words in the text: mark them with [[ ]].' },
  'newCard.points.*.title': { label: 'Bold start' },
  'newCard.points.*.body': { label: 'Text', multiline: true },
  'newCard.buttonLabel': { label: 'Button text', help: 'Opens the rent-to-own listing in this condition. The “From” price is live and not edited here.' },
  'usedCard': { label: 'Used card' },
  'usedCard.badge': { label: 'Label on the photo', help: 'Empty: none.' },
  'usedCard.badgeColor': { label: 'Label colour', kind: 'color' },
  'usedCard.image': { label: 'Photo', nullable: true, newItem: { src: '', alt: '', width: 1200, height: 800 }, help: 'None: the photo of the cheapest container in this condition at the visitor’s depot.' },
  'usedCard.title': { label: 'Title' },
  'usedCard.subtitle': { label: 'Line under the title' },
  'usedCard.points': { label: 'Points', itemLabel: 'Point', newItem: { title: '', body: '' }, help: 'Up to six. Bold words in the text: mark them with [[ ]].' },
  'usedCard.points.*.title': { label: 'Bold start' },
  'usedCard.points.*.body': { label: 'Text', multiline: true },
  'usedCard.buttonLabel': { label: 'Button text', help: 'Opens the rent-to-own listing in this condition. The “From” price is live and not edited here.' },
  buttonColor: { label: 'Button colour', kind: 'color' },
  buttonTextColor: { label: 'Button text colour', kind: 'color' },
  readMore: { label: 'Link under the cards' },
  'readMore.label': { label: 'Text', help: 'Empty: no link.' },
  'readMore.href': { label: 'Link', help: LINK_HELP },
}

const CONFIGURATOR_HINTS: FieldHints = {
  optionStyle: {
    label: 'Option buttons',
    kind: 'select',
    options: [
      { value: 'figma', label: 'Figma design (square boxes, the chosen one navy)' },
      { value: 'pdp', label: 'Product page (grey keys, the chosen one dark)' },
    ],
    help: 'How the size, condition, grade and term choices look. The options, prices and cart are the site’s own and are not edited here.',
  },
}

const REVIEWS_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'The reviews, the rating line and the Google badge are the site’s own (the same carousel as the homepage) and are not edited here.' },
}

const NEAR_ME_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]].' },
  intro: { label: 'Line under the heading', multiline: true, help: 'Empty: no line.' },
  buttonLabel: { label: 'Button text', help: 'Opens the rent-to-own listing at the visitor’s depot. The four cards are the homepage’s (titles and photos); their prices are each container’s lowest rent-to-own price over 48 months at the visitor’s depot, and are not edited here.' },
}

const TRUSTED_BY_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]].' },
  intro: { label: 'Line under the heading', multiline: true, help: 'Empty: no line.' },
}

const VIDEO_HINTS: FieldHints = {
  heading: { label: 'Heading', help: 'Red words: mark them with [[ ]].' },
  youtubeId: { label: 'Video', help: 'The YouTube id, or paste the YouTube link. To show no video, hide the section.' },
  title: { label: 'Video title', help: 'Read out by screen readers and shown on the player.' },
}

/** Sections with settings here; the rest are moved and hidden only, until their redesign. */
const EDITABLE: Partial<Record<RtoSectionInstance['type'], { hints: FieldHints; seed: unknown }>> = {
  hero: { hints: HERO_HINTS, seed: RTO_SECTION_DEFAULTS.hero },
  checks: { hints: CHECKS_HINTS, seed: RTO_SECTION_DEFAULTS.checks },
  configurator: { hints: CONFIGURATOR_HINTS, seed: RTO_SECTION_DEFAULTS.configurator },
  offer: { hints: OFFER_HINTS, seed: RTO_SECTION_DEFAULTS.offer },
  process: { hints: STEPS_HINTS, seed: RTO_SECTION_DEFAULTS.process },
  application: { hints: APPLICATION_HINTS, seed: RTO_SECTION_DEFAULTS.application },
  compare: { hints: COMPARE_HINTS, seed: RTO_SECTION_DEFAULTS.compare },
  reviews: { hints: REVIEWS_HINTS, seed: RTO_SECTION_DEFAULTS.reviews },
  nearMe: { hints: NEAR_ME_HINTS, seed: RTO_SECTION_DEFAULTS.nearMe },
  trustedBy: { hints: TRUSTED_BY_HINTS, seed: RTO_SECTION_DEFAULTS.trustedBy },
  video: { hints: VIDEO_HINTS, seed: RTO_SECTION_DEFAULTS.video },
}

function SectionRow({
  section,
  changed,
  onChange,
  onOpen,
}: {
  section: RtoSectionInstance
  changed: boolean
  onChange: (next: RtoSectionInstance) => void
  onOpen: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })
  const label = RTO_SECTION_LABELS[section.type]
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
            {changed && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">Changed</span>}
            <span className="ml-auto inline-flex items-center gap-0.5 text-xs font-semibold text-theme-muted">
              Content & style
              <ChevronRight aria-hidden className="h-4 w-4" />
            </span>
          </button>
        ) : (
          <span className="flex min-h-10 min-w-0 flex-1 items-center gap-2 px-1 text-sm font-semibold">
            <span className="min-w-0 truncate">{label}</span>
            {changed && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">Changed</span>}
            <span className="ml-auto text-xs font-normal text-theme-muted">Not redesigned yet</span>
          </span>
        )}
        <Switch checked={section.enabled} onChange={(on) => onChange({ ...section, enabled: on })} label={`Show ${label}`} />
      </div>
    </li>
  )
}

function Sections({
  sections,
  published,
  onChange,
  onOpen,
}: {
  sections: RtoSectionInstance[]
  published: readonly RtoSectionInstance[]
  onChange: (next: RtoSectionInstance[]) => void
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
        {!same(sections.map((s) => s.id), published.map((s) => s.id)) && (
          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">Order changed</span>
        )}
      </h2>
      <p className="mt-1 text-xs text-theme-muted dark:text-neutral-500">
        Drag to reorder (or focus the handle, press space, then the arrow keys); the switch shows or hides a section. The top bar, menu and footer stay where they are.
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

function Body({ value, setValue, published }: { value: RtoPageTemplate; setValue: (value: RtoPageTemplate) => void; published: RtoPageTemplate }) {
  const [openId, setOpenId] = useState<string | null>(null)
  // Closing a drawer puts focus back on the row that opened it.
  const lastOpened = useRef<string | null>(null)
  useEffect(() => {
    if (openId) lastOpened.current = openId
    else if (lastOpened.current) document.querySelector<HTMLElement>(`[data-drawer-row="${window.CSS.escape(lastOpened.current)}"]`)?.focus()
  }, [openId])

  const open = value.sections.find((s) => s.id === openId)
  const editable = open && EDITABLE[open.type]
  if (open && editable) {
    const update = (next: RtoSectionInstance) => setValue({ ...value, sections: value.sections.map((s) => (s.id === next.id ? next : s)) })
    return (
      <DrawerPanel
        title={RTO_SECTION_LABELS[open.type]}
        onBack={() => setOpenId(null)}
        onReset={() => update({ ...open, props: structuredClone(editable.seed) as RtoSectionInstance['props'] })}
        shown={{ checked: open.enabled, onChange: (on) => update({ ...open, enabled: on }) }}
      >
        <ValueEditor value={open.props} onChange={(props) => update({ ...open, props: props as RtoSectionInstance['props'] })} hints={editable.hints} />
      </DrawerPanel>
    )
  }
  return <Sections sections={value.sections} published={published.sections} onChange={(sections) => setValue({ ...value, sections })} onOpen={setOpenId} />
}

type Props = {
  initialValue: RtoPageTemplate
  /** What visitors see now: the list marks what the draft changes. */
  published: RtoPageTemplate
  hasDraft: boolean
  status: { draft?: string; published?: string }
  previewHref: string
}

/** Admin → Rent-To-Own Page: section order and visibility, and the redesigned sections' content and colours. */
export function RtoPageEditor({ published, previewHref, ...props }: Props) {
  return (
    <EditorShell
      {...props}
      layout="split"
      scope="the rent-to-own page"
      preview={{ href: previewHref }}
      save={(value) => saveRtoPageDraftAction(value as unknown as Record<string, unknown>)}
      publish={publishRtoPageAction}
      discard={discardRtoPageAction}
    >
      {(value, setValue) => <Body value={value} setValue={setValue} published={published} />}
    </EditorShell>
  )
}
