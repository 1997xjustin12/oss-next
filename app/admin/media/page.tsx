import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Images, Search, Upload } from 'lucide-react';
import { ADMIN_ROUTES } from '@/config/admin';
import { MEDIA_MAX_UPLOAD_BYTES, MEDIA_PAGE_SIZE, formatBytes, isMediaId } from '@/lib/media';
import { pdpMediaUsage } from '@/lib/pdpMedia';
import { readPdpMediaRecord } from '@/services/pdpMedia.service';
import { MediaError, isMediaConfigured, listMediaFiles } from '@/services/media.service';
import { MediaTile } from './_components/MediaTile';

/**
 * Admin → Media: the backend's file store (/api/files). Browse 25 to a page,
 * upload, and per file: expand, copy its URL, download, delete.
 *
 * Server-rendered throughout. The upload form posts to a Route Handler, delete
 * is a Server Action behind a confirm step carried in the URL (?confirm=<id>),
 * and pagination is links. The only client code is the copy button, which
 * needs the Clipboard API.
 */

export const metadata: Metadata = { title: 'Media', robots: { index: false, follow: false } };

type Search = { page?: string; q?: string; confirm?: string; done?: string; count?: string; error?: string };
type Props = { searchParams: Promise<Search> };

const CARD = 'rounded-lg border border-theme-border bg-theme-bg p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900';

export default function MediaAdminPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-theme-dark dark:text-white">
          <Images className="h-5 w-5 text-theme-primary" aria-hidden />
          Media
        </h1>
        <p className="mt-1 text-sm text-theme-muted dark:text-neutral-400">
          Images and files stored on the backend. Copy a file&apos;s URL to use it on a page.
        </p>
      </header>
      <Suspense fallback={<MediaSkeleton />}>
        <MediaAdmin searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MediaAdmin({ searchParams }: Props) {
  await connection();
  const search = await searchParams;

  if (!isMediaConfigured()) {
    return (
      <p className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
        The file API is not set up here. Add <code className="font-mono">BACKEND_FILES_API_KEY</code> (a file API key
        issued in the backend) to this environment and redeploy.
      </p>
    );
  }

  const requested = Math.max(1, Math.floor(Number(search.page)) || 1);
  const q = (search.q ?? '').trim().slice(0, 100);
  let data;
  let loadError: string | null = null;
  // The delete step names where the file is used, so a file still on a product page is not deleted unawares.
  const usage = isMediaId(search.confirm) ? pdpMediaUsage((await readPdpMediaRecord()).record, search.confirm).map((u) => `${u.label}: ${u.slot}`) : [];
  try {
    data = await listMediaFiles(requested, { query: q });
  } catch (err) {
    console.error('[admin/media] list failed:', err);
    loadError = err instanceof MediaError ? err.message : 'The files could not be loaded. Try again in a minute.';
  }

  const pageHref = (page: number, extra: Record<string, string> = {}) => {
    const params = new URLSearchParams(extra);
    if (q) params.set('q', q);
    if (page > 1) params.set('page', String(page));
    const query = params.toString();
    return query ? `${ADMIN_ROUTES.MEDIA}?${query}` : ADMIN_ROUTES.MEDIA;
  };

  const doneMessage =
    search.done === 'uploaded'
      ? `${Number(search.count) > 1 ? `${Number(search.count)} files` : 'File'} uploaded.`
      : search.done === 'deleted'
        ? 'File deleted.'
        : null;

  return (
    <>
      {doneMessage && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          {doneMessage}
        </p>
      )}
      {(search.error || loadError) && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          {search.error ?? loadError}
        </p>
      )}

      <section className={CARD} aria-labelledby="media-upload">
        <h2 id="media-upload" className="text-sm font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
          Upload
        </h2>
        <form
          action={ADMIN_ROUTES.MEDIA_UPLOAD}
          method="post"
          encType="multipart/form-data"
          className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <label className="min-w-0 flex-1">
            <span className="sr-only">Files to upload</span>
            <input
              type="file"
              name="files"
              multiple
              required
              className="block w-full text-sm text-theme-mid file:mr-3 file:rounded-md file:border-0 file:bg-theme-subtle file:px-3 file:py-2 file:text-sm file:font-semibold file:text-theme-dark hover:file:bg-theme-border dark:text-neutral-300 dark:file:bg-neutral-800 dark:file:text-neutral-100"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-theme-primary px-4 py-2 text-sm font-bold text-white hover:bg-theme-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/40"
          >
            <Upload className="h-4 w-4" aria-hidden />
            Upload
          </button>
        </form>
        <p className="mt-2 text-xs text-theme-muted dark:text-neutral-500">
          One or more files, up to {formatBytes(MEDIA_MAX_UPLOAD_BYTES)} per upload in total.
        </p>
      </section>

      <form method="get" action={ADMIN_ROUTES.MEDIA} role="search" className="mt-6 flex gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Search by file name</span>
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search by file name"
            className="w-full rounded-md border border-theme-border bg-white px-3 py-2 text-sm text-theme-dark focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/30 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-white"
          />
        </label>
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-md border border-theme-border px-3 py-2 text-sm font-semibold text-theme-dark hover:bg-theme-subtle dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">
          <Search className="h-4 w-4" aria-hidden />
          Search
        </button>
        {q && (
          <Link href={ADMIN_ROUTES.MEDIA} className="inline-flex items-center rounded-md px-2 text-sm font-semibold text-theme-mid hover:underline dark:text-neutral-300">
            Clear
          </Link>
        )}
      </form>

      {data && (
        <section className="mt-4" aria-labelledby="media-files">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="media-files" className="text-sm font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
              {q ? <>Files named like “{q}”</> : 'Files'} <span className="font-normal text-theme-muted">({data.total})</span>
            </h2>
            {data.files.length > 0 && (
              <p className="text-xs text-theme-muted tabular-nums dark:text-neutral-500">
                {(data.page - 1) * MEDIA_PAGE_SIZE + 1}–{(data.page - 1) * MEDIA_PAGE_SIZE + data.files.length} of {data.total}
              </p>
            )}
          </div>

          {data.files.length === 0 ? (
            <p className={`${CARD} text-sm text-theme-muted dark:text-neutral-400`}>
              {data.page > 1 ? (
                <>
                  Nothing on this page. <Link href={pageHref(1)} className="font-semibold text-theme-primary underline">Back to the first page</Link>
                </>
              ) : q ? (
                `No files named like “${q}”.`
              ) : (
                'No files yet. Upload one above.'
              )}
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {data.files.map((file, index) => (
                <li key={file.id}>
                  <MediaTile
                    file={file}
                    page={data.page}
                    confirming={search.confirm === file.id}
                    confirmHref={pageHref(data.page, { confirm: file.id })}
                    cancelHref={pageHref(data.page)}
                    eager={index < 5}
                    inUse={search.confirm === file.id ? usage : []}
                  />
                </li>
              ))}
            </ul>
          )}

          {data.pages > 1 && <Pagination page={data.page} pages={data.pages} href={pageHref} />}
        </section>
      )}
    </>
  );
}

