'use client'

import { useRef, useState, useTransition } from 'react'
import { ArrowRight, Download, ExternalLink, ListChecks, Plus, Scissors, Trash2, Upload } from 'lucide-react'
import { EditorShell, type AdminActionResult } from '@/components/admin/EditorShell'
import { HELP, INPUT, LABEL } from '@/components/admin/ValueEditor'
import { isNativePath } from '@/config/routes'
import { SITE_URL } from '@/config/site'
import {
  REDIRECTS_MAX,
  REDIRECT_NOTE_MAX,
  checkRedirectRow,
  findRedirectChains,
  isExternalTarget,
  normalizeRedirectSource,
  redirectRowsFromCsv,
  redirectsToCsv,
  targetKey,
  type RedirectRule,
} from '@/lib/redirects'
import type { TargetCheck } from '@/actions/redirects'

export type RedirectRow = { from: string; to: string; status: string; note: string }

type Props = {
  initialValue: RedirectRow[]
  hasDraft: boolean
  status: { draft?: string; published?: string }
  /** Old addresses All City Pages → Old URL redirects already handles, and where they go. */
  cityRedirects: [string, string][]
  save: (rows: RedirectRow[]) => Promise<AdminActionResult>
  publish: () => Promise<AdminActionResult>
  discard: () => Promise<AdminActionResult>
  checkTargets: (targets: string[]) => Promise<{ ok: true; results: Record<string, TargetCheck> } | { ok: false; error: string }>
}

const ICON_BTN =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-theme-border text-theme-mid hover:bg-theme-subtle dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
const BTN =
  'inline-flex items-center gap-1.5 rounded-md border border-theme-border px-3 py-2 text-sm font-semibold hover:border-theme-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700'
const ERROR = 'mt-1 block text-xs text-red-700 dark:text-red-400'
const WARN = 'mt-1 block text-xs text-amber-700 dark:text-amber-400'

/** Rows drawn at once; the rest behind "Show more" (a list can hold thousands). */
const PAGE = 100
/** Largest CSV the import reads. */
const CSV_MAX_BYTES = 2 * 1024 * 1024
const CHECK_MAX = 300

const blankRow = (): RedirectRow => ({ from: '', to: '', status: '301', note: '' })

function checkBadge(result: TargetCheck | undefined): { text: string; tone: string } | null {
  if (result === undefined) return null
  if (result === 'external') return { text: 'Other site, not checked', tone: 'text-theme-muted dark:text-neutral-400' }
  if (result === 'error') return { text: 'No answer', tone: 'text-red-700 dark:text-red-400' }
  if (result >= 200 && result < 300) return { text: `${result} OK`, tone: 'text-emerald-700 dark:text-emerald-400' }
  if (result >= 300 && result < 400) return { text: `${result}: redirects again`, tone: 'text-amber-700 dark:text-amber-400' }
  return { text: `${result}: not found or broken`, tone: 'text-red-700 dark:text-red-400' }
}

/**
 * The redirect list: one row per old address, each going to a page here or
 * another site, 301 (permanent) or 302 (temporary). Rows are checked as you
 * type with the rules the server uses (lib/redirects.ts); Save draft checks
 * them again, Publish puts the list live within a minute.
 */
