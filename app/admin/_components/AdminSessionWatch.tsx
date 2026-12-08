'use client';

import { useEffect } from 'react';

/** How often an open admin tab asks whether its admin still has access. */
const CHECK_EVERY_MS = 30_000;

/** Where a removed admin is sent: their account page, which says why. */
const LEAVE_TO = '/my-account/?admin=removed';

/**
 * Signs a removed admin out of an open admin tab.
 *
 * Every admin request already re-checks the access list, so a removed admin's
 * next click fails. This covers the tab they leave open: every 30 seconds, and
 * whenever the tab is shown again, it asks /api/auth/admin-session. On
 * 'removed' (the server has also cleared the admin cookie) or 'none' (the
 * cookie expired), it leaves the admin for the account page. On 'unknown' (the
 * list could not be read) or a network error it does nothing: a Redis blip
 * must not throw anyone out.
 */
export function AdminSessionWatch() {
  useEffect(() => {
    let stopped = false;

    async function check() {
      if (stopped || document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/auth/admin-session', { cache: 'no-store' });
        const { state } = (await res.json()) as { state?: string };
        if (!stopped && (state === 'removed' || state === 'none')) window.location.replace(LEAVE_TO);
      } catch {
        // Offline or a hiccup: try again next time.
      }
    }

    const timer = window.setInterval(check, CHECK_EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void check();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return null;
}
