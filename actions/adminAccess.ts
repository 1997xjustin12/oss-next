'use server';

import { notFound, redirect } from 'next/navigation';
import { ADMIN_ROUTES } from '@/config/admin';
import { addAdminUser, removeAdminUser } from '@/lib/adminAccess';
import { currentAdminSession } from '@/lib/adminGuard';

/**
 * Admin → Admin Access: add or remove someone on the store admin list.
 *
 * Owners only (config/adminAccess.ts), re-checked here: a Server Action is its
 * own endpoint, and neither the layout gate nor the page's hiding of the form
 * covers it. Anyone else gets a 404, as for every admin action. On a local dev
 * box nobody is an owner, since it shares Redis with production.
 *
 * A removal takes effect on that person's next admin request, and their open
 * admin tab leaves within 30 seconds (AdminSessionWatch).
 */
export async function addAdminUserAction(formData: FormData): Promise<void> {
  const session = await currentAdminSession();
  if (session?.status !== 'owner') notFound();

  const identity = String(formData.get('identity') ?? '');
  const result = await addAdminUser(identity, session.user);
  redirect(resultUrl(result, 'added', identity));
}

export async function removeAdminUserAction(formData: FormData): Promise<void> {
  const session = await currentAdminSession();
  if (session?.status !== 'owner') notFound();

  const identity = String(formData.get('identity') ?? '');
  const result = await removeAdminUser(identity, session.user);
  redirect(resultUrl(result, 'removed', identity));
}

function resultUrl(result: { ok: true } | { ok: false; error: string }, done: string, identity: string): string {
  const params = new URLSearchParams(result.ok ? { [done]: identity.trim().toLowerCase() } : { error: result.error });
  return `${ADMIN_ROUTES.ACCESS}?${params}`;
}
