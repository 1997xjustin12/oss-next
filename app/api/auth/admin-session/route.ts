import { NextRequest, NextResponse } from 'next/server'
import { isAdminOpenEnv } from '@/lib/admin'
import { adminStatus } from '@/lib/adminAccess'
import { ADMIN_COOKIE, adminCookieOptions, verifyAdminTokenIdentity } from '@/lib/adminSession'

/**
 * Is this visitor (still) a store admin? Read from their admin cookie and the
 * live access list (lib/adminAccess.ts).
 *
 * GET → { state }
 *   'admin'    an owner or on the list
 *   'none'     no admin cookie, or it is invalid or expired
 *   'removed'  a valid cookie, but no longer on the list: the cookie is cleared
 *   'unknown'  the list can't be read just now (a caller must not sign anyone out on this)
 *
 * Used by an open admin tab every 30 s (AdminSessionWatch), which leaves the
 * admin on 'removed' or 'none', and by the account sidebar to show its Admin
 * link, so the list itself never has to reach the browser. Says nothing about
 * anyone but the caller.
 */
export async function GET(request: NextRequest) {
  const reply = (state: 'admin' | 'none' | 'removed' | 'unknown') => {
    const response = NextResponse.json({ state }, { headers: { 'Cache-Control': 'no-store' } })
    if (state === 'removed') response.cookies.set(ADMIN_COOKIE, '', adminCookieOptions(0))
    return response
  }

  if (isAdminOpenEnv()) return reply('admin')

  const identity = await verifyAdminTokenIdentity(request.cookies.get(ADMIN_COOKIE)?.value)
  if (!identity) return reply('none')

  const status = await adminStatus(identity.username, identity.email)
  if (status === 'owner' || status === 'admin') return reply('admin')
  return reply(status === 'unknown' ? 'unknown' : 'removed')
}
