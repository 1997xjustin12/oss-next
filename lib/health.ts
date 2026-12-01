/**
 * GET /api/health: what the load balancer and the Docker health check read.
 *
 * Two levels, on purpose:
 * - **Liveness** (`/api/health`): "this Node process answers". No network
 *   calls, so a Redis or Elasticsearch outage never makes every container look
 *   dead at once. This is what a load balancer should poll.
 * - **Dependencies** (`/api/health?checks`): also pings Redis and
 *   Elasticsearch, for a monitor or a person. 503 when one fails.
 */

/** Longest one dependency check may take before it counts as down. */
export const HEALTH_CHECK_TIMEOUT_MS = 2_000

/**
 * How long one round of dependency checks is reused. The endpoint is public,
 * so this caps what it can cost: at most one Redis and one Elasticsearch call
 * per container per window, however often it is hit.
 */
export const HEALTH_CHECKS_TTL_MS = 10_000

export type DependencyCheck = {
  ok: boolean
  /** How long the check took, in milliseconds. */
  ms: number
}

export type HealthStatus = 'ok' | 'degraded'

/**
 * The commit this build came from, shortened, or null when the build was not
 * told. The Docker image gets it from `--build-arg GIT_COMMIT=…` (its build
 * leaves out .git); Coolify sets SOURCE_COMMIT and Vercel VERCEL_GIT_COMMIT_SHA.
 */
export function buildCommit(env: Record<string, string | undefined> = process.env): string | null {
  const sha = [env.GIT_COMMIT, env.SOURCE_COMMIT, env.VERCEL_GIT_COMMIT_SHA]
    .map((value) => value?.trim())
    .find((value) => value && /^[0-9a-f]{7,40}$/i.test(value))
  return sha ? sha.slice(0, 7).toLowerCase() : null
}

export function summarizeChecks(checks: Record<string, DependencyCheck>): HealthStatus {
  return Object.values(checks).every((check) => check.ok) ? 'ok' : 'degraded'
}

/**
 * Run one check under a deadline. Never throws: a failure, a timeout or a
 * synchronous throw (e.g. a client that is not configured) is `ok: false`.
 * The reason is logged, not returned, because the response is public.
 */
export async function timedCheck(
  label: string,
  run: () => Promise<unknown>,
  timeoutMs: number = HEALTH_CHECK_TIMEOUT_MS,
): Promise<DependencyCheck> {
  const start = performance.now()
  const elapsed = () => Math.round(performance.now() - start)
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${timeoutMs} ms`)), timeoutMs)
  })
  try {
    await Promise.race([Promise.resolve().then(run), deadline])
    return { ok: true, ms: elapsed() }
  } catch (err) {
    console.error(`[health] ${label} check failed:`, err instanceof Error ? err.message : err)
    return { ok: false, ms: elapsed() }
  } finally {
    clearTimeout(timer)
  }
}
