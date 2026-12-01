import Link from 'next/link';
import { Download, Lock, Maximize2, Trash2 } from 'lucide-react';
import { deleteMediaAction } from '@/actions/media';
import { ADMIN_ROUTES } from '@/config/admin';
import type { MediaFile } from '@/types/media';
import { CopyUrlButton } from './CopyUrlButton';

type Props = {
  file: MediaFile;
  /** The grid page to return to after a delete. */
  page: number;
  /** Showing the "Delete this file?" step. */
  confirming: boolean;
  /** This view with ?confirm=<id>: the delete icon goes here first. */
  confirmHref: string;
  /** This view without it. */
  cancelHref: string;
  /** Hidden on the expanded view itself. */
  showExpand?: boolean;
  /** Where the file is used ("Used 20ft WWT: Gallery photos"), shown in the delete step. */
  inUse?: string[];
};

export const ICON_BUTTON =
  'inline-flex h-8 w-8 items-center justify-center rounded-md text-theme-mid transition-colors hover:bg-theme-subtle hover:text-theme-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/40 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100';

/**
 * A file's icon buttons: expand, copy URL, download, delete.
 *
 * Delete takes two steps without client code: the icon links to this view with
 * ?confirm=<id>, which renders the Confirm button (a Server Action form) in
 * place of the icons.
 */
export function MediaActions({ file, page, confirming, confirmHref, cancelHref, showExpand = true, inUse = [] }: Props) {
  if (confirming) {
    return (
      <form action={deleteMediaAction} className="flex flex-wrap items-center gap-2">
        {inUse.length > 0 && (
          <p role="alert" className="w-full rounded bg-red-50 px-2 py-1.5 text-[11px] leading-snug text-red-800 dark:bg-red-950/40 dark:text-red-300">
            In use by Container Media: {inUse.join("; ")}. Deleting it breaks {inUse.length > 1 ? "those" : "that"} until another file is picked.
          </p>
        )}
        <input type="hidden" name="id" value={file.id} />
        <input type="hidden" name="page" value={page} />
        <span className="mr-auto text-xs font-semibold text-red-700 dark:text-red-400">Delete?</span>
        <Link href={cancelHref} scroll={false} className="rounded-md px-2 py-1 text-xs font-semibold text-theme-mid hover:bg-theme-subtle dark:text-neutral-300 dark:hover:bg-neutral-800">
          Cancel
        </Link>
        <button type="submit" aria-label={`Delete ${file.name} for good`} className="rounded-md bg-red-600 px-2 py-1 text-xs font-bold text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400">
          Delete
        </button>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-0.5">
      {showExpand && (
        <Link href={ADMIN_ROUTES.MEDIA_FILE(file.id)} className={ICON_BUTTON} aria-label={`Expand ${file.name}`} title="Expand">
          <Maximize2 className="h-4 w-4" aria-hidden />
        </Link>
      )}
      {file.public ? (
        <CopyUrlButton url={file.url} name={file.name} className={ICON_BUTTON} />
      ) : (
        // A private file's only URL needs the file API key: nothing a page could use.
        <span className={`${ICON_BUTTON} cursor-not-allowed opacity-40`} title="Private file: no public URL to copy" aria-label={`${file.name} is private: no public URL`}>
          <Lock className="h-4 w-4" aria-hidden />
        </span>
      )}
      {/* A file download from a Route Handler, not a page: a plain link, so the browser saves it. */}
      <a href={ADMIN_ROUTES.MEDIA_DOWNLOAD(file.id)} download className={ICON_BUTTON} aria-label={`Download ${file.name}`} title="Download">
        <Download className="h-4 w-4" aria-hidden />
      </a>
      <Link
        href={confirmHref}
        scroll={false}
        className={`${ICON_BUTTON} ml-auto hover:!bg-red-50 hover:!text-red-700 dark:hover:!bg-red-950/40 dark:hover:!text-red-400`}
        aria-label={`Delete ${file.name}`}
        title="Delete"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  );
}
