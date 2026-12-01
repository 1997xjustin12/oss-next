'use server';

import { updateTag } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { ADMIN_ROUTES } from '@/config/admin';
import { CACHE_TAGS } from '@/config/cache';
import { hasAdminAccess } from '@/lib/adminGuard';
import { findPdpStem, parseStemForm } from '@/lib/pdpMedia';
import { savePdpStemMedia } from '@/services/pdpMedia.service';

/**
 * Admin → Container Media: save or reset one spec stem.
 *
 * Re-checks admin access (a Server Action is its own endpoint; the layout gate
 * does not cover it). The picked files arrive as JSON from the pickers' hidden
 * inputs, so they are checked like anything else the browser sends
 * (lib/pdpMedia.ts `parseStemForm`): a file that fails is refused with the
 * reason, never dropped quietly. `updateTag` so the product pages, listing,
 * homepage and configurator show the change on the next request.
 */

const field = (form: FormData, name: string) => String(form.get(name) ?? '');

function back(stem: string, params: Record<string, string>): never {
  redirect(`${ADMIN_ROUTES.PDP_MEDIA_STEM(stem)}?${new URLSearchParams(params)}`);
}

export async function savePdpMediaAction(form: FormData): Promise<void> {
  if (!(await hasAdminAccess())) notFound();
  const stem = field(form, 'stem');
  if (!findPdpStem(stem)) notFound();

  const parsed = parseStemForm({
    gallery: field(form, 'gallery'),
    poster: field(form, 'poster'),
    expectImage: field(form, 'expectImage'),
    guidePdf: field(form, 'guidePdf'),
    dimensionsPdf: field(form, 'dimensionsPdf'),
    videoTitle: field(form, 'videoTitle'),
    videoDuration: field(form, 'videoDuration'),
  });
  if (!parsed.ok) back(stem, { error: parsed.error });

  try {
    await savePdpStemMedia(stem, parsed.media);
  } catch (err) {
    console.error('[pdp-media] save failed:', err);
    back(stem, { error: 'Could not save: the settings store is unreachable. Try again in a minute.' });
  }
  updateTag(CACHE_TAGS.PDP_MEDIA);
  back(stem, { saved: '1' });
}

/** Clear every slot of a stem: it shows its site files again. Reached through a confirm step. */
export async function resetPdpMediaAction(form: FormData): Promise<void> {
  if (!(await hasAdminAccess())) notFound();
  const stem = field(form, 'stem');
  if (!findPdpStem(stem)) notFound();

  try {
    await savePdpStemMedia(stem, null);
  } catch (err) {
    console.error('[pdp-media] reset failed:', err);
    back(stem, { error: 'Could not reset: the settings store is unreachable. Try again in a minute.' });
  }
  updateTag(CACHE_TAGS.PDP_MEDIA);
  back(stem, { saved: 'reset' });
}
