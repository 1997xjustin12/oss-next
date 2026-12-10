import { identifyCrawler } from '@/config/crawlers'
import { clientIdentity } from '@/lib/clientIp'
import { ipRegion, parseZipReport } from '@/lib/zipStats'
import { recordZipReport, zipStatsRecording } from '@/lib/zipStatsStore'

/**
 * POST /api/zip-stats — one zip given to the site (lib/zipStatsClient.ts),
 * sent with sendBeacon. Read by /admin/zip-insights.
 *
 * Always answers 204, like the homepage tracker's /api/ab/home: the sender
 * can't act on an error, and a forged report learns nothing. Dropped: anything
 * off the live site, crawlers and other automated agents, bodies that are too
 * big or not a report, senders over their rate limit.
 *
 * The visitor's region comes from Cloudflare's visitor location headers when
 * they are on (cf-ipcountry + cf-region-code); the IP itself is not stored.
 */

const MAX_BODY_BYTES = 2_048
const AUTOMATED = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|python|curl|wget|httpclient|java\//i
const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request: Request) {
  if (!zipStatsRecording(request)) return done()

  const agent = request.headers.get('user-agent')
  if (!agent || AUTOMATED.test(agent) || identifyCrawler(agent)) return done()

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return done()

  let raw: unknown
  try {
    const body = await request.text()
    if (body.length > MAX_BODY_BYTES) return done()
    raw = JSON.parse(body)
  } catch {
    return done()
  }
  const report = parseZipReport(raw)
  if (!report) return done()

  try {
    await recordZipReport(report, ipRegion(request.headers), clientIdentity(request) ?? 'unknown')
  } catch {
    // Redis unreachable: a lost datapoint is not worth an error.
  }
  return done()
}
