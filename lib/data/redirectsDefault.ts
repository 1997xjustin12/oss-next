import { WP_REDIRECTS } from '@/config/wpHiddenPages'
import { withTrailingSlash } from '@/lib/trailingSlash'
import type { RedirectRule } from '@/lib/redirects'

/**
 * The redirect list before anyone publishes one in Admin → Redirects: the old
 * WordPress addresses (config/wpHiddenPages.ts), which next.config.ts used to
 * redirect. Once a list is published there, it replaces this one; the editor
 * starts from this list, so publishing keeps them unless someone removes them.
 */
export const REDIRECTS_DEFAULT: readonly RedirectRule[] = WP_REDIRECTS.map(({ source, destination }) => ({
  from: source.toLowerCase(),
  to: withTrailingSlash(destination),
  status: 301,
  note: 'Old WordPress address',
}))
