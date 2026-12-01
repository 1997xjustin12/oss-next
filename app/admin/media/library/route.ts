import { hasAdminAccess } from '@/lib/adminGuard'
import { MEDIA_MAX_UPLOAD_BYTES, formatBytes } from '@/lib/media'
import { isSameOriginRequest } from '@/lib/sameOrigin'
import { MediaError, listMediaFiles, uploadMediaFile } from '@/services/media.service'
import type { MediaKind } from '@/types/media'

/**
 * /admin/media/library — the media picker's data (components/admin/MediaPicker.tsx).
 *
 *   GET  ?page=&q=&kind=image|document  → { files, page, pages, total }
 *   POST multipart `file`               → { file }   (201)
 *
 * JSON, unlike the Media page's own upload route, which answers a plain form
 * with a redirect. Errors are `{ error }` with the status. Gated here as well
 * as by the proxy (a Route Handler is its own endpoint), and the file API key
 * stays on the server.
 */

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

const kindOf = (value: string | null): MediaKind | undefined => (value === 'image' || value === 'document' ? value : undefined)

const failed = (err: unknown, fallback: string) => {
  console.error('[admin/media/library]', err)
  return err instanceof MediaError
    ? json({ error: err.message }, err.status >= 400 && err.status < 600 ? err.status : 502)
    : json({ error: fallback }, 502)
}

export async function GET(request: Request) {
  if (!(await hasAdminAccess())) return new Response('Not Found', { status: 404 })
  const params = new URL(request.url).searchParams
  try {
    const page = await listMediaFiles(Number(params.get('page')) || 1, {
      query: (params.get('q') ?? '').slice(0, 100),
      kind: kindOf(params.get('kind')),
    })
    return json(page)
  } catch (err) {
    return failed(err, 'The files could not be loaded. Try again in a minute.')
  }
}

export async function POST(request: Request) {
  if (!(await hasAdminAccess())) return new Response('Not Found', { status: 404 })
  if (!isSameOriginRequest(request)) return json({ error: 'Forbidden' }, 403)

  // Before reading the body: past the proxy's 10MB buffer it arrives cut off (lib/media.ts).
  if (Number(request.headers.get('content-length') ?? 0) > MEDIA_MAX_UPLOAD_BYTES) {
    return json({ error: `Too large: up to ${formatBytes(MEDIA_MAX_UPLOAD_BYTES)} per file.` }, 413)
  }

  let file: FormDataEntryValue | null
  try {
    file = (await request.formData()).get('file')
  } catch {
    return json({ error: 'The upload could not be read. Try again.' }, 400)
  }
  if (!(file instanceof File) || file.size === 0) return json({ error: 'Choose a file to upload.' }, 400)

  try {
    const stored = await uploadMediaFile(file)
    if (!stored) return json({ error: 'The file was stored, but the backend’s answer could not be read. Find it in the list.' }, 502)
    return json({ file: stored }, 201)
  } catch (err) {
    return failed(err, `Could not upload ${file.name}.`)
  }
}
