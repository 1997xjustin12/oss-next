import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import { AlertTriangle, ArrowLeft, ExternalLink, FileText } from 'lucide-react';
import { ADMIN_ROUTES } from '@/config/admin';
import { formatBytes, isImage } from '@/lib/media';
import { pdpMediaUsage } from '@/lib/pdpMedia';
import { MediaError, getMediaFile, isMediaConfigured } from '@/services/media.service';
import { readPdpMediaRecord } from '@/services/pdpMedia.service';
import { MediaActions } from '../_components/MediaActions';

/**
 * Admin → Media → one file, expanded: the whole image (or the file, opened in
 * a new tab), its details, and the same actions as its tile. Read from the
 * backend's /api/files/{id}/.
 */

export const metadata: Metadata = { title: 'Media file', robots: { index: false, follow: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ confirm?: string }> };

export default function MediaFilePage(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <Link href={ADMIN_ROUTES.MEDIA} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-theme-mid hover:text-theme-dark dark:text-neutral-400 dark:hover:text-neutral-100">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All media
      </Link>
      <Suspense fallback={<div className="h-[60vh] animate-pulse rounded-lg bg-theme-border/40 dark:bg-neutral-900" aria-hidden />}>
        <MediaFileView {...props} />
      </Suspense>
    </div>
  );
}

async function MediaFileView({ params, searchParams }: Props) {
  await connection();
  const [{ id }, search] = await Promise.all([params, searchParams]);

  if (!isMediaConfigured()) {
    return <Notice>The file API is not set up here: BACKEND_FILES_API_KEY is missing.</Notice>;
  }

  let file;
  try {
    file = await getMediaFile(id);
  } catch (err) {
    console.error('[admin/media] read failed:', err);
    return <Notice>{err instanceof MediaError ? err.message : 'The file could not be loaded. Try again in a minute.'}</Notice>;
  }
  if (!file) return <Notice>There is no file with this id. It may have been deleted.</Notice>;

  const here = ADMIN_ROUTES.MEDIA_FILE(file.id);
  const confirming = search.confirm === file.id;
  const inUse = confirming ? pdpMediaUsage((await readPdpMediaRecord()).record, file.id).map((u) => `${u.label}: ${u.slot}`) : [];
  const video = file.contentType.startsWith('video/');

  return (
    <article className="overflow-hidden rounded-lg border border-theme-border bg-theme-bg dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex min-h-64 items-center justify-center bg-[repeating-conic-gradient(#f1f1f1_0_25%,#fff_0_50%)] bg-[length:20px_20px] p-4 dark:bg-[repeating-conic-gradient(#1c1c1c_0_25%,#111_0_50%)]">
        {isImage(file) ? (
          <Image
            src={file.url}
            alt={file.name}
            width={file.width ?? 1600}
            height={file.height ?? 1200}
            unoptimized
            priority
            className="h-auto max-h-[70vh] w-auto max-w-full object-contain"
          />
        ) : video ? (
          <video src={file.url} controls preload="metadata" className="max-h-[70vh] max-w-full" />
        ) : (
          <a href={file.public ? file.url : ADMIN_ROUTES.MEDIA_DOWNLOAD(file.id)} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 text-sm font-semibold text-theme-mid hover:text-theme-dark dark:text-neutral-400 dark:hover:text-neutral-100">
            <FileText className="h-14 w-14" aria-hidden />
            <span className="inline-flex items-center gap-1">
              Open the file <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </span>
          </a>
        )}
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-start sm:p-5">
        <div className="min-w-0">
          <h1 className="text-base font-extrabold tracking-tight break-words text-theme-dark dark:text-white">{file.name}</h1>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-theme-muted dark:text-neutral-500">Type</dt>
            <dd className="text-theme-dark dark:text-neutral-200">{file.contentType}</dd>
            <dt className="text-theme-muted dark:text-neutral-500">Size</dt>
            <dd className="text-theme-dark tabular-nums dark:text-neutral-200">
              {formatBytes(file.size)}
              {file.width && file.height ? ` · ${file.width}×${file.height}px` : ''}
            </dd>
            {file.createdAt && (
              <>
                <dt className="text-theme-muted dark:text-neutral-500">Uploaded</dt>
                <dd className="text-theme-dark dark:text-neutral-200">{formatDate(file.createdAt)}</dd>
              </>
            )}
            <dt className="text-theme-muted dark:text-neutral-500">URL</dt>
            <dd className="min-w-0">
              {!file.public ? (
                <span className="text-theme-dark dark:text-neutral-200">Private: the backend serves it only to this admin (Download). It cannot be linked from the site.</span>
              ) : (
              <a href={file.url} target="_blank" rel="noopener noreferrer" className="font-mono text-xs break-all text-theme-primary underline dark:text-red-300">
                {file.url}
              </a>
              )}
            </dd>
          </dl>
        </div>
        <div className="sm:min-w-44">
          <MediaActions
            file={file}
            page={1}
            confirming={confirming}
            inUse={inUse}
            confirmHref={`${here}?confirm=${file.id}`}
            cancelHref={here}
            showExpand={false}
          />
        </div>
      </div>
    </article>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Los_Angeles' });
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
      {children}
    </p>
  );
}
