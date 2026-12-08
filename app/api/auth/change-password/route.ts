import { NextRequest, NextResponse } from 'next/server'
import { changePassword, getUserProfile } from '@/services/user.service'
import { ADMIN_PASSWORD_MESSAGE, adminStatus } from '@/lib/adminAccess'
import { rateLimitedReply } from '@/lib/backendError'

export async function PUT(request: NextRequest) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  const { oldPassword, newPassword } = await request.json().catch(() => ({}))

  if (!token) {
    return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 })
  }

  if (!oldPassword || !newPassword) {
    return NextResponse.json({ error: 'Old and new password are required.' }, { status: 400 })
  }

  // Store admins' passwords are handled by their administrator, not here
  // (lib/adminAccess.ts). Who is asking comes from the backend, by their token;
  // if the backend can't say, nothing is changed. If only the list can't be
  // read (Redis down: status 'unknown'), owners are still refused and everyone
  // else goes ahead, so an outage doesn't stop every customer.
  try {
    const user = await getUserProfile(token)
    const status = await adminStatus(user.username, user.email)
    if (status === 'owner' || status === 'admin') {
      return NextResponse.json({ error: ADMIN_PASSWORD_MESSAGE, admin: true }, { status: 403 })
    }
  } catch (err) {
    const limited = rateLimitedReply(err)
    if (limited) return limited
    console.error('[/api/auth/change-password] could not read the profile', err)
    return NextResponse.json({ error: 'Could not change password. Please log in again and retry.' }, { status: 401 })
  }

  try {
    await changePassword(token, oldPassword, newPassword)
    return NextResponse.json({ ok: true })
  } catch (err) {
    // The backend's 429 travels as itself, with its message and Retry-After.
    const limited = rateLimitedReply(err)
    if (limited) return limited
    const message = err instanceof Error ? err.message : 'Could not change password. Please try again.'
    console.error('[/api/auth/change-password]', err)
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
