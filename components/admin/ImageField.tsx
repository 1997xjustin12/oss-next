'use client'

import { useId, useState } from 'react'
import { AlertTriangle, ImagePlus, Trash2, Undo2 } from 'lucide-react'
import { SITE_IMAGE_HOSTS } from '@/config/media'
import { imageFormatOf } from '@/lib/media'
import { HELP, INPUT, LABEL } from './adminFieldClasses'
import { MediaLibraryDialog } from './MediaLibraryDialog'
import type { MediaRef } from '@/types/media'

type ImageObject = { src?: string; url?: string; alt?: string; width?: number; height?: number }

type Props = {
  value: unknown
  onChange: (value: unknown) => void
  label?: string
  help?: string
  /** Shows a Remove button (for an image the setting can do without). */
  onRemove?: () => void
  /** The Remove button's words, when removing means something else (e.g. "Use the default"). */
  removeLabel?: string
  /** What the page shows while the field is empty: previewed in its place. */
  fallback?: string
  /** Hosts a picked file may come from. Defaults to the ones every page can show. */
  allowedHosts?: readonly string[]
}

/** Where a link points, in words an admin can act on. */
function describeSource(src: string): string {
  if (src.startsWith('/')) return 'Site file (public folder)'
  try {
    return new URL(src).hostname
  } catch {
    return 'Not a valid link'
  }
}

/**
 * An image setting inside the admin's record editor (ValueEditor).
 *
 * It saves the image in the same shape the setting already uses, so pages read
 * it as before. Until a new image is picked, the saved one stays: that is the
 * fallback while images move into Media. "Undo" brings back the image the
 * screen opened with.
 */
export function ImageField({ value, onChange, label, help, onRemove, removeLabel = 'Remove', fallback, allowedHosts = SITE_IMAGE_HOSTS }: Props) {
  const id = useId()
  const format = imageFormatOf(value) ?? 'url'
  const [initial] = useState(value)
  const [open, setOpen] = useState(false)

  const record = (format === 'url' ? {} : (value as ImageObject))
  const src = format === 'url' ? String(value ?? '') : format === 'og' ? (record.url ?? '') : (record.src ?? '')
  const hasAlt = format === 'image' && 'alt' in record
  const hasSize = format !== 'url' && ('width' in record || 'height' in record || format === 'og')
  const changed = JSON.stringify(value) !== JSON.stringify(initial)
  // Empty, with a default the page falls back to: show that instead.
  const shown = src || fallback || ''

  function setSrc(next: string, size?: { width: number | null; height: number | null }) {
    if (format === 'url') return onChange(next)
    const key = format === 'og' ? 'url' : 'src'
    const updated: ImageObject = { ...record, [key]: next }
    if (hasSize && size?.width && size.height) {
      updated.width = size.width
      updated.height = size.height
    }
    onChange(updated)
  }

  function pick([file]: MediaRef[]) {
    if (file) setSrc(file.url, { width: file.width, height: file.height })
  }

  return (
    <fieldset className="min-w-0 rounded-md border border-theme-border p-3 dark:border-neutral-800">
      {label && <legend className="px-1 text-sm font-semibold text-theme-dark dark:text-neutral-200">{label}</legend>}
      {help && <p className={`${HELP} mb-2`}>{help}</p>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded border border-theme-border bg-white sm:w-40 dark:border-neutral-700">
          {shown ? (
            // An admin preview of any link the setting holds (site paths and other hosts too), not page content.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-xs text-theme-muted">No image</span>
          )}
        </div>

        <div className="min-w-0 flex-1 text-sm">
          <p className="text-theme-mid dark:text-neutral-300">
            <span className="font-semibold">Now using:</span>{' '}
            {shown ? (
              <a href={shown} target="_blank" rel="noopener noreferrer" title={shown} className="break-all text-theme-primary underline dark:text-red-300">
                {shown.split('/').pop() || shown}
              </a>
            ) : (
              'nothing'
            )}
            {!src && fallback && <span className="text-theme-muted dark:text-neutral-500"> (the default)</span>}
          </p>
          {shown && <p className="text-xs text-theme-muted dark:text-neutral-500">{describeSource(shown)}</p>}
          {hasSize && record.width && record.height ? (
            <p className="text-xs text-theme-muted tabular-nums dark:text-neutral-500">
              {record.width} × {record.height} px
            </p>
          ) : null}

          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-theme-border bg-white px-3 py-1.5 text-sm font-semibold text-theme-dark hover:bg-theme-subtle dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              <ImagePlus className="h-4 w-4" aria-hidden />
              {src ? 'Replace from Media' : 'Choose from Media'}
            </button>
            {changed && (
              <button
                type="button"
                onClick={() => onChange(structuredClone(initial))}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-semibold text-theme-mid hover:text-theme-dark dark:text-neutral-300"
              >
                <Undo2 className="h-4 w-4" aria-hidden />
                Undo
              </button>
            )}
            {onRemove && (src || format !== 'url') && (
              <button type="button" onClick={onRemove} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-semibold text-red-700 hover:underline dark:text-red-400">
                <Trash2 className="h-4 w-4" aria-hidden />
                {removeLabel}
              </button>
            )}
          </div>
        </div>
      </div>

      {hasAlt && (
        <div className="mt-3">
          <label htmlFor={`${id}-alt`} className={LABEL}>
            Alt text
          </label>
          <input id={`${id}-alt`} value={record.alt ?? ''} onChange={(e) => onChange({ ...record, alt: e.target.value })} className={`${INPUT} mt-1`} />
          {record.alt?.trim() ? (
            <p className={HELP}>What the image shows, for people who can’t see it. Include any words written in the image.</p>
          ) : (
            <p className="mt-1 flex items-start gap-1.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
              Empty: screen readers skip this image. Leave it empty only if the image is decoration.
            </p>
          )}
        </div>
      )}

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-semibold text-theme-mid dark:text-neutral-400">Edit the link by hand</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <label className="block">
            <span className="sr-only">Image link</span>
            <input value={src} onChange={(e) => setSrc(e.target.value.trim())} placeholder="https://… or /images/…" className={`${INPUT} font-mono text-xs`} />
          </label>
          {hasSize && (
            <>
              <label className="flex items-center gap-1 text-xs text-theme-muted">
                W
                <input type="number" min={1} value={record.width ?? ''} onChange={(e) => onChange({ ...record, width: Number(e.target.value) || 0 })} className={`${INPUT} w-24`} />
              </label>
              <label className="flex items-center gap-1 text-xs text-theme-muted">
                H
                <input type="number" min={1} value={record.height ?? ''} onChange={(e) => onChange({ ...record, height: Number(e.target.value) || 0 })} className={`${INPUT} w-24`} />
              </label>
            </>
          )}
        </div>
      </details>

      {/* Mounted only while open, so each opening starts fresh. */}
      {open && (
        <MediaLibraryDialog open onClose={() => setOpen(false)} onPick={pick} kind="image" multiple={false} max={1} allowedHosts={allowedHosts} title={`${label ?? 'Image'}: pick an image`} />
      )}
    </fieldset>
  )
}
