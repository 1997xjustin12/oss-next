import { headers } from 'next/headers'
import { clientIpFromHeaders } from '@/lib/clientIp'

/**
 * Who the backend should count a call against.
 *
 * Since the backend's change of 18 October 2026 (bqq_backend 7a2a494) it rate
 * limits per visitor and locks sign-in after repeated wrong passwords. A call
 * from this server that does not say who the visitor is looks like the
 * storefront itself, so every shopper would share one count and one abusive
 * visitor could get everyone a 429 — sign-in, registration, password reset,
 * guest checkout. The rule, from the backend's checklist:
 *
 * - **Signed in:** `Authorization: Bearer <access token>`. Counted per customer.
 *   One Authorization header cannot carry both, so no key here.
 * - **Not signed in:** `Authorization: Api-Key <storefront key>` and
 *   `X-Client-IP: <visitor IP>`. The backend only believes X-Client-IP on a
 *   request carrying a valid key, so the address is not sent without one.
 *
 * The key is NEXT_OSS_BACKEND_KEY, server-only. It must never reach a
 * NEXT_PUBLIC_ variable or the browser.
 */

const BACKEND_KEY = process.env.NEXT_OSS_BACKEND_KEY

/**
 * The visitor's address for the request being handled, or null.
 *
 * Read from `headers()`, so it works in route handlers, Server Actions and
 * server rendering without threading the Request through every service. Null
 * outside a request — and must not be called inside `'use cache'`, where a
 * shared answer has no single visitor (those callers pass `ip: null`).
 *
 * Trusts x-forwarded-for / x-real-ip as the server in front sets them: Vercel
 * overwrites them on every request; on the Docker host, nginx overwrites them
 * with $remote_addr, which its cloudflare-real-ip.conf (onsitestorage-deployment)
 * turns into the visitor's address from CF-Connecting-IP. Without that file
 * every visitor arrives as a Cloudflare edge address (reported 2026-12-09).
 * Never trust a header the visitor can type: it would let them reset their
 * own limit.
 */
export async function visitorIp(): Promise<string | null> {
  try {
    return await clientIpFromHeaders(await headers())
  } catch {
    return null
  }
}

type Options = {
  /** The customer's access token when signed in. */
  token?: string | null
  /**
   * The visitor's address. Omit to read it from the current request; pass
   * `null` where there is no single visitor (a shared cache).
   */
  ip?: string | null
}

/**
 * The Authorization (and X-Client-IP) headers for a backend call made on behalf
 * of a visitor. Spread into the call's own headers.
 *
 * With no token and no key configured it returns nothing, which is how these
 * calls were sent before the key existed — still accepted, just counted by the
 * storefront's address.
 */
export async function visitorAuthHeaders({ token, ip }: Options = {}): Promise<Record<string, string>> {
  const address = ip === undefined ? await visitorIp() : ip
  // Omit rather than send an empty value or "unknown" — the backend would count
  // every such request as one visitor.
  const client: Record<string, string> = address ? { 'X-Client-IP': address } : {}

  // Signed in: the token says who it is. The visitor's address rides along too
  // (2026-12-09), so the backend can record it rather than this server's own
  // address on sign-in-only calls such as the abandoned cart. The backend
  // decides whether to believe it on a Bearer call.
  if (token) return { Authorization: `Bearer ${token}`, ...client }
  if (!BACKEND_KEY) return {}
  return { Authorization: `Api-Key ${BACKEND_KEY}`, ...client }
}
