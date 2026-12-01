import { ADMIN_ROUTES } from '@/config/admin'
import { hasAdminAccess } from '@/lib/adminGuard'
import { MEDIA_MAX_UPLOAD_BYTES, formatBytes } from '@/lib/media'
import { MediaError, uploadMediaFile } from '@/services/media.service'

/**
 * POST /admin/media/upload — the Media page's upload form posts here.
 *
 * A Route Handler rather than a Server Action: an action's body is capped at
 * 1MB, and the cap (serverActions.bodySizeLimit) is site-wide. This is a plain
 * form POST, so it needs no client code: it stores each file on the backend,
 * then sends the browser back to the grid with a message (303, so a reload
 * does not post again).
 *
 * Gated like every admin endpoint: the proxy 404s /admin for non-admins, and
 * this re-checks (CLAUDE.md, the three admin layers). The admin cookie is
 * SameSite=Lax, so another site's form cannot post here with it; the Origin
 * check is a second guard against that.
 */

const notFound = () => new Response('Not Found', { status: 404 })

function backToGrid(message: Record<string, string>): Response {
  return new Response(null, {
    status: 303,
    headers: { Location: `${ADMIN_ROUTES.MEDIA}?${new URLSearchParams(message)}`, 'Cache-Control': 'no-store' },
  })
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true // Same-origin form posts from older browsers omit it; the cookie is the guard there.
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminAccess())) return notFound()
  if (!sameOrigin(request)) return new Response('Forbidden', { status: 403 })

  // Checked before reading the body: past the proxy's buffer the body arrives cut off.
  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > MEDIA_MAX_UPLOAD_BYTES) {
    return backToGrid({ error: `Too large: up to ${formatBytes(MEDIA_MAX_UPLOAD_BYTES)} per upload. Upload fewer or smaller files at a time.` })
  }

  let files: File[]
  try {
    files = (await request.formData()).getAll('files').filter((f): f is File => f instanceof File && f.size > 0)
  } catch {
    return backToGrid({ error: 'The upload could not be read. Try again.' })
  }
  if (files.length === 0) return backToGrid({ error: 'Choose at least one file to upload.' })

  const failed: string[] = []
  for (const file of files) {
    try {
      await uploadMediaFile(file)
    } catch (err) {
      console.error('[admin/media] upload failed:', file.name, err)
      failed.push(err instanceof MediaError ? err.message : `Could not upload ${file.name}.`)
    }
  }

  const uploaded = files.length - failed.length
  if (failed.length) {
    const prefix = uploaded ? `${uploaded} of ${files.length} uploaded. ` : ''
    return backToGrid({ error: prefix + failed.join(' ') })
  }
  return backToGrid({ done: 'uploaded', count: String(uploaded) })
}
