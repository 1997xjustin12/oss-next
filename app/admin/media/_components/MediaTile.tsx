import Image from 'next/image';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { ADMIN_ROUTES } from '@/config/admin';
import { formatBytes, isImage } from '@/lib/media';
import type { MediaFile } from '@/types/media';
import { MediaActions } from './MediaActions';

type Props = {
  file: MediaFile;
  page: number;
  confirming: boolean;
  confirmHref: string;
  cancelHref: string;
  /** The first row loads at once; the rest as they scroll in. */
  eager: boolean;
  /** Where the file is used, for the delete step. */
  inUse?: string[];
};

/**
 * One file in the Media grid: a square preview (the image itself, or a file
 * icon), its name and size, and its actions.
 *
 * The preview is `unoptimized`: admin thumbnails are not worth an optimized
 * copy (each is made once and kept for 31 days), and a file the backend serves
 * from a host outside images.remotePatterns still shows.
 */
export function MediaTile({ file, page, confirming, confirmHref, cancelHref, eager, inUse = [] }: Props) {
  return (
    <article
      className={[
        'flex h-full flex-col overflow-hidden rounded-lg border bg-theme-bg dark:bg-neutral-900',
        confirming ? 'border-red-400 dark:border-red-800' : 'border-theme-border dark:border-neutral-800',
      ].join(' ')}
    >
      <Link href={ADMIN_ROUTES.MEDIA_FILE(file.id)} className="block aspect-square bg-theme-subtle dark:bg-neutral-800" tabIndex={-1} aria-hidden>
        {isImage(file) ? (
          <Image
            src={file.url}
            alt=""
            width={320}
            height={320}
            unoptimized
            loading={eager ? 'eager' : 'lazy'}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-theme-muted dark:text-neutral-500">
            <FileText className="h-10 w-10" aria-hidden />
            <span className="text-[11px] font-semibold uppercase">{file.contentType.split('/')[1]?.slice(0, 12) || 'file'}</span>
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5">
        <h3 className="truncate text-xs font-semibold text-theme-dark dark:text-neutral-100" title={file.name}>
          {file.name}
        </h3>
        <p className="text-[11px] text-theme-muted tabular-nums dark:text-neutral-500">
          {formatBytes(file.size)}
          {file.width && file.height ? ` · ${file.width}×${file.height}` : ''}
          {!file.public && <span className="ml-1.5 rounded bg-amber-100 px-1 font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-400">Private</span>}
        </p>
        <div className="mt-auto">
          <MediaActions file={file} page={page} confirming={confirming} confirmHref={confirmHref} cancelHref={cancelHref} inUse={inUse} />
        </div>
      </div>
    </article>
  );
}
