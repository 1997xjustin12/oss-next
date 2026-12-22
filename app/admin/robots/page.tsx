import { Suspense } from 'react'
import type { Metadata } from 'next'
import { discardRobotsDraftAction, publishRobotsAction, restoreRobotsVersionAction, saveRobotsDraftAction } from '@/actions/robots'
import { PublishHistory } from '@/components/admin/PublishHistory'
import { editorStatus } from '@/lib/adminStatus'
import { isBuiltInVersion } from '@/services/siteRecords.service'
import { effectiveCrawlers, type RobotsSettings } from '@/lib/robots'
import { readRobotsHistory, readRobotsState } from '@/services/robots.service'
import { RobotsEditor } from './_components/RobotsEditor'

export const metadata: Metadata = { title: 'Robots.txt', robots: { index: false, follow: false } }

/** One line on what a version changed from the code's policy. */
function summary(settings: RobotsSettings): string {
  const changed = effectiveCrawlers(settings).filter((c) => c.overridden).length
  const parts = [
    changed && `${changed} crawler${changed === 1 ? '' : 's'} switched`,
    settings.custom.length && `${settings.custom.length} added`,
    settings.disallow.length && `${settings.disallow.length} extra path${settings.disallow.length === 1 ? '' : 's'}`,
    settings.extra && 'extra lines',
  ].filter(Boolean)
  return parts.length ? parts.join(', ') : 'the code’s policy, unchanged'
}

/**
 * Admin → Robots.txt. Which crawlers may fetch the site and which paths they
 * skip (lib/robots.ts), served at /robots.txt (app/robots.txt/route.ts).
 */
export default function RobotsAdmin() {
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Robots.txt</h1>
      <p className="mt-1 mb-5 max-w-3xl text-sm text-theme-muted dark:text-neutral-400">
        Tells crawlers which parts of the site they may fetch. Search engines and AI search are allowed and the cart, checkout and account pages are always kept out; crawlers that only collect training data are blocked. Save draft checks the file; Publish puts it live within five minutes. A file that would keep Google or Bing out of the site needs a confirmation first.
      </p>
      <Suspense fallback={<p className="text-sm text-theme-muted">Loading…</p>}>
        <Editor />
      </Suspense>
    </>
  )
}

async function Editor() {
  const [state, history] = await Promise.all([readRobotsState(), readRobotsHistory()])
  return (
    <div className="space-y-6">
      <RobotsEditor
        initialValue={state.value}
        hasDraft={state.hasDraft}
        status={editorStatus(state)}
        save={saveRobotsDraftAction}
        publish={publishRobotsAction}
        discard={discardRobotsDraftAction}
      />
      <PublishHistory
        entries={history.map((version) => ({
          index: version.index,
          when: isBuiltInVersion(version) ? 'The built-in default (before the first publish)' : (editorStatus({ publishedAt: version.updatedAt, publishedBy: version.updatedBy }).published ?? 'Unknown date'),
          summary: summary(version.data),
        }))}
        restore={restoreRobotsVersionAction}
      />
    </div>
  )
}
