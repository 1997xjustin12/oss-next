import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { AlertTriangle, ArrowLeft, CheckCircle2, Clapperboard } from 'lucide-react';
import { resetPdpMediaAction, savePdpMediaAction } from '@/actions/pdpMedia';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { ADMIN_ROUTES } from '@/config/admin';
import { PDP_GALLERY_MAX, PDP_MEDIA_HOSTS, PDP_VIDEO_TITLE_MAX } from '@/config/pdpMedia';
import { EMPTY_STEM_MEDIA, findPdpStem } from '@/lib/pdpMedia';
import { pdpSiteFiles } from '@/lib/pdpMediaSiteFiles';
import { readPdpMediaRecord } from '@/services/pdpMedia.service';

/**
 * Admin → Container Media → one spec stem: pick its gallery photos, video
 * image and spec sheets from Media (components/admin/MediaPicker.tsx), set the
 * video's title and duration. Every slot says what shows when it is empty.
 */

export const metadata: Metadata = { title: 'Container Media', robots: { index: false, follow: false } };

type Props = { params: Promise<{ stem: string }>; searchParams: Promise<{ saved?: string; error?: string; confirm?: string }> };

const CARD = 'rounded-lg border border-theme-border bg-theme-bg p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900';
const INPUT =
  'w-full rounded-md border border-theme-border bg-white px-3 py-2 text-sm text-theme-dark focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/30 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-white';

export default function ContainerMediaStemPage(props: Props) {
  return (
    <div className="mx-auto max-w-5xl">
      <Link href={ADMIN_ROUTES.PDP_MEDIA} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-theme-mid hover:text-theme-dark dark:text-neutral-400 dark:hover:text-neutral-100">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All specs
      </Link>
      <Suspense fallback={<div className={`${CARD} h-[700px] animate-pulse`} />}>
        <StemEditor {...props} />
      </Suspense>
    </div>
  );
}

/** "Empty: the site file x.webp" / "Empty: nothing shows", with a link to the file. */
function Fallback({ path, none }: { path: string | null; none: string }) {
  if (!path) return <>Empty: {none}</>;
  return (
    <>
      Empty: the site file{' '}
      <a href={path} target="_blank" rel="noopener noreferrer" className="font-mono text-theme-primary underline dark:text-red-300">
        {path.split('/').pop()}
      </a>
    </>
  );
}