/** Previous / numbered / next. Numbers: first, last, and two either side of the current page. */
function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  const shown = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const STEP = 'inline-flex h-9 min-w-9 items-center justify-center rounded-md border px-2.5 text-sm font-semibold';
  const IDLE = 'border-theme-border bg-theme-bg text-theme-mid hover:bg-theme-subtle dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800';
  const OFF = 'border-theme-border text-theme-muted opacity-40 dark:border-neutral-800';

  return (
    <nav aria-label="Media pages" className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={href(page - 1)} className={`${STEP} ${IDLE}`} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span className={`${STEP} ${OFF}`} aria-hidden>
          <ChevronLeft className="h-4 w-4" />
        </span>
      )}
      {shown.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - shown[i - 1] > 1 && <span className="px-1 text-theme-muted" aria-hidden>…</span>}
          {n === page ? (
            <span aria-current="page" className={`${STEP} border-theme-primary bg-theme-primary text-white`}>
              {n}
            </span>
          ) : (
            <Link href={href(n)} className={`${STEP} ${IDLE}`} aria-label={`Page ${n}`}>
              {n}
            </Link>
          )}
        </span>
      ))}
      {page < pages ? (
        <Link href={href(page + 1)} className={`${STEP} ${IDLE}`} aria-label="Next page">
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span className={`${STEP} ${OFF}`} aria-hidden>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}

function MediaSkeleton() {
  return (
    <div aria-hidden>
      <div className="h-32 animate-pulse rounded-lg bg-theme-border/40 dark:bg-neutral-900" />
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <li key={i} className="aspect-[4/5] animate-pulse rounded-lg bg-theme-border/40 dark:bg-neutral-900" />
        ))}
      </ul>
    </div>
  );
}
