import { NextRequest, NextResponse } from 'next/server'
import { ADMIN_SESSION_TTL_SECONDS } from '@/config/admin'
import { adminStatus, rememberAdminAccount } from '@/lib/adminAccess'
import { ADMIN_COOKIE, adminCookieOptions, signAdminToken } from '@/lib/adminSession'
import { loginUser } from '@/services/user.service'
import { authRateLimited } from '@/lib/authRateLimit'
import { rateLimitedReply } from '@/lib/backendError'
import { clientIdentity } from '@/lib/clientIp'
import {
  LOGIN_FAILURES_BEFORE_RECAPTCHA,
  clearLoginFailures,
  recentLoginFailures,
  recordLoginFailure,
} from '@/lib/loginGuard'
import { isRecaptchaConfigured, verifyRecaptcha } from '@/lib/recaptcha'

export async function POST(request: NextRequest) {
  const limited = await authRateLimited(request)
  if (limited) return limited

  const { username, password, recaptchaToken } = await request.json()

  if (!username || !password) {
    return NextResponse.json({ error: 'Username and password are required.' }, { status: 400 })
  }

  /**
   * reCAPTCHA after repeated failures (see lib/loginGuard.ts). The form always
   * sends a v3 token; it only has to pass once this visitor has failed a couple
   * of times. A low score is not "wrong password" — it says nothing about the
   * account, and is not counted as a failure.
   */
  const ip = clientIdentity(request)
  if (isRecaptchaConfigured() && (await recentLoginFailures(ip)) >= LOGIN_FAILURES_BEFORE_RECAPTCHA) {
    if (!(await verifyRecaptcha(recaptchaToken ?? '', 'login'))) {
      return NextResponse.json(
        { error: 'We couldn’t verify this sign-in. Please wait a moment and try again.' },
        { status: 400 },
      )
    }
  }

  try {
    const session = await loginUser(username, password)
    await clearLoginFailures(ip)
    const response = NextResponse.json(session)

    // Non-httpOnly flag cookie so middleware can gate protected routes
    // without decoding the session token.
    response.cookies.set('isLoggedIn', 'true', {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    // The admin session, if this account is an owner or on the access list
    // (lib/adminAccess.ts). Checked against the identity the backend returned —
    // never against the `username` the browser submitted, which is unverified
    // until loginUser() has accepted it. Both fields are offered because a list
    // entry may be a username or an email address. When the list can't be read,
    // only owners get a session.
    const status = await adminStatus(session.user.username, session.user.email)
    if (status === 'owner' || status === 'admin') {
      // So the password pages can recognise this admin by email or account id.
      await rememberAdminAccount(session.user)
      const token = await signAdminToken(session.user.username || session.user.email, session.user.email)
      if (token) {
        response.cookies.set(ADMIN_COOKIE, token, adminCookieOptions(ADMIN_SESSION_TTL_SECONDS))
      }
      // A null token means ADMIN_SESSION_SECRET is missing or too short.
      // signAdminToken has already logged it; the login itself still succeeds,
      // the user simply has no admin access. Failing the whole login here would
      // lock an admin out of their own storefront account over a config gap.
    }

    return response
  } catch (err) {
    // The backend's 429 travels as itself, with its message and Retry-After.
    const limited = rateLimitedReply(err)
    if (limited) return limited
    await recordLoginFailure(ip)
    const message = err instanceof Error ? err.message : 'Login failed. Please try again.'
    console.error('[/api/auth/login]', err)
    return NextResponse.json({ error: message }, { status: 401 })
  }
}