export function RedirectsEditor({ initialValue, hasDraft, status, cityRedirects, save, publish, discard, checkTargets }: Props) {
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [pasted, setPasted] = useState('')
  const [note, setNote] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [checks, setChecks] = useState<Record<string, TargetCheck>>({})
  const [checking, startCheck] = useTransition()
  const fileInput = useRef<HTMLInputElement>(null)
  const city = new Map(cityRedirects)
  // The /all-city/ pages that list sends visitors to, and from where.
  const cityLanding = new Map(cityRedirects.map(([from, to]) => [normalizeRedirectSource(to) ?? to, from]))

  return (
    <EditorShell<RedirectRow[]> initialValue={initialValue} hasDraft={hasDraft} status={status} save={save} publish={publish} discard={discard} scope="the redirects">
      {(rows, setRows) => {
        // Each row on its own, then how the rows sit together: duplicates, chains, loops.
        const checked = rows.map((row) => checkRedirectRow(row, SITE_URL))
        const counts = new Map<string, number>()
        const valid: { rule: RedirectRule; index: number }[] = []
        checked.forEach((c, index) => {
          if (!('rule' in c)) return
          counts.set(c.rule.from, (counts.get(c.rule.from) ?? 0) + 1)
          valid.push({ rule: c.rule, index })
        })
        const firstOf = new Map<string, number>()
        const unique = valid.filter(({ rule, index }) => {
          if (firstOf.has(rule.from)) return false
          firstOf.set(rule.from, index)
          return true
        })
        const { chains, loops } = findRedirectChains(unique.map((v) => v.rule))
        const chainFinal = new Map(chains.map((c) => [unique[c.index].index, c.final]))
        const inLoop = new Set(loops.flat().map((i) => unique[i].index))

        const q = query.trim().toLowerCase()
        const matching = rows
          .map((row, index) => ({ row, index }))
          .filter(({ row }) => !q || row.from.toLowerCase().includes(q) || row.to.toLowerCase().includes(q) || row.note.toLowerCase().includes(q))
        const shown = matching.slice(0, limit)
        const update = (index: number, patch: Partial<RedirectRow>) => setRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
        const problems = checked.filter((c) => 'error' in c).length + [...counts.values()].filter((n) => n > 1).length + chains.length + loops.length

        const addRows = (added: RedirectRow[], from: string) => {
          if (!added.length) return setNote({ tone: 'error', text: `No redirects found in ${from}.` })
          if (rows.length + added.length > REDIRECTS_MAX) return setNote({ tone: 'error', text: `That would make ${rows.length + added.length} redirects; the most is ${REDIRECTS_MAX}.` })
          setRows([...rows, ...added])
          setNote({ tone: 'ok', text: `Added ${added.length} from ${from} at the end of the list. Check them, then Save draft.` })
        }

        const exportCsv = () => {
          const blob = new Blob([redirectsToCsv(rows.filter((r) => r.from.trim() || r.to.trim()))], { type: 'text/csv;charset=utf-8' })
          const link = document.createElement('a')
          link.href = URL.createObjectURL(blob)
          link.download = `redirects-${new Date().toISOString().slice(0, 10)}.csv`
          link.click()
          URL.revokeObjectURL(link.href)
        }

        const runCheck = () =>
          startCheck(async () => {
            const targets = [...new Set(matching.map(({ index }) => checked[index]).flatMap((c) => ('rule' in c ? [c.rule.to] : [])))]
            if (!targets.length) return setNote({ tone: 'error', text: 'No valid destinations to check.' })
            if (targets.length > CHECK_MAX) return setNote({ tone: 'error', text: `${targets.length} destinations; search to narrow it to ${CHECK_MAX} or fewer, then check.` })
            const result = await checkTargets(targets)
            if (!result.ok) return setNote({ tone: 'error', text: result.error })
            setChecks({ ...checks, ...result.results })
            const broken = Object.values(result.results).filter((r) => r === 'error' || (typeof r === 'number' && r >= 400)).length
            setNote({ tone: broken ? 'error' : 'ok', text: broken ? `${broken} of ${targets.length} destinations did not answer 200; see the rows marked in red.` : `All ${targets.length} destinations checked.` })
          })

        return (
          <div className="space-y-5">
            <section className="rounded-lg border border-theme-border bg-theme-bg p-4 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex flex-wrap items-end gap-3">
                <label className="min-w-0 flex-1 basis-64">
                  <span className={LABEL}>Search</span>
                  <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE) }} placeholder="/old-page, new page, note…" className={`mt-1 ${INPUT}`} />
                </label>
                <button type="button" onClick={() => { setRows([blankRow(), ...rows]); setQuery('') }} className={BTN}>
                  <Plus className="h-4 w-4 text-theme-primary" aria-hidden />
                  Add a redirect
                </button>
                <button type="button" disabled={checking} onClick={runCheck} className={BTN} title="Fetch each destination on this site and report its status">
                  <ListChecks className="h-4 w-4 text-theme-primary" aria-hidden />
                  {checking ? 'Checking…' : 'Check destinations'}
                </button>
                {chains.length > 0 && (
                  <button type="button" onClick={() => setRows(rows.map((row, i) => (chainFinal.has(i) ? { ...row, to: chainFinal.get(i)! } : row)))} className={BTN}>
                    <Scissors className="h-4 w-4 text-theme-primary" aria-hidden />
                    Shorten {chains.length} chain{chains.length === 1 ? '' : 's'}
                  </button>
                )}
              </div>
              <p className={HELP}>
                {rows.length} redirect{rows.length === 1 ? '' : 's'} (at most {REDIRECTS_MAX})
                {q && ` · ${matching.length} match`}
                {problems > 0 && <span className="font-semibold text-red-700 dark:text-red-400"> · {problems} to fix before saving</span>}. Old URL: a path on this site, or a link copied from the old site (the host is dropped). New URL: a page here (/new-page) or a full link to another site.
              </p>
              {note && (
                <p role={note.tone === 'error' ? 'alert' : 'status'} className={`mt-2 text-sm ${note.tone === 'error' ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {note.text}
                </p>
              )}
            </section>

            <ul className="space-y-2" aria-label="Redirects">
              {shown.map(({ row, index }) => {
                const c = checked[index]
                const rule = 'rule' in c ? c.rule : null
                const error =
                  'error' in c
                    ? `${c.error[0].toUpperCase()}${c.error.slice(1)}.`
                    : rule && (counts.get(rule.from) ?? 0) > 1
                      ? `Listed more than once (first on row ${(firstOf.get(rule.from) ?? 0) + 1}).`
                      : rule && city.has(rule.from)
                        ? `Already redirects to ${city.get(rule.from)} in All City Pages → Old URL redirects.`
                        : rule && cityLanding.has(rule.from)
                          ? `All City Pages → Old URL redirects sends ${cityLanding.get(rule.from)} here; redirecting this page as well makes a chain.`
                        : rule && city.has(targetKey(rule.to) ?? '')
                          ? `${rule.to} itself redirects to ${city.get(targetKey(rule.to)!)}; point straight there.`
                          : inLoop.has(index)
                            ? 'Part of a circle of redirects: one of them has to go somewhere else.'
                            : chainFinal.has(index)
                              ? `${rule?.to} is itself redirected; use Shorten chains to point straight at ${chainFinal.get(index)}.`
                              : ''
                const warning = !error && rule && isNativePath(rule.from) ? 'This is one of this site’s own pages: visitors will be sent away from it.' : ''
                const badge = rule ? checkBadge(checks[rule.to]) : null
                const openHref = rule ? rule.to : null
                return (
                  <li key={index} className="rounded-lg border border-theme-border bg-theme-bg p-3 dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex flex-col gap-2 lg:flex-row lg:items-start">
                      <label className="min-w-0 flex-1">
                        <span className="text-xs font-semibold text-theme-muted dark:text-neutral-400">Old URL · row {index + 1}</span>
                        <input value={row.from} onChange={(e) => update(index, { from: e.target.value })} placeholder="/old-page" aria-invalid={!!error} className={`${INPUT} font-mono`} />
                      </label>
                      <ArrowRight className="mt-7 hidden h-4 w-4 shrink-0 text-theme-muted lg:block" aria-hidden />
                      <label className="min-w-0 flex-1">
                        <span className="text-xs font-semibold text-theme-muted dark:text-neutral-400">New URL</span>
                        <input value={row.to} onChange={(e) => update(index, { to: e.target.value })} placeholder="/new-page or https://…" aria-invalid={!!error} className={`${INPUT} font-mono`} />
                      </label>
                      <label className="shrink-0 lg:w-40">
                        <span className="text-xs font-semibold text-theme-muted dark:text-neutral-400">Type</span>
                        <select value={row.status} onChange={(e) => update(index, { status: e.target.value })} className={INPUT}>
                          <option value="301">301 permanent</option>
                          <option value="302">302 temporary</option>
                        </select>
                      </label>
                      <label className="min-w-0 flex-1 lg:max-w-64">
                        <span className="text-xs font-semibold text-theme-muted dark:text-neutral-400">Note</span>
                        <input value={row.note} maxLength={REDIRECT_NOTE_MAX} onChange={(e) => update(index, { note: e.target.value })} placeholder="Why (optional)" className={INPUT} />
                      </label>
                      <div className="flex gap-2 lg:mt-5">
                        {openHref && (
                          <a href={openHref} target="_blank" rel="noopener noreferrer" className={ICON_BTN} aria-label={`Open ${openHref}`} title={isExternalTarget(openHref) ? 'Open the other site' : 'Open the new page'}>
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                        <button type="button" onClick={() => setRows(rows.filter((_, i) => i !== index))} className={ICON_BTN} aria-label={`Remove row ${index + 1}`} title="Remove">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {error && <span className={ERROR}>{error}</span>}
                    {warning && <span className={WARN}>{warning}</span>}
                    {badge && <span className={`mt-1 block text-xs font-semibold ${badge.tone}`}>Destination: {badge.text}</span>}
                  </li>
                )
              })}
              {!shown.length && <li className="text-sm text-theme-muted dark:text-neutral-400">{rows.length ? 'No redirect matches the search.' : 'No redirects yet.'}</li>}
            </ul>
            {matching.length > shown.length && (
              <button type="button" onClick={() => setLimit(limit + PAGE)} className={BTN}>
                Show {Math.min(PAGE, matching.length - shown.length)} more of {matching.length - shown.length}
              </button>
            )}

            <section className="rounded-lg border border-theme-border bg-theme-bg p-4 dark:border-neutral-800 dark:bg-neutral-900">
              <h2 className={LABEL}>Add many at once</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => fileInput.current?.click()} className={BTN}>
                  <Upload className="h-4 w-4 text-theme-primary" aria-hidden />
                  Import CSV
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  className="sr-only"
                  aria-label="CSV file to import"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    if (file.size > CSV_MAX_BYTES) return setNote({ tone: 'error', text: `${file.name} is larger than 2 MB.` })
                    addRows(redirectRowsFromCsv(await file.text()), file.name)
                  }}
                />
                <button type="button" onClick={exportCsv} disabled={!rows.length} className={BTN}>
                  <Download className="h-4 w-4 text-theme-primary" aria-hidden />
                  Export CSV
                </button>
              </div>
              <p className={HELP}>
                Columns: old_url, new_url, type (301 or 302, optional), note (optional). A header row is skipped. Export includes unsaved edits.
              </p>
              <label className="mt-4 block">
                <span className={LABEL}>Or paste</span>
                <textarea value={pasted} onChange={(e) => setPasted(e.target.value)} rows={4} placeholder={'/old-page, /new-page\n/another-old-page\thttps://example.com/page'} className={`mt-1 ${INPUT} font-mono`} />
                <span className={HELP}>One redirect a line: the old URL, then the new one, separated by a comma or a tab (two spreadsheet columns paste as tabs).</span>
              </label>
              <button
                type="button"
                disabled={!pasted.trim()}
                onClick={() => {
                  addRows(redirectRowsFromCsv(pasted), 'the pasted lines')
                  setPasted('')
                }}
                className={`mt-2 ${BTN}`}
              >
                <Plus className="h-4 w-4 text-theme-primary" aria-hidden />
                Add to the list
              </button>
            </section>
          </div>
        )
      }}
    </EditorShell>
  )
}
