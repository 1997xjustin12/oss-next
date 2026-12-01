'use server';

import { notFound, redirect } from 'next/navigation';
import { ADMIN_ROUTES } from '@/config/admin';
import { hasAdminAccess } from '@/lib/adminGuard';
import { isMediaId } from '@/lib/media';
import { MediaError, deleteMediaFile } from '@/services/media.service';

/**
 * Admin → Media. A Server Action is its own endpoint, so it re-checks admin
 * access (the layout gate does not cover it). Uploads are not here: they go
 * through app/admin/media/upload/route.ts, because a Server Action body is
 * capped at 1MB and raising that cap would raise it for every action on the site.
 */

/** Back to the grid page the delete was made from, with a message. */
function back(page: string, message: Record<string, string>): never {
  const params = new URLSearchParams(message);
  const n = Number(page);
  if (Number.isInteger(n) && n > 1) params.set('page', String(n));
  redirect(`${ADMIN_ROUTES.MEDIA}?${params}`);
}

export async function deleteMediaAction(form: FormData): Promise<void> {
  if (!(await hasAdminAccess())) notFound();

  const id = String(form.get('id') ?? '');
  const page = String(form.get('page') ?? '');
  if (!isMediaId(id)) back(page, { error: 'That is not a file id.' });

  try {
    await deleteMediaFile(id);
  } catch (err) {
    back(page, { error: err instanceof MediaError ? err.message : 'Could not delete the file. Try again in a minute.' });
  }
  back(page, { done: 'deleted' });
}
