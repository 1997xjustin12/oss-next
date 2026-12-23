/**
 * A small value the proxy reads from Redis and keeps in module scope: the
 * admin's redirects, the old city URLs, the maintenance flag.
 *
 * Why this exists (2026-12-23): a Redis read on the live site stalled for
 * minutes although the client aborts each command after 3 s (lib/redis.ts;
 * the same unexplained stall as the 2026-11-16 build). The redirect lists
 * shared one in-flight read with no deadline of their own, and the proxy
 * awaited it on every GET, so that one read held every page request until the
 * container was restarted. So, here:
 *
 *   - every read has a deadline of its own, a timer raced against it, that
 *     does not depend on the client's abort; a read past it counts as failed;
 *   - once there is a value, a stale one is answered at once while the
 *     refresh runs in the background, so only a cold instance's first read is
 *     ever waited for, and never longer than the deadline;
 *   - a failed or late read keeps the value in use (else the fallback), or
 *     whatever `failed` says, until the next refresh is due.
 */

/** Longest a request waits for one of these reads (a cold instance only). */
export const PROXY_READ_DEADLINE_MS = 2_000

/** `promise`, or a rejection once `ms` have passed, whichever comes first. */
export function withDeadline<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} took over ${ms} ms`)), ms)
  })
  // The losing read may still reject later; that must not surface as unhandled.
  promise.catch(() => {})
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer))
}

type WaitUntil = (promise: Promise<unknown>) => void

export type CachedRead<T> = {
  /**
   * The value: the cached one while fresh; when stale, the cached one again
   * while a refresh runs (pass the proxy's `event.waitUntil` so it is not cut
   * off); with nothing cached, the result of a read bounded by the deadline.
   * Never throws.
   */
  get(now?: number, waitUntil?: WaitUntil): Promise<T>
  /** Read again on the next call, ignoring a read already under way (after a publish). */
  forget(): void
}

export function cachedRead<T>(options: {
  /** For the log line. */
  label: string
  ttlMs: number
  deadlineMs?: number
  /** The value before any read has succeeded. */
  fallback: T
  /** The current value. `previous` is the one in use, for a record that does not parse. */
  read: (previous: T) => Promise<T>
  /** The value after a failed or late read; by default the one in use. */
  failed?: (previous: T) => T
}): CachedRead<T> {
  const { label, ttlMs, fallback, read } = options
  const deadlineMs = options.deadlineMs ?? PROXY_READ_DEADLINE_MS
  const failed = options.failed ?? ((previous: T) => previous)

  let cache: { value: T; at: number } | null = null
  let inflight: Promise<void> | null = null
  // A forget() during a read: that read's answer is older than the publish.
  let generation = 0

  function refresh(now: number): Promise<void> {
    if (inflight) return inflight
    const started = generation
    const previous = cache?.value ?? fallback
    const keep = (value: T) => {
      if (started === generation) cache = { value, at: now }
    }
    const run: Promise<void> = (async () => {
      try {
        keep(await withDeadline(read(previous), deadlineMs, `${label} read`))
      } catch (error) {
        console.error(`[${label}] read failed or took too long, keeping the last value:`, error)
        keep(failed(previous))
      }
    })()
    inflight = run
    // Attached after the assignment: a read that throws at once has already settled.
    void run.finally(() => {
      if (inflight === run) inflight = null
    })
    return run
  }

  return {
    async get(now = Date.now(), waitUntil) {
      if (!cache || now - cache.at >= ttlMs) {
        const pending = refresh(now)
        if (cache) waitUntil?.(pending)
        else await pending
      }
      return cache ? cache.value : fallback
    },
    forget() {
      generation++
      cache = null
      inflight = null
    },
  }
}