async function StemEditor({ params, searchParams }: Props) {
  await connection();
  const [{ stem }, search] = await Promise.all([params, searchParams]);
  const spec = findPdpStem(stem);
  if (!spec) {
    return <p className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">There is no shipping-container spec “{stem}”.</p>;
  }

  const { record, error } = await readPdpMediaRecord();
  const media = record[stem] ?? EMPTY_STEM_MEDIA;
  const site = pdpSiteFiles(stem);
  const here = ADMIN_ROUTES.PDP_MEDIA_STEM(stem);
  const hasSettings = !!record[stem];

  return (
    <>
      <header className="mb-5">
        <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-theme-dark dark:text-white">
          <Clapperboard className="h-5 w-5 text-theme-primary" aria-hidden />
          {spec.label}
        </h1>
        <p className="mt-1 text-sm text-theme-muted dark:text-neutral-400">
          Every shipping container with these specs, at every depot. <span className="font-mono">{stem}</span>
        </p>
      </header>

      {search.saved && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          {search.saved === 'reset' ? 'Reset: this spec shows the site files again.' : 'Saved. The site shows it on the next page load.'}
        </p>
      )}
      {(search.error || error) && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          {search.error ?? `The saved settings could not be read (${error}). Saving now would replace them.`}
        </p>
      )}

      <form action={savePdpMediaAction} className="flex flex-col gap-5">
        <input type="hidden" name="stem" value={stem} />

        <section className={CARD} aria-labelledby="gallery-heading">
          <h2 id="gallery-heading" className="sr-only">Gallery</h2>
          <MediaPicker
            allowedHosts={PDP_MEDIA_HOSTS}
            name="gallery"
            label="Gallery photos"
            kind="image"
            multiple
            max={PDP_GALLERY_MAX}
            defaultValue={media.gallery}
            hint={
              site.gallery.length
                ? `In this order on the product page, listing tile (the first) and quote. Empty: the ${site.gallery.length} site photos.`
                : 'In this order on the product page, listing tile (the first) and quote. Empty: each product’s own photos.'
            }
          />
        </section>

        <section className={CARD} aria-labelledby="video-heading">
          <h2 id="video-heading" className="text-sm font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
            Walkaround video
          </h2>
          <p className="mt-1 text-xs text-theme-muted dark:text-neutral-400">
            {site.video ? (
              <>
                Video: the site file{' '}
                <a href={site.video} target="_blank" rel="noopener noreferrer" className="font-mono text-theme-primary underline dark:text-red-300">
                  {site.video.split('/').pop()}
                </a>{' '}
                (videos cannot be uploaded to Media yet).
              </>
            ) : (
              'This spec has no walkaround video, so the image, title and duration below are not shown until it has one.'
            )}
          </p>
          <div className="mt-4 grid gap-5 lg:grid-cols-2">
            <MediaPicker
              allowedHosts={PDP_MEDIA_HOSTS}
              name="poster"
              label="Video image"
              kind="image"
              defaultValue={media.poster ? [media.poster] : []}
              hint={<><span>Shown before playback, and as the share image. </span><Fallback path={site.poster} none="the first gallery photo" /></>}
            />
            <div className="flex flex-col gap-4">
              <label className="block">
                <span className="text-sm font-semibold text-theme-dark dark:text-neutral-100">Video title</span>
                <span className="mt-0.5 block text-xs text-theme-muted dark:text-neutral-400">What a screen reader announces. Empty: built from the specs.</span>
                <input name="videoTitle" defaultValue={media.videoTitle} maxLength={PDP_VIDEO_TITLE_MAX} className={`${INPUT} mt-2`} />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-theme-dark dark:text-neutral-100">Duration</span>
                <span className="mt-0.5 block text-xs text-theme-muted dark:text-neutral-400">Shown on the thumbnail, like 0:42. Empty: none.</span>
                <input name="videoDuration" defaultValue={media.videoDuration} placeholder="0:42" pattern="(\d{1,2}:)?\d{1,2}:[0-5]\d" className={`${INPUT} mt-2 max-w-32`} />
              </label>
            </div>
          </div>
        </section>

        <section className={CARD} aria-labelledby="resources-heading">
          <h2 id="resources-heading" className="text-sm font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
            Resources row
          </h2>
          <p className="mt-1 text-xs text-theme-muted dark:text-neutral-400">The buttons under “Resources” on the product page. PDFs uploaded to Media are private on the backend for now, so they cannot be picked: the PDF slots keep the site files until the backend serves PDFs publicly.</p>
          <div className="mt-4 grid gap-5 lg:grid-cols-3">
            <MediaPicker allowedHosts={PDP_MEDIA_HOSTS} name="expectImage" label="“What to expect” image" kind="image" defaultValue={media.expectImage ? [media.expectImage] : []} hint={<Fallback path={site.expectImage} none="no button" />} />
            <MediaPicker allowedHosts={PDP_MEDIA_HOSTS} name="guidePdf" label="Complete guide PDF" kind="document" defaultValue={media.guidePdf ? [media.guidePdf] : []} hint={<Fallback path={site.guidePdf} none="no button" />} />
            <MediaPicker allowedHosts={PDP_MEDIA_HOSTS} name="dimensionsPdf" label="Dimensions PDF" kind="document" defaultValue={media.dimensionsPdf ? [media.dimensionsPdf] : []} hint={<Fallback path={site.dimensionsPdf} none="no button" />} />
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="rounded-md bg-theme-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-theme-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/40">
            Save
          </button>
          <p className="text-xs text-theme-muted dark:text-neutral-400">Live on the next page load. The site files are never changed or deleted.</p>
        </div>
      </form>

      {hasSettings && (
        <section className={`${CARD} mt-8`} aria-labelledby="reset-heading">
          <h2 id="reset-heading" className="text-sm font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
            Reset this spec
          </h2>
          {search.confirm === 'reset' ? (
            <form action={resetPdpMediaAction} className="mt-2 flex flex-wrap items-center gap-3">
              <input type="hidden" name="stem" value={stem} />
              <p className="text-sm text-red-700 dark:text-red-400">Clear every slot above? The files stay in Media.</p>
              <button type="submit" className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-red-700">
                Reset
              </button>
              <Link href={here} className="text-sm font-semibold text-theme-mid hover:underline dark:text-neutral-300">
                Cancel
              </Link>
            </form>
          ) : (
            <p className="mt-1 text-sm text-theme-muted dark:text-neutral-400">
              Back to the site files for every slot.{' '}
              <Link href={`${here}?confirm=reset`} className="font-semibold text-red-700 hover:underline dark:text-red-400">
                Reset…
              </Link>
            </p>
          )}
        </section>
      )}
    </>
  );
}
