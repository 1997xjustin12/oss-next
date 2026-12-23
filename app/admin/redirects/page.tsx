import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import {
  checkRedirectTargetsAction,
  discardRedirectsDraftAction,
  publishRedirectsAction,
  restoreRedirectsVersionAction,
  saveRedirectsDraftAction,
} from '@/actions/redirects'
import { PublishHistory } from '@/components/admin/PublishHistory'
import { ADMIN_ROUTES } from '@/config/admin'
import { ROUTES } from '@/config/routes'
import { editorStatus } from '@/lib/adminStatus'
import { isBuiltInVersion } from '@/services/siteRecords.service'
import { readAllCityOldUrlsState } from '@/services/allCity.service'
import { readRedirectsHistory, readRedirectsState } from '@/services/redirects.service'
import { RedirectsEditor } from './_components/RedirectsEditor'

export const metadata: Metadata = { title: 'Redirects', robots: { index: false, follow: false } }

/**
 * Admin → Redirects. Old addresses on this site and where they go now: the
 * list the proxy answers (proxy.ts, lib/redirectRules.ts). It starts as the
 * old WordPress redirects (config/wpHiddenPages.ts); once published, this
 * list is the only one.
 */
export default function RedirectsAdmin() {
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Redirects</h1>
      <p className="mt-1 mb-5 max-w-3xl text-sm text-theme-muted dark:text-neutral-400">
        Send visitors and search engines from an old address to the page that replaced it. Use 301 for a page that moved for good (its search ranking follows it) and 302 for a short-term change. Save draft checks every row; Publish puts the list live within a minute. Browsers and the CDN may keep a 301 for up to an hour, so check a row before you publish it. Old city pages have their own list in{' '}
        <Link href={ADMIN_ROUTES.ALL_CITY_OLD_URLS} className="font-semibold underline">
          All City Pages → Old URL redirects
        </Link>
        .
      </p>
      <Suspense fallback={<p className="text-sm text-theme-muted">Loading…</p>}>
        <Editor />
      </Suspense>
    </>
  )
}

async function Editor() {
  const [state, history, city] = await Promise.all([readRedirectsState(), readRedirectsHistory(), readAllCityOldUrlsState()])
  const cityRedirects = new Map([...city.published, ...city.value].map((row) => [row.from, ROUTES.ALL_CITY(row.to)]))
  return (
    <div className="space-y-6">
      <RedirectsEditor
        initialValue={state.value.map((rule) => ({ from: rule.from, to: rule.to, status: String(rule.status), note: rule.note }))}
        hasDraft={state.hasDraft}
        status={editorStatus(state)}
        cityRedirects={[...cityRedirects]}
        save={saveRedirectsDraftAction}
        publish={publishRedirectsAction}
        discard={discardRedirectsDraftAction}
        checkTargets={checkRedirectTargetsAction}
      />
      <PublishHistory
        entries={history.map((version) => ({
          index: version.index,
          when: isBuiltInVersion(version) ? 'The built-in default (before the first publish)' : (editorStatus({ publishedAt: version.updatedAt, publishedBy: version.updatedBy }).published ?? 'Unknown date'),
          summary: `${version.data.length} redirect${version.data.length === 1 ? '' : 's'}`,
        }))}
        restore={restoreRedirectsVersionAction}
      />
    </div>
  )
}
