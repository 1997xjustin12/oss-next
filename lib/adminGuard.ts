// The admin gate as seen from a Server Component, Server Action or Route Handler.
//
// Split out from lib/admin.ts because this reads `cookies()` from next/headers,
// which is unavailable in the Edge runtime the proxy runs in. The proxy uses
// lib/admin.ts + lib/adminSession.ts directly and stays clear of this file.
//
// Beyond the cookie's signature, every check here asks the access list again
// (lib/adminAccess.ts): someone an owner removed is refused on their next
// request, not when their 7-day cookie expires.

import { cookies } from 'next/headers';
import { isAdminOpenEnv } from './admin';
import { adminStatus, type AdminStatus } from './adminAccess';
import { ADMIN_COOKIE, verifyAdminTokenIdentity } from './adminSession';

/** Who is behind this request and what they may do, or null for nobody. */
export type AdminSession = { user: string; status: Extract<AdminStatus, 'owner' | 'admin'> };

/**
 * The admin behind this request, re-checked against the access list, or null.
 *
 * On an open dev box it is a placeholder admin (not an owner): local dev
 * shares Redis with production, so it must not edit the live access list.
 * When the list can't be read, only owners get in (fail closed).
 */
export async function currentAdminSession(): Promise<AdminSession | null> {
  if (isAdminOpenEnv()) return { user: 'local-dev', status: 'admin' };

  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const identity = await verifyAdminTokenIdentity(token);
  if (!identity) return null;
  const status = await adminStatus(identity.username, identity.email);
  return status === 'owner' || status === 'admin' ? { user: identity.username, status } : null;
}

/** The identity of the admin behind this request, or null (for audit lines and "saved by"). */
export async function currentAdminUser(): Promise<string | null> {
  return (await currentAdminSession())?.user ?? null;
}

/** May this request use the admin section? */
export async function hasAdminAccess(): Promise<boolean> {
  return (await currentAdminSession()) !== null;
}

/** May this request change the access list? Owners only. */
export async function isAdminOwner(): Promise<boolean> {
  return (await currentAdminSession())?.status === 'owner';
}
