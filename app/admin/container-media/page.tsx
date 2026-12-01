import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { AlertTriangle, Clapperboard } from 'lucide-react';
import { ADMIN_ROUTES } from '@/config/admin';
import { PDP_MEDIA_STEMS } from '@/lib/pdpMedia';
import { pdpSiteFiles } from '@/lib/pdpMediaSiteFiles';
import { readPdpMediaRecord } from '@/services/pdpMedia.service';
import type { PdpStemMedia } from '@/types/pdpMedia';

/**
 * Admin → Container Media: the 15 shipping-container spec stems and, per
 * slot, where its media comes from: picked here, the site's own file, or none.
 * Shipping containers only; accessories never read these (lib/pdpMedia.ts).
 */

export const metadata: Metadata = { title: 'Container Media', robots: { index: false, follow: false } };

const CARD = 'rounded-lg border border-theme-border bg-theme-bg dark:border-neutral-800 dark:bg-neutral-900';

export default function ContainerMediaPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-theme-dark dark:text-white">
          <Clapperboard className="h-5 w-5 text-theme-primary" aria-hidden />
          Container Media
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-theme-muted dark:text-neutral-400">
          The photos, video image and spec sheets each shipping-container spec shows on its product page, listing tile
          and quote. Pick files from Media to replace the site&apos;s own; an empty slot keeps the site file. Walkaround
          videos stay site files for now: the file store does not accept video.
        </p>
      </header>
      <Suspense fallback={<div className={`${CARD} h-[600px] animate-pulse`} />}>
        <StemTable />
      </Suspense>
    </div>
  );
}

type Source = 'picked' | 'site' | 'none';

function Badge({ source, children }: { source: Source; children: React.ReactNode }) {
  const tone =
    source === 'picked'
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-400'
      : source === 'site'
        ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300'
        : 'bg-theme-subtle text-theme-muted dark:bg-neutral-800 dark:text-neutral-500';
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${tone}`}>{children}</span>;
}

function slot(picked: boolean, site: boolean): Source {
  return picked ? 'picked' : site ? 'site' : 'none';
}

const LABEL: Record<Source, string> = { picked: 'Picked', site: 'Site file', none: 'None' };

async function StemTable() {
  await connection();
  const { record, error } = await readPdpMediaRecord();

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          The settings could not be read ({error}). The site is showing its own files.
        </p>
      )}
      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-theme-border text-xs text-theme-muted dark:border-neutral-800 dark:text-neutral-400">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Spec</th>
              <th scope="col" className="px-3 py-3 font-semibold">Gallery photos</th>
              <th scope="col" className="px-3 py-3 font-semibold">Video</th>
              <th scope="col" className="px-3 py-3 font-semibold">Video image</th>
              <th scope="col" className="px-3 py-3 font-semibold">What to expect</th>
              <th scope="col" className="px-3 py-3 font-semibold">Guide PDF</th>
              <th scope="col" className="px-3 py-3 font-semibold">Dimensions PDF</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">Edit</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-theme-border dark:divide-neutral-800">
            {PDP_MEDIA_STEMS.map(({ stem, label }) => {
              const media: Partial<PdpStemMedia> = record[stem] ?? {};
              const site = pdpSiteFiles(stem);
              const gallery = slot(!!media.gallery?.length, site.gallery.length > 0);
              const galleryCount = media.gallery?.length || site.gallery.length;
              const cells: [Source, string][] = [
                [gallery, gallery === 'none' ? 'Product photos' : `${LABEL[gallery]} · ${galleryCount}`],
                [site.video ? 'site' : 'none', site.video ? 'Site file' : 'None'],
                [slot(!!media.poster, !!site.poster), LABEL[slot(!!media.poster, !!site.poster)]],
                [slot(!!media.expectImage, !!site.expectImage), LABEL[slot(!!media.expectImage, !!site.expectImage)]],
                [slot(!!media.guidePdf, !!site.guidePdf), LABEL[slot(!!media.guidePdf, !!site.guidePdf)]],
                [slot(!!media.dimensionsPdf, !!site.dimensionsPdf), LABEL[slot(!!media.dimensionsPdf, !!site.dimensionsPdf)]],
              ];
              return (
                <tr key={stem} className="hover:bg-theme-subtle/60 dark:hover:bg-neutral-800/40">
                  <th scope="row" className="px-4 py-3 font-semibold text-theme-dark dark:text-neutral-100">
                    <Link href={ADMIN_ROUTES.PDP_MEDIA_STEM(stem)} className="hover:underline">
                      {label}
                    </Link>
                    <span className="block font-mono text-[11px] font-normal text-theme-muted">{stem}</span>
                  </th>
                  {cells.map(([source, text], i) => (
                    <td key={i} className="px-3 py-3">
                      <Badge source={source}>{text}</Badge>
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right">
                    <Link href={ADMIN_ROUTES.PDP_MEDIA_STEM(stem)} className="rounded-md border border-theme-border px-2.5 py-1 text-xs font-semibold text-theme-dark hover:bg-theme-subtle dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800">
                      Edit
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
