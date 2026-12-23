import { SITE_URL } from '@/config/site'
import { buildRobotsTxt } from '@/lib/robots'
import { getPublishedRobotsSettings } from '@/services/robots.service'

/**
 * `/robots.txt`: the crawler policy in config/crawlers.ts with the switches,
 * crawlers, paths and lines published in Admin → Robots.txt (lib/robots.ts).
 *
 * A Route Handler rather than app/robots.ts so the admin's extra lines can be
 * served as written. Five minutes in browsers and the CDN: a published change
 * is live within that, where Next's static file was cached for a year.
 */
export async function GET() {
  const body = buildRobotsTxt(await getPublishedRobotsSettings(), SITE_URL)

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  })
}
