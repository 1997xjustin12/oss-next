import { connection } from 'next/server'
import { liveness } from '@/lib/health'

/**
 * Health check that goes through the proxy, for the Docker HEALTHCHECK.
 *
 *   GET  /api/proxy-health   200 {"status":"ok","time","uptimeSeconds","commit"}
 *   HEAD /api/proxy-health   200, no body
 *
 * /api/health skips the proxy (proxy.ts matcher), so on 2026-12-23 it kept
 * answering 200 while every page waited in the proxy on a stalled Redis read.
 * This path is matched, so the proxy's redirect lookup and maintenance flag
 * run before it answers: a stuck proxy makes the container unhealthy, which
 * the deployment's container monitor reports. The proxy lets it through the
 * maintenance wall (the wall is the app working, not a dead container).
 */

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' }

export async function GET() {
  // Runs per request, never prerendered.
  await connection()
  return Response.json(liveness(), { headers: NO_STORE })
}

export async function HEAD() {
  await connection()
  return new Response(null, { headers: NO_STORE })
}
