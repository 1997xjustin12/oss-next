'use client'

import { Lock, Plus, RotateCcw, ShieldAlert, Trash2 } from 'lucide-react'
import { EditorShell, type AdminActionResult } from '@/components/admin/EditorShell'
import { HELP, INPUT, LABEL } from '@/components/admin/ValueEditor'
import { CRAWLERS, type CrawlerPurpose } from '@/config/crawlers'
import { SITE_URL } from '@/config/site'
import { LOCKED_DISALLOW, ROBOTS_DEFAULT, ROBOTS_LIMITS, blockKey, blockedForSearch, buildRobotsTxt, checkRobotsSettings, type RobotsSettings } from '@/lib/robots'

type Props = {
  initialValue: RobotsSettings
  hasDraft: boolean
  status: { draft?: string; published?: string }
  save: (settings: RobotsSettings) => Promise<AdminActionResult>
  publish: () => Promise<AdminActionResult>
  discard: () => Promise<AdminActionResult>
}

const CARD = 'rounded-lg border border-theme-border bg-theme-bg p-4 dark:border-neutral-800 dark:bg-neutral-900'
const BTN =
  'inline-flex items-center gap-1.5 rounded-md border border-theme-border px-3 py-2 text-sm font-semibold hover:border-theme-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700'
const ICON_BTN =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-theme-border text-theme-mid hover:bg-theme-subtle dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'

const PURPOSE: Record<CrawlerPurpose, string> = {
  search: 'Search engine',
  'ai-search': 'AI search (cites and links)',
  'user-initiated': 'Fetches for a user, now',
  training: 'Collects training data',
}

function Switch({ allowed, onChange, label }: { allowed: boolean; onChange: (allowed: boolean) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex overflow-hidden rounded-md border border-theme-border text-xs font-semibold dark:border-neutral-700">
      {[true, false].map((value) => (
        <button
          key={String(value)}
          type="button"
          role="radio"
          aria-checked={allowed === value}
          onClick={() => onChange(value)}
          className={`px-3 py-1.5 ${allowed === value ? (value ? 'bg-emerald-600 text-white' : 'bg-red-700 text-white') : 'text-theme-mid hover:bg-theme-subtle dark:text-neutral-300 dark:hover:bg-neutral-800'}`}
        >
          {value ? 'Allowed' : 'Blocked'}
        </button>
      ))}
    </div>
  )
}

/**
 * robots.txt, as switches and lists rather than a text box (lib/robots.ts):
 * the crawlers the code names, crawlers added here, extra paths and extra
 * lines. The preview is the file exactly as /robots.txt will serve it.
 */
