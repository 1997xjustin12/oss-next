'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Check, ChevronLeft, ChevronRight, FileText, Loader2, Search, Upload } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ADMIN_ROUTES } from '@/config/admin';
import { formatBytes, toMediaRef } from '@/lib/media';
import type { MediaFile, MediaKind, MediaPage, MediaRef } from '@/types/media';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Called with the files picked (one, unless `multiple`). */
  onPick: (files: MediaRef[]) => void;
  kind: MediaKind;
  multiple: boolean;
  /** Most files `onPick` may receive at once. */
  max: number;
  title: string;
  /** See MediaPicker. */
  allowedHosts?: readonly string[];
};

const ACCEPT: Record<MediaKind, string> = {
  image: 'image/jpeg,image/png,image/gif,image/webp',
  document: 'application/pdf',
};

/**
 * The media picker's window: the backend's file store (Admin → Media), 25 to a
 * page, searchable by name, with an upload that stays on the page. Data comes
 * from /admin/media/library (JSON), so the file API key stays on the server.
 *
 * Single pick: a click picks the file and closes. Multiple: clicks toggle, and
 * "Add" hands over the picked files in the order they were clicked.
 */
/** Why a file cannot be picked here, or null. */
function unusable(file: MediaFile, allowedHosts?: readonly string[]): string | null {
  if (!file.public) return 'Private: the site cannot link to it';
  if (allowedHosts && !allowedHosts.includes(new URL(file.url).hostname)) return 'Served from a host the site cannot show';
  return null;
}

