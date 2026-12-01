import { connection, type NextRequest } from 'next/server'
import { buildCommit, summarizeChecks } from '@/lib/health'
import { checkDependencies } from '@/services/health.service'

/**
 * Health check for the load balancer, Docker and uptime monitors. See lib/health.ts.
 *
 *   GET  /api/health          200 {"status":"ok","time","uptimeSeconds","commit"}
 *   HEAD /api/health          200, no body
 *   GET  /api/health?checks   adds {"checks":{"redis","elasticsearch"}};
 *                             "degraded" and 503 when one is down
 *
 * The proxy does not run for this path (proxy.ts matcher), so it answers
 * during maintenance too: the wall is the app working, not a dead container.
 */

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' }

function liveness() {
  return {
    status: 'ok' as const,
    time: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    commit: buildCommit(),
  }
}

export async function GET(request: NextRequest) {
  // Runs per request. Without this, Cache Components could prerender the
  // answer at build time, and it would say "ok" whether the server is up or not.
  await connection()
  if (!request.nextUrl.searchParams.has('checks')) {
    return Response.json(liveness(), { headers: NO_STORE })
  }
  const checks = await checkDependencies()
  const status = summarizeChecks(checks)
  return Response.json(
    { ...liveness(), status, checks },
    { status: status === 'ok' ? 200 : 503, headers: NO_STORE },
  )
}

export async function HEAD() {
  await connection()
  return new Response(null, { headers: NO_STORE })
}
