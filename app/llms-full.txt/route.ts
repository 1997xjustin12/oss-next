import { connection } from 'next/server'
import { buildLlmsFullTxt } from '@/services/llms.service'

/**
 * `/llms-full.txt` — the index from /llms.txt plus the full Markdown text of
 * the highest-value content pages, so a model can answer from one fetch.
 *
 * Larger and slower to build than /llms.txt (it converts each inlined page's
 * HTML), which is why both exist: a consumer that only needs the map should not
 * pay for the territory.
 *
 * Built on the first request after a deploy, not during the build: it reads
 * the container search, the page list, the blogs and dozens of WordPress
 * pages in one cached step, and a slow backend pushed that step past Next's
 * 54 s limit on filling a cache during a build, failing the whole release
 * build (2026-12-15). buildLlmsFullTxt's cache still serves every request
 * after the first, for an hour.
 *
 * It also failed other pages' builds: it reads key WordPress pages through
 * fetchWpPage and stops waiting at its own budget, and a page built at the
 * same time (the delivery guide, /get/privacy-policy, /get/terms-and-conditions)
 * waited on that same unfinished cache fill until Next's limit, with no
 * backend error logged. Four of the day's failed builds were that.
 */
export async function GET() {
  // Request time only (see above).
  await connection()
  const body = await buildLlmsFullTxt()

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
