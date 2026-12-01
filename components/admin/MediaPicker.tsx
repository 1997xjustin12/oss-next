"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, FileText, ImagePlus, X } from "lucide-react";
import type { MediaKind, MediaRef } from "@/types/media";
import { MediaLibraryDialog } from "./MediaLibraryDialog";

type Props = {
  /** The form field. Its value is the picked files as JSON: `MediaRef[]`. */
  name: string;
  label: string;
  /** Images, or documents (PDFs). */
  kind: MediaKind;
  /** Several files, in an order the admin sets. Otherwise one. */
  multiple?: boolean;
  /** Most files when `multiple`. */
  max?: number;
  /** What is saved now. */
  defaultValue?: MediaRef[];
  /** One line under the label: what this file is for, what shows when empty. */
  hint?: React.ReactNode;
  /**
   * Hosts a picked file may be served from, when the setting renders it
   * somewhere with limits (next/image's remotePatterns). Files elsewhere, and
   * private files, are shown but cannot be picked. Omit for any public file.
   */
  allowedHosts?: readonly string[];
};

/**
 * A form field that holds files from the backend's file store (Admin → Media).
 *
 * The reusable piece for any admin setting that needs an image or a PDF: drop
 * it into a Server Action form and read `name` on submit, a JSON array of
 * `MediaRef` (types/media.ts). The window (MediaLibraryDialog) browses,
 * searches and uploads without leaving the page.
 *
 * The action must check what arrives (lib/pdpMedia.ts `parseStemForm` is the
 * example): a hidden input is still a value the browser sent.
 */
export function MediaPicker({
  name,
  label,
  kind,
  multiple = false,
  max = multiple ? 20 : 1,
  defaultValue = [],
  hint,
  allowedHosts,
}: Props) {
  const [files, setFiles] = useState<MediaRef[]>(defaultValue);
  const [open, setOpen] = useState(false);
  const full = files.length >= max;

  function add(picked: MediaRef[]) {
    setFiles((current) =>
      multiple
        ? [
            ...current,
            ...picked.filter((p) => !current.some((c) => c.id === p.id)),
          ].slice(0, max)
        : picked.slice(0, 1),
    );
  }

  function move(index: number, by: -1 | 1) {
    setFiles((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(index + by, 0, item);
      return next;
    });
  }

  const BUTTON =
    "inline-flex h-7 w-7 items-center justify-center rounded text-theme-mid hover:bg-theme-subtle hover:text-theme-dark disabled:opacity-30 dark:text-neutral-400 dark:hover:bg-neutral-800";

  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-semibold text-theme-dark dark:text-neutral-100">
        {label}
      </legend>
      {hint && (
        <p className="mt-0.5 text-xs text-theme-muted dark:text-neutral-400">
          {hint}
        </p>
      )}
      <input type="hidden" name={name} value={JSON.stringify(files)} />

      {files.length > 0 && (
        <ol
          className={[
            "mt-3 grid gap-2",
            kind === "image"
              ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-5"
              : "grid-cols-1",
          ].join(" ")}
        >
          {files.map((file, i) => (
            <li
              key={file.id}
              className="overflow-hidden rounded-md border border-theme-border bg-theme-bg dark:border-neutral-700 dark:bg-neutral-900"
            >
              {kind === "image" && (
                <span className="relative block aspect-video bg-theme-subtle dark:bg-neutral-800">
                  <Image
                    src={file.url}
                    alt=""
                    width={240}
                    height={135}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                  {multiple && (
                    <span className="absolute top-1 left-1 rounded bg-black/60 px-1.5 text-[11px] font-bold text-white tabular-nums">
                      {i + 1}
                    </span>
                  )}
                </span>
              )}
              <span className="flex items-center gap-1 px-2 py-1.5">
                {kind === "document" && (
                  <FileText
                    className="h-4 w-4 shrink-0 text-theme-muted"
                    aria-hidden
                  />
                )}
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={file.name}
                  className="min-w-0 flex-1 truncate text-xs font-semibold text-theme-dark hover:underline dark:text-neutral-100"
                >
                  {file.name}
                </a>
                {multiple && (
                  <>
                    <button
                      type="button"
                      className={BUTTON}
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                      aria-label={`Move ${file.name} earlier`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className={BUTTON}
                      disabled={i === files.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label={`Move ${file.name} later`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className={`${BUTTON} hover:!text-red-700`}
                  onClick={() =>
                    setFiles((c) => c.filter((f) => f.id !== file.id))
                  }
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={multiple && full}
          className="inline-flex items-center gap-2 rounded-md border border-theme-border bg-white px-3 py-2 text-sm font-semibold text-theme-dark hover:bg-theme-subtle disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:bg-neutral-800"
        >
          <ImagePlus className="h-4 w-4" aria-hidden />
          {multiple
            ? files.length
              ? "Add more"
              : "Choose files"
            : files.length
              ? "Replace"
              : "Choose file"}
        </button>
        {files.length > 0 && (
          <button
            type="button"
            onClick={() => setFiles([])}
            className="rounded-md px-2 py-2 text-xs font-semibold text-theme-mid hover:text-red-700 dark:text-neutral-400"
          >
            {multiple ? "Remove all" : "Remove"}
          </button>
        )}
        {multiple && (
          <span className="text-xs text-theme-muted tabular-nums">
            {files.length} of {max}
          </span>
        )}
      </div>

      {/* Mounted only while open, so each opening starts with nothing picked. */}
      {open && (
        <MediaLibraryDialog
          open
          onClose={() => setOpen(false)}
          onPick={add}
          kind={kind}
          multiple={multiple}
          max={max - (multiple ? files.length : 0)}
          allowedHosts={allowedHosts}
          title={`${label}: pick ${multiple ? "files" : "a file"}`}
        />
      )}
    </fieldset>
  );
}
