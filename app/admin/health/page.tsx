import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { CheckCircle2, Database, ExternalLink, HeartPulse, RefreshCw, Search, Server, XCircle } from 'lucide-react';
import { ADMIN_ROUTES } from '@/config/admin';
import { ROUTES } from '@/config/routes';
import { HEALTH_CHECKS_TTL_MS, formatUptime, liveness, summarizeChecks } from '@/lib/health';
import { checkDependencies } from '@/services/health.service';
import type { LucideIcon } from 'lucide-react';

/**
 * Admin → Site Health: what GET /api/health?checks reports, readable.
 *
 * It calls the same code as the endpoint rather than fetching it, so it shows
 * this container's own view, and shares its 10-second round of checks: opening
 * this page and polling the endpoint never add up to more than one round.
 */

export const metadata: Metadata = { title: 'Site Health' };

const CARD =
  'rounded-lg border border-theme-border bg-theme-bg p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900';

type Row = {
  icon: LucideIcon;
  label: string;
  what: string;
  ok: boolean;
  detail: string;
};

export default async function HealthPage() {
  // Per request: the page must show now, not the moment it was built.
  await connection();
  const [app, checks] = await Promise.all([liveness(), checkDependencies()]);
  const healthy = summarizeChecks(checks) === 'ok';

  const rows: Row[] = [
    {
      icon: Server,
      label: 'App server',
      what: 'This Next.js process. What the load balancer and Docker check.',
      ok: true,
      detail: `Up ${formatUptime(app.uptimeSeconds)}`,
    },
    {
      icon: Database,
      label: 'Redis',
      what: 'Admin settings, carts, maintenance flag and shared caches.',
      ok: checks.redis.ok,
      detail: checks.redis.ok ? `Answered in ${checks.redis.ms} ms` : `No answer (${checks.redis.ms} ms)`,
    },
    {
      icon: Search,
      label: 'Elasticsearch',
      what: 'Products, listings and search.',
      ok: checks.elasticsearch.ok,
      detail: checks.elasticsearch.ok
        ? `Answered in ${checks.elasticsearch.ms} ms`
        : `No answer (${checks.elasticsearch.ms} ms)`,
    },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-theme-dark dark:text-white">
            <HeartPulse className="h-5 w-5 text-theme-primary" aria-hidden />
            Site Health
          </h1>
          <p className="mt-1 text-sm text-theme-muted dark:text-neutral-400">
            Whether the storefront and the services it depends on are answering, as seen from this server.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href={ADMIN_ROUTES.HEALTH}
            prefetch={false}
            className="inline-flex items-center gap-1.5 rounded-md border border-theme-border px-3 py-2 text-sm font-bold text-theme-dark transition-colors hover:border-theme-primary hover:text-theme-primary focus:outline-none focus:ring-2 focus:ring-theme-primary/40 dark:border-neutral-700 dark:text-neutral-200"
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            Check again
          </Link>
          <Link
            href={ROUTES.HEALTH_CHECKS}
            prefetch={false}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 rounded-md bg-theme-primary px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-theme-primary-dark focus:outline-none focus:ring-2 focus:ring-theme-primary/40"
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            Open /api/health?checks
            <span className="sr-only">(opens in a new tab)</span>
          </Link>
        </div>
      </header>

      <p
        role="status"
        className={
          healthy
            ? 'mb-6 flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400'
            : 'mb-6 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400'
        }
      >
        {healthy ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
        ) : (
          <XCircle className="h-4 w-4 shrink-0" aria-hidden />
        )}
        {healthy
          ? 'Everything is answering.'
          : 'Something is down. The site keeps serving what it has cached, but new data may not load.'}
      </p>

      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.label} className={CARD}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <row.icon className="mt-0.5 h-4 w-4 shrink-0 text-theme-muted dark:text-neutral-400" aria-hidden />
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-theme-dark dark:text-neutral-100">{row.label}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-theme-muted dark:text-neutral-400">{row.what}</p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <span
                  className={
                    row.ok
                      ? 'inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                      : 'inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800 dark:bg-red-950/60 dark:text-red-400'
                  }
                >
                  {row.ok ? 'Up' : 'Down'}
                </span>
                <p className="mt-1 text-xs text-theme-muted dark:text-neutral-400">{row.detail}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
        <div className="flex justify-between gap-3 sm:block">
          <dt className="font-semibold text-theme-dark dark:text-neutral-300">Build</dt>
          <dd className="font-mono text-theme-muted dark:text-neutral-400">
            {app.commit ?? 'not reported (the image was built without GIT_COMMIT)'}
          </dd>
        </div>
        <div className="flex justify-between gap-3 sm:block">
          <dt className="font-semibold text-theme-dark dark:text-neutral-300">Checked</dt>
          <dd className="text-theme-muted dark:text-neutral-400">
            <time dateTime={app.time}>{new Date(app.time).toUTCString()}</time>
          </dd>
        </div>
      </dl>

      <footer className="mt-8 rounded-lg border border-dashed border-theme-border p-4 text-xs leading-relaxed text-theme-muted dark:border-neutral-700 dark:text-neutral-500">
        <p className="font-semibold text-theme-dark dark:text-neutral-300">The endpoints</p>
        <p className="mt-1">
          <code className="font-mono">GET {ROUTES.HEALTH}</code> is for the load balancer and Docker: it only says
          this server answers, so an outage elsewhere never takes every server out at once.{' '}
          <code className="font-mono">GET {ROUTES.HEALTH_CHECKS}</code> adds Redis and Elasticsearch and answers 503
          when one is down. Both are public. Checks run at most once every {HEALTH_CHECKS_TTL_MS / 1000} seconds per
          server, so &ldquo;Check again&rdquo; within that window shows the same result.
        </p>
      </footer>
    </div>
  );
}
