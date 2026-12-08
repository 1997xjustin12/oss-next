import { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { AlertTriangle, CheckCircle2, Lock, UserCog, UserMinus, UserPlus } from 'lucide-react';
import { addAdminUserAction, removeAdminUserAction } from '@/actions/adminAccess';
import { ADMIN_OWNERS } from '@/config/adminAccess';
import { readAdminAccess, type AdminAccessRecord } from '@/lib/adminAccess';
import { currentAdminSession } from '@/lib/adminGuard';

/**
 * Admin → Admin Access: who may use this admin.
 *
 * Owners (config/adminAccess.ts) are fixed in the code: always admins, the
 * fallback if Redis is down, and the only ones who may change the list below.
 * Everyone else is on the list, kept in Redis (lib/adminAccess.ts). Other
 * admins see the list read-only.
 */

export const metadata: Metadata = { title: 'Admin Access' };

type Props = {
  searchParams: Promise<{ added?: string; removed?: string; error?: string }>;
};

const CARD = 'rounded-lg border border-theme-border bg-theme-bg p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900';
const BUTTON =
  'inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/40';

function when(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Los_Angeles' });
}

export default function AdminAccessPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-theme-dark dark:text-white">
          <UserCog className="h-5 w-5 text-theme-primary" aria-hidden />
          Admin Access
        </h1>
        <p className="mt-1 text-sm text-theme-muted dark:text-neutral-400">
          Who can use this store admin. They sign in with their store account at /my-account; being listed here is what
          opens the admin for them.
        </p>
      </header>

      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-theme-subtle dark:bg-neutral-900" />}>
        <AccessList searchParams={searchParams} />
      </Suspense>

      <footer className="mt-8 space-y-2 rounded-lg border border-dashed border-theme-border p-4 text-xs leading-relaxed text-theme-muted dark:border-neutral-700 dark:text-neutral-500">
        <p>
          <strong className="font-semibold">Removing someone</strong> takes effect at once: their next click in the admin
          fails, and an admin tab they have open closes within 30 seconds.
        </p>
        <p>
          <strong className="font-semibold">Passwords:</strong> owners and everyone listed here can’t reset or change their
          password on the store’s pages; they are told to contact their administrator.
        </p>
      </footer>
    </div>
  );
}

async function AccessList({ searchParams }: Props) {
  await connection();
  const [params, session] = await Promise.all([searchParams, currentAdminSession()]);
  const isOwner = session?.status === 'owner';

  let record: AdminAccessRecord | null = null;
  try {
    record = await readAdminAccess();
  } catch {
    record = null;
  }

  return (
    <>
      {params.added && <Notice>Added {params.added}. They get the admin the next time they sign in.</Notice>}
      {params.removed && <Notice>Removed {params.removed}. Their admin access ended now.</Notice>}
      {params.error && (
        <p role="alert" className="mb-6 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          {params.error}
        </p>
      )}

      <section className={CARD} aria-labelledby="owners-heading">
        <h2 id="owners-heading" className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
          <Lock className="h-4 w-4 text-theme-primary" aria-hidden />
          Owners
        </h2>
        <p className="mt-1 text-xs text-theme-muted dark:text-neutral-400">
          Always have access and are the only ones who can change the list below. Fixed in the site’s code: changing them
          takes a developer.
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {ADMIN_OWNERS.map((owner) => (
            <li key={owner} className="rounded-full border border-theme-border px-3 py-1 font-mono text-sm dark:border-neutral-700">
              {owner}
            </li>
          ))}
        </ul>
      </section>

      <section className={`${CARD} mt-6`} aria-labelledby="list-heading">
        <h2 id="list-heading" className="text-sm font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
          Admins
        </h2>
        {!isOwner && (
          <p className="mt-1 text-xs text-theme-muted dark:text-neutral-400">
            {session?.user === 'local-dev'
              ? 'Read-only on a local dev box: it shares the live list, so changes are made on the live site by an owner.'
              : 'Read-only: only owners can add or remove admins.'}
          </p>
        )}

        {!record ? (
          <p className="mt-3 text-sm font-semibold text-red-700 dark:text-red-300">The list can’t be read right now (Redis). Owners still have access.</p>
        ) : record.users.length === 0 ? (
          <p className="mt-3 text-sm text-theme-muted dark:text-neutral-400">Nobody besides the owners.</p>
        ) : (
          <ul className="mt-3 divide-y divide-theme-border dark:divide-neutral-800">
            {record.users.map((user) => (
              <li key={user.identity} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold text-theme-dark dark:text-neutral-100">{user.identity}</p>
                  <p className="text-xs text-theme-muted dark:text-neutral-500">
                    Added by {user.addedBy}
                    {user.addedAt.includes('T') ? `, ${when(user.addedAt)}` : ''}
                  </p>
                </div>
                {isOwner && (
                  <form action={removeAdminUserAction}>
                    <input type="hidden" name="identity" value={user.identity} />
                    <button
                      type="submit"
                      aria-label={`Remove ${user.identity}`}
                      className={`${BUTTON} border border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40`}
                    >
                      <UserMinus className="h-4 w-4" aria-hidden />
                      Remove
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}

        {isOwner && record && (
          <form action={addAdminUserAction} className="mt-4 flex flex-wrap items-end gap-2 border-t border-theme-border pt-4 dark:border-neutral-800">
            <div className="min-w-0 flex-1">
              <label htmlFor="admin-identity" className="mb-1 block text-xs font-bold uppercase tracking-wider text-theme-muted dark:text-neutral-400">
                Username or email
              </label>
              <input
                id="admin-identity"
                name="identity"
                required
                maxLength={150}
                autoComplete="off"
                spellCheck={false}
                placeholder="e.g. jane_os"
                className="h-10 w-full rounded-md border border-theme-border bg-white px-3 font-mono text-sm dark:border-neutral-700 dark:bg-neutral-950"
              />
            </div>
            <button type="submit" className={`${BUTTON} bg-theme-primary text-white hover:bg-theme-primary-dark`}>
              <UserPlus className="h-4 w-4" aria-hidden />
              Add admin
            </button>
          </form>
        )}

        {record?.updatedAt && (
          <p className="mt-3 text-xs text-theme-muted dark:text-neutral-500">
            Last changed by {record.updatedBy}, {when(record.updatedAt)}.
          </p>
        )}
        {record && !record.updatedAt && (
          <p className="mt-3 text-xs text-theme-muted dark:text-neutral-500">The initial list: nobody has changed it yet.</p>
        )}
      </section>

      {record && record.history.length > 0 && (
        <section className={`${CARD} mt-6`} aria-labelledby="history-heading">
          <h2 id="history-heading" className="text-sm font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
            Changes
          </h2>
          <ul className="mt-3 space-y-1 text-sm">
            {record.history.slice(0, 20).map((change, i) => (
              <li key={`${change.at}-${i}`} className="text-theme-dark-2 dark:text-neutral-300">
                <span className="text-theme-muted dark:text-neutral-500">{when(change.at)}</span> · {change.by}{' '}
                {change.action === 'add' ? 'added' : 'removed'} <span className="font-mono">{change.identity}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="mb-6 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400">
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
      {children}
    </p>
  );
}