export function RobotsEditor({ initialValue, hasDraft, status, save, publish, discard }: Props) {
  return (
    <EditorShell<RobotsSettings> initialValue={initialValue} hasDraft={hasDraft} status={status} save={save} publish={publish} discard={discard} scope="robots.txt">
      {(settings, setSettings) => {
        const set = (patch: Partial<RobotsSettings>) => setSettings({ ...settings, ...patch })
        const text = buildRobotsTxt(settings, SITE_URL)
        const blocked = blockedForSearch(text)
        const blockedKeys = blocked.map(blockKey)
        const confirmed = blockedKeys.length > 0 && blockedKeys.every((key) => settings.confirmedBlocks.includes(key))
        // Every problem but the guard's own (shown as the confirmation box instead).
        const { errors } = checkRobotsSettings({ ...settings, confirmedBlocks: blockedKeys }, SITE_URL)

        const setCrawler = (agent: string, allow: boolean) => {
          const crawler = CRAWLERS.find((c) => c.userAgent === agent)!
          const overrides = { ...settings.overrides }
          if (allow === crawler.allow) delete overrides[agent]
          else overrides[agent] = allow
          set({ overrides })
        }
        const updateCustom = (index: number, patch: Partial<RobotsSettings['custom'][number]>) =>
          set({ custom: settings.custom.map((agent, i) => (i === index ? { ...agent, ...patch } : agent)) })

        return (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)] xl:items-start">
            <div className="min-w-0 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={JSON.stringify(settings) === JSON.stringify(ROBOTS_DEFAULT)}
                  onClick={() => {
                    if (window.confirm('Reset every switch, crawler, path and line to the code’s policy? Nothing changes for visitors until you save and publish.')) setSettings(ROBOTS_DEFAULT)
                  }}
                  className={BTN}
                >
                  <RotateCcw className="h-4 w-4 text-theme-primary" aria-hidden />
                  Reset to the code’s policy
                </button>
                <span className="text-xs text-theme-muted dark:text-neutral-400">Then Save draft and Publish to put the default back live.</span>
              </div>

              {errors.length > 0 && (
                <div role="alert" data-testid="robots-errors" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  <p className="font-semibold">Fix before saving:</p>
                  <ul className="mt-1 list-disc pl-5">
                    {errors.map((error) => (
                      <li key={error}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}

              {blocked.length > 0 && (
                <div className="rounded-lg border-2 border-red-600 bg-red-50 p-4 text-sm text-red-900 dark:bg-red-950/40 dark:text-red-200">
                  <p className="flex items-center gap-2 font-bold">
                    <ShieldAlert className="h-5 w-5" aria-hidden />
                    This file keeps search engines out of the site
                  </p>
                  <ul className="mt-2 list-disc pl-5">
                    {blocked.map((b) => (
                      <li key={`${b.agent}${b.path}`}>
                        {b.agent} may not fetch <code>{b.path}</code>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2">Pages Google and Bing cannot fetch drop out of their results, and traffic from search goes with them. This is almost never what you want on the live site.</p>
                  <label className="mt-3 flex items-start gap-2 font-semibold">
                    <input type="checkbox" checked={confirmed} onChange={(e) => set({ confirmedBlocks: e.target.checked ? blockedKeys : [] })} className="mt-0.5 h-4 w-4" />
                    I understand, and I want to save this anyway. (Blocking anything more later asks again.)
                  </label>
                </div>
              )}

              <section className={CARD} aria-labelledby="robots-crawlers">
                <h2 id="robots-crawlers" className="text-base font-bold">
                  Known crawlers
                </h2>
                <p className={HELP}>The policy set in the code (config/crawlers.ts), with the reason for each. Switch one here to change it; a crawler added to the code later shows with its own default.</p>
                <ul className="mt-3 divide-y divide-theme-border dark:divide-neutral-800">
                  {CRAWLERS.map((crawler) => {
                    const override = settings.overrides[crawler.userAgent]
                    const allowed = typeof override === 'boolean' ? override : crawler.allow
                    return (
                      <li key={crawler.userAgent} className="flex flex-wrap items-center gap-3 py-2.5">
                        <div className="min-w-0 flex-1 basis-72">
                          <p className="text-sm">
                            <span className="font-mono font-semibold">{crawler.userAgent}</span>
                            <span className="text-theme-muted dark:text-neutral-400"> · {crawler.operator} · {PURPOSE[crawler.purpose]}</span>
                            {allowed !== crawler.allow && (
                              <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                Changed from the code ({crawler.allow ? 'allowed' : 'blocked'})
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-theme-muted dark:text-neutral-500">{crawler.reason}</p>
                        </div>
                        <Switch allowed={allowed} onChange={(value) => setCrawler(crawler.userAgent, value)} label={`${crawler.userAgent}: allowed or blocked`} />
                      </li>
                    )
                  })}
                </ul>
              </section>

              <section className={CARD} aria-labelledby="robots-custom">
                <h2 id="robots-custom" className="text-base font-bold">
                  Other crawlers
                </h2>
                <p className={HELP}>A crawler the list above does not name, by the User-agent name its operator publishes. Everything not named follows the catch-all rule: allowed, except the paths below.</p>
                <ul className="mt-3 space-y-2">
                  {settings.custom.map((agent, index) => (
                    <li key={index} className="flex flex-wrap items-center gap-2">
                      <input value={agent.userAgent} onChange={(e) => updateCustom(index, { userAgent: e.target.value })} placeholder="ExampleBot" aria-label={`Crawler ${index + 1} name`} className={`${INPUT} max-w-56 font-mono`} />
                      <input value={agent.note} maxLength={ROBOTS_LIMITS.note} onChange={(e) => updateCustom(index, { note: e.target.value })} placeholder="Why (optional)" aria-label={`Crawler ${index + 1} note`} className={`${INPUT} min-w-40 flex-1`} />
                      <Switch allowed={agent.allow} onChange={(allow) => updateCustom(index, { allow })} label={`Crawler ${index + 1}: allowed or blocked`} />
                      <button type="button" onClick={() => set({ custom: settings.custom.filter((_, i) => i !== index) })} className={ICON_BTN} aria-label={`Remove crawler ${index + 1}`} title="Remove">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
                <button type="button" disabled={settings.custom.length >= ROBOTS_LIMITS.custom} onClick={() => set({ custom: [...settings.custom, { userAgent: '', allow: false, note: '' }] })} className={`mt-3 ${BTN}`}>
                  <Plus className="h-4 w-4 text-theme-primary" aria-hidden />
                  Add a crawler
                </button>
              </section>

              <section className={CARD} aria-labelledby="robots-paths">
                <h2 id="robots-paths" className="text-base font-bold">
                  Paths kept from every crawler
                </h2>
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-theme-muted dark:text-neutral-400">
                  <Lock className="h-3.5 w-3.5" aria-hidden />
                  Always kept out (they also carry noindex):
                  {LOCKED_DISALLOW.map((path) => (
                    <code key={path} className="rounded bg-theme-subtle px-1.5 py-0.5 dark:bg-neutral-800">
                      {path}
                    </code>
                  ))}
                </p>
                <label className="mt-3 block">
                  <span className={LABEL}>More paths</span>
                  <textarea
                    value={settings.disallow.join('\n')}
                    onChange={(e) => set({ disallow: e.target.value.split('\n') })}
                    rows={4}
                    placeholder={'/internal-search\n/*?filter='}
                    className={`mt-1 ${INPUT} font-mono`}
                  />
                  <span className={HELP}>One a line, starting with /. A * matches anything, a $ at the end means the path ends there. Crawlers then skip the page; to keep a page they can still reach out of results, use noindex in the Page Configurator instead.</span>
                </label>
              </section>

              <section className={CARD} aria-labelledby="robots-extra">
                <h2 id="robots-extra" className="text-base font-bold">
                  Extra lines
                </h2>
                <label className="mt-2 block">
                  <span className="sr-only">Extra lines</span>
                  <textarea value={settings.extra} onChange={(e) => set({ extra: e.target.value })} rows={4} placeholder={'Crawl-delay: 5\nSitemap: https://example.com/other-sitemap.xml'} className={`${INPUT} font-mono`} />
                  <span className={HELP}>
                    Added to the catch-all group, so a Disallow here applies to every crawler not named above. A bare Disallow: / does nothing there (the group’s Allow: / wins the tie); to keep a crawler out entirely, add it under Other crawlers as Blocked. Allowed: User-agent, Allow, Disallow, Crawl-delay, Sitemap and # comments; up to {ROBOTS_LIMITS.extraLines} lines.
                  </span>
                </label>
              </section>
            </div>

            <section className={`${CARD} xl:sticky xl:top-19`} aria-labelledby="robots-preview">
              <div className="flex items-center justify-between gap-2">
                <h2 id="robots-preview" className="text-base font-bold">
                  Preview
                </h2>
                <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="text-xs font-semibold underline">
                  Open the live file
                </a>
              </div>
              <p className={HELP}>Exactly what /robots.txt will serve once published (live within five minutes).</p>
              <pre className="mt-3 max-h-[70vh] overflow-auto rounded border border-theme-border bg-theme-subtle p-3 text-xs leading-relaxed dark:border-neutral-800 dark:bg-neutral-950">{text}</pre>
            </section>
          </div>
        )
      }}
    </EditorShell>
  )
}
