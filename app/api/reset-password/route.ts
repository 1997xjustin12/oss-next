import { NextRequest, NextResponse } from 'next/server'
import { resetPassword } from '@/services/user.service'
import { authRateLimited } from '@/lib/authRateLimit'
import { rateLimitedReply } from '@/lib/backendError'
import { ADMIN_PASSWORD_MESSAGE, isAdminAccountId } from '@/lib/adminAccess'

/** The account id a reset link carries (Django's uidb64: the id, base64url). '' when it isn't one. */
function accountIdFromUidb64(uidb64: unknown): string {
  if (typeof uidb64 !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(uidb64)) return ''
  try {
    return Buffer.from(uidb64, 'base64url').toString('utf8').trim()
  } catch {
    return ''
  }
}

export async function POST(request: NextRequest) {
  const limited = await authRateLimited(request)
  if (limited) return limited

  const { token, uidb64, newPassword } = await request.json().catch(() => ({}))

  if (!token || !uidb64 || !newPassword) {
    return NextResponse.json({ error: 'Token, uidb64, and new password are required.' }, { status: 400 })
  }

  // A reset link for a store admin's account (lib/adminAccess.ts): their
  // administrator handles their password.
  if (await isAdminAccountId(accountIdFromUidb64(uidb64))) {
    return NextResponse.json({ error: ADMIN_PASSWORD_MESSAGE, admin: true }, { status: 403 })
  }

  try {
    await resetPassword(token, uidb64, newPassword)
    return NextResponse.json({ ok: true })
  } catch (err) {
    // The backend's 429 travels as itself, with its message and Retry-After.
    const limited = rateLimitedReply(err)
    if (limited) return limited
    const message = err instanceof Error ? err.message : 'Could not reset password. The link may have expired.'
    console.error('[/api/reset-password]', err)
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
