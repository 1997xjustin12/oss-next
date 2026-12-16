'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronRight, GripVertical } from 'lucide-react'
import { EditorShell, type AdminActionResult } from '@/components/admin/EditorShell'
import { DrawerPanel, Switch, same } from '@/components/admin/SectionDrawers'
import { ValueEditor, type FieldHints } from '@/components/admin/ValueEditor'

/**
 * The editor for a page built from a template of sections with a top bar
 * (Admin → Rental Page, Admin → For-Sale Page): the top bar card, then the
 * sections in page order (drag to reorder, a switch to hide), each redesigned
 * section opening a drawer with its fields. Draft → preview → publish comes
 * from EditorShell. Each page passes its labels, its drawers' fields and
 * defaults, and its actions; the behaviour is the same for every page.
 */

/** One section of the page, as the templates store it (types/rentalPage.ts, types/forSalePage.ts). */
export type EditorSection = { id: string; type: string; enabled: boolean; props?: unknown }

/** The template: the top bar and the sections, in order. */
export type EditorTemplate = { topBar: object; sections: EditorSection[] }

/** A section with settings: its drawer's fields, and what Reset goes back to. */
export type EditableSection = { hints: FieldHints; seed: unknown }

export type SectionPageConfig = {
  /** What the admin calls each section type, by type. */
  labels: Record<string, string>
  /** The sections with a drawer, by type; the rest move and hide only ("Not redesigned yet"). */
  editable: Partial<Record<string, EditableSection>>
  topBar: { default: object; hints: FieldHints; help: string }
}

/** The drawer id of the top bar (not a section: it is not in the page's order). */
const TOP_BAR = 'topBar'

const CHANGED_BADGE = 'rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300'

function SectionRow({
  section,
  label,
  editable,
  changed,
  onChange,
  onOpen,
}: {
  section: EditorSection
  label: string
  editable: boolean
  changed: boolean
  onChange: (next: EditorSection) => void
  onOpen: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id })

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

function TopBarRow({ help, changed, onOpen }: { help: string; changed: boolean; onOpen: () => void }) {
  return (
    <section className="rounded-lg border border-theme-border bg-theme-bg p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 className="text-sm font-extrabold tracking-tight">Top bar</h2>
      <p className="mt-1 text-xs text-theme-muted dark:text-neutral-500">{help}</p>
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
  config,
  sections,
  published,
  onChange,
  onOpen,
}: {
  config: SectionPageConfig
  sections: EditorSection[]
  published: readonly EditorSection[]
  onChange: (next: EditorSection[]) => void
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
                label={config.labels[section.type] ?? section.type}
                editable={!!config.editable[section.type]}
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

function Body({ config, value, setValue, published }: { config: SectionPageConfig; value: EditorTemplate; setValue: (value: EditorTemplate) => void; published: EditorTemplate }) {
  const [openId, setOpenId] = useState<string | null>(null)
  // Closing a drawer puts focus back on the row that opened it.
  const lastOpened = useRef<string | null>(null)
  useEffect(() => {
    if (openId) lastOpened.current = openId
    else if (lastOpened.current) document.querySelector<HTMLElement>(`[data-drawer-row="${window.CSS.escape(lastOpened.current)}"]`)?.focus()
  }, [openId])

  if (openId === TOP_BAR) {
    return (
      <DrawerPanel title="Top bar" onBack={() => setOpenId(null)} onReset={() => setValue({ ...value, topBar: structuredClone(config.topBar.default) })}>
        <ValueEditor value={value.topBar} onChange={(topBar) => setValue({ ...value, topBar: topBar as object })} hints={config.topBar.hints} />
      </DrawerPanel>
    )
  }

  const open = value.sections.find((s) => s.id === openId)
  const editable = open && config.editable[open.type]
  if (open && editable) {
    const update = (next: EditorSection) => setValue({ ...value, sections: value.sections.map((s) => (s.id === next.id ? next : s)) })
    return (
      <DrawerPanel
        title={config.labels[open.type] ?? open.type}
        onBack={() => setOpenId(null)}
        onReset={() => update({ ...open, props: structuredClone(editable.seed) })}
        shown={{ checked: open.enabled, onChange: (on) => update({ ...open, enabled: on }) }}
      >
        <ValueEditor value={open.props} onChange={(props) => update({ ...open, props })} hints={editable.hints} />
      </DrawerPanel>
    )
  }
  return (
    <div className="space-y-4">
      <TopBarRow help={config.topBar.help} changed={!same(value.topBar, published.topBar)} onOpen={() => setOpenId(TOP_BAR)} />
      <Sections config={config} sections={value.sections} published={published.sections} onChange={(sections) => setValue({ ...value, sections })} onOpen={setOpenId} />
    </div>
  )
}

type Props = {
  config: SectionPageConfig
  initialValue: EditorTemplate
  /** What visitors see now: the list marks what the draft changes. */
  published: EditorTemplate
  hasDraft: boolean
  status: { draft?: string; published?: string }
  previewHref: string
  /** "the rental page": how the shell names what is saved and published. */
  scope: string
  save: (value: EditorTemplate) => Promise<AdminActionResult>
  publish: () => Promise<AdminActionResult>
  discard: () => Promise<AdminActionResult>
}

export function SectionPageEditor({ config, published, previewHref, scope, save, publish, discard, ...props }: Props) {
  return (
    <EditorShell
      {...props}
      layout="split"
      scope={scope}
      preview={{ href: previewHref }}
      save={(value) => save(value as EditorTemplate)}
      publish={publish}
      discard={discard}
    >
      {(value, setValue) => <Body config={config} value={value as EditorTemplate} setValue={setValue} published={published} />}
    </EditorShell>
  )
}