export function MediaLibraryDialog({ open, onClose, onPick, kind, multiple, max, title, allowedHosts }: Props) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  // Bumped after an upload, to read the list again.
  const [version, setVersion] = useState(0);
  // The last answer, and which request it answers: `loading` is "the answer on
  // screen is not for what is asked now", so no state is set inside the effect.
  const [result, setResult] = useState<{ key: string; data?: MediaPage; error?: string } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [picked, setPicked] = useState<MediaRef[]>([]);

  // Typing settles for 300ms before a search goes out, and starts from page 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const key = `${kind}|${debounced}|${page}|${version}`;
  useEffect(() => {
    let current = true; // A newer request owns the screen once this one is superseded.
    const params = new URLSearchParams({ page: String(page), kind });
    if (debounced) params.set('q', debounced);
    fetch(`${ADMIN_ROUTES.MEDIA_LIBRARY}?${params}`, { cache: 'no-store' })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error ?? `The files could not be loaded (${res.status}).`);
        if (current) setResult({ key, data: body as MediaPage });
      })
      .catch((err: unknown) => {
        if (current) setResult({ key, error: err instanceof Error ? err.message : 'The files could not be loaded.' });
      });
    return () => {
      current = false;
    };
  }, [key, kind, debounced, page]);

  const loading = result?.key !== key;
  // The previous page stays on screen while the next loads, rather than flashing empty.
  const data = result?.data ?? null;
  const error = uploadError ?? (result?.key === key ? (result.error ?? null) : null);

  function choose(file: MediaFile) {
    const ref = toMediaRef(file);
    if (!multiple) {
      onPick([ref]);
      onClose();
      return;
    }
    setPicked((current) =>
      current.some((p) => p.id === ref.id)
        ? current.filter((p) => p.id !== ref.id)
        : current.length < max
          ? [...current, ref]
          : current,
    );
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setUploadError(null);
    const stored: MediaRef[] = [];
    try {
      for (const file of Array.from(files)) {
        const body = new FormData();
        body.append('file', file);
        const res = await fetch(ADMIN_ROUTES.MEDIA_LIBRARY, { method: 'POST', body });
        const answer = await res.json().catch(() => null);
        if (!res.ok) throw new Error(answer?.error ?? `Could not upload ${file.name} (${res.status}).`);
        const storedFile = answer.file as MediaFile;
        const reason = unusable(storedFile, allowedHosts);
        if (reason) throw new Error(`${storedFile.name} was uploaded, but cannot be used here. ${reason}.`);
        stored.push(toMediaRef(storedFile));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'The upload failed.');
    } finally {
      setUploading(false);
    }
    if (!stored.length) return;
    // An upload is almost always the file wanted: pick it straight away.
    if (!multiple) {
      onPick([stored[0]]);
      onClose();
      return;
    }
    setPicked((current) => [...current, ...stored.filter((s) => !current.some((c) => c.id === s.id))].slice(0, max));
    setQuery('');
    setDebounced('');
    setPage(1);
    setVersion((v) => v + 1);
  }

  const footer = multiple ? (
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs text-theme-muted dark:text-neutral-400">
        {picked.length ? `${picked.length} picked` : 'Click files to pick them.'}
        {picked.length >= max ? ` (the most this field takes)` : ''}
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onClose} className="rounded-md px-3 py-2 text-sm font-semibold text-theme-mid hover:bg-theme-subtle dark:text-neutral-300 dark:hover:bg-neutral-800">
          Cancel
        </button>
        <button
          type="button"
          disabled={!picked.length}
          onClick={() => {
            onPick(picked);
            onClose();
          }}
          className="rounded-md bg-theme-primary px-4 py-2 text-sm font-bold text-white hover:bg-theme-primary/90 disabled:opacity-40"
        >
          Add {picked.length || ''}
        </button>
      </div>
    </div>
  ) : undefined;

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-5xl" footer={footer}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search by file name</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-theme-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by file name"
            className="w-full rounded-md border border-theme-border bg-white py-2 pr-3 pl-9 text-sm text-theme-dark focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/30 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-white"
          />
        </label>
        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-theme-border px-3 py-2 text-sm font-semibold text-theme-dark hover:bg-theme-subtle focus-within:ring-2 focus-within:ring-theme-primary/40 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
          {uploading ? 'Uploading…' : kind === 'image' ? 'Upload image' : 'Upload PDF'}
          <input
            type="file"
            accept={ACCEPT[kind]}
            multiple={multiple}
            disabled={uploading}
            className="sr-only"
            onChange={(e) => {
              void upload(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mt-4 max-h-[55vh] min-h-48 overflow-y-auto" aria-busy={loading}>
        {data && data.files.length > 0 ? (
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
            {data.files.map((file) => {
              const on = picked.some((p) => p.id === file.id);
              const blocked = unusable(file, allowedHosts);
              return (
                <li key={file.id}>
                  <button
                    type="button"
                    onClick={() => choose(file)}
                    disabled={blocked !== null}
                    aria-pressed={multiple ? on : undefined}
                    title={blocked ? `${file.name}: ${blocked}` : file.name}
                    className={[
                      'group relative block w-full overflow-hidden rounded-md border text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary',
                      on
                        ? 'border-theme-primary ring-2 ring-theme-primary'
                        : blocked
                          ? 'cursor-not-allowed border-theme-border opacity-50 dark:border-neutral-700'
                          : 'border-theme-border hover:border-theme-primary dark:border-neutral-700',
                    ].join(' ')}
                  >
                    <span className="block aspect-square bg-theme-subtle dark:bg-neutral-800">
                      {file.contentType.startsWith('image/') ? (
                        <Image src={file.url} alt="" width={200} height={200} unoptimized className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-theme-muted">
                          <FileText className="h-10 w-10" aria-hidden />
                        </span>
                      )}
                    </span>
                    <span className="block truncate px-2 pt-1.5 text-xs font-semibold text-theme-dark dark:text-neutral-100">{file.name}</span>
                    <span className="block px-2 pb-1.5 text-[11px] text-theme-muted tabular-nums">
                      {formatBytes(file.size)}
                      {file.width && file.height ? ` · ${file.width}×${file.height}` : ''}
                    </span>
                    {blocked && <span className="block px-2 pb-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">{blocked}</span>}
                    {on && (
                      <span className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-theme-primary text-white">
                        <Check className="h-4 w-4" aria-hidden />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-12 text-center text-sm text-theme-muted dark:text-neutral-400">
            {loading ? 'Loading…' : debounced ? `No ${kind === 'image' ? 'images' : 'PDFs'} named like “${debounced}”.` : `No ${kind === 'image' ? 'images' : 'PDFs'} yet. Upload one above.`}
          </p>
        )}
      </div>

      {data && data.pages > 1 && (
        <nav aria-label="Library pages" className="mt-3 flex items-center justify-center gap-3 text-sm">
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} aria-label="Previous page" className="rounded-md border border-theme-border p-1.5 disabled:opacity-40 dark:border-neutral-700">
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <span className="tabular-nums text-theme-mid dark:text-neutral-300">
            Page {data.page} of {data.pages} · {data.total} files
          </span>
          <button type="button" disabled={page >= data.pages || loading} onClick={() => setPage(page + 1)} aria-label="Next page" className="rounded-md border border-theme-border p-1.5 disabled:opacity-40 dark:border-neutral-700">
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </nav>
      )}
    </Modal>
  );
}
