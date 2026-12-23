import { allCityOldUrlTarget } from '@/lib/allCityOldUrlRedirects'
import { redirectFor } from '@/lib/redirectRules'
import { isExternalTarget } from '@/lib/redirects'
import { withoutTrailingSlash } from '@/lib/trailingSlash'
import { ROUTES } from '@/config/routes'

/**
 * Where a page lives now, without its trailing slash: `path` itself, or the
 * page an old address redirects to.
 *
 * The backend's page list still names old addresses the site redirects —
 * renamed WordPress pages and city pages moved under /all-city/ — and anything
 * that lists them (llms.txt, the sitemap JSON) costs every reader a redirect:
 * 5 of 163 llms.txt links on 2026-12-14. Read through the same two lists the
 * redirects themselves use, in the proxy's order: Admin → Redirects
 * (lib/redirectRules.ts) and the all-city old URLs (Admin → All City Pages).
 * An address sent to another site stays as it is.
 */
export async function currentPath(path: string): Promise<string> {
  const from = withoutTrailingSlash(`/${path.replace(/^\/+/, '')}`)
  const rule = await redirectFor(from)
  if (rule) return isExternalTarget(rule.to) ? from : withoutTrailingSlash(rule.to.replace(/[?#].*$/, ''))
  const allCity = await allCityOldUrlTarget(from)
  return allCity ? withoutTrailingSlash(ROUTES.ALL_CITY(allCity)) : from
}
