'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { History, RotateCcw } from 'lucide-react'
import type { AdminActionResult } from '@/components/admin/EditorShell'

export type PublishHistoryEntry = {
  /** Its place in the history, newest first: what restore asks for. */
  index: number
  /** "Dec 23, 2:10 AM UTC by someone". */
  when: string
  /** One line on what it held: "48 redirects". */
  summary: string
}

type Props = {
  entries: PublishHistoryEntry[]
  restore: (index: number) => Promise<AdminActionResult>
}

/**
 * The versions that were live before the current one (Admin → Redirects,
 * Admin → Robots.txt). Loading one makes it the draft: nothing changes for
 * visitors until it is published, so a mistaken publish is two clicks to undo.
 */
export function PublishHistory({ entries, restore }: Props) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  return (
    <section aria-labelledby="publish-history" className="rounded-lg border border-theme-border bg-theme-bg p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 id="publish-history" className="flex items-center gap-2 text-base font-bold">
        <History className="h-4 w-4 text-theme-primary" aria-hidden />
        Earlier versions
      </h2>
      <p className="mt-1 text-xs text-theme-muted dark:text-neutral-400">
        What was live before each publish, newest first (up to 10 are kept). Loading one makes it the draft; publish it to put it back live.
      </p>
      {entries.length ? (
        <ul className="mt-3 divide-y divide-theme-border text-sm dark:divide-neutral-800">
          {entries.map((entry) => (
            <li key={entry.index} className="flex flex-wrap items-center gap-2 py-2">
              <span className="min-w-0 flex-1">
                <span className="font-medium">{entry.when}</span>
                <span className="text-theme-muted dark:text-neutral-400"> · {entry.summary}</span>
              </span>
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    if (!window.confirm('Load this version into the draft? Any current draft is replaced; visitors see no change until you publish.')) return
                    const result = await restore(entry.index)
                    if (!result.ok) return setMessage({ tone: 'error', text: result.error })
                    setMessage({ tone: 'ok', text: 'Loaded into the draft. Check it above, then publish.' })
                    router.refresh()
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-theme-border px-3 py-1.5 text-xs font-semibold hover:border-theme-primary disabled:opacity-50 dark:border-neutral-700"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                Load into draft
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-theme-muted dark:text-neutral-400">None yet: the first publish keeps the version it replaces here.</p>
      )}
      {message && (
        <p role={message.tone === 'error' ? 'alert' : 'status'} className={`mt-2 text-sm ${message.tone === 'error' ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
          {message.text}
        </p>
      )}
    </section>
  )
}
