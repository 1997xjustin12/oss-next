import { hasAdminAccess } from '@/lib/adminGuard'
import { isMediaId, safeDownloadName } from '@/lib/media'
import { MediaError, fetchMediaDownload, getMediaFile } from '@/services/media.service'

/**
 * GET /admin/media/{id}/download — the Media page's download button.
 *
 * Streams the backend's /api/files/{id}/download/ through, so the browser
 * never needs the file API key. Always an attachment, named after the file.
 * Gated here as well as by the proxy (a Route Handler is its own endpoint).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await hasAdminAccess())) return new Response('Not Found', { status: 404 })

  const { id } = await params
  if (!isMediaId(id)) return new Response('Not Found', { status: 404 })

  try {
    const [upstream, file] = await Promise.all([fetchMediaDownload(id), getMediaFile(id).catch(() => null)])
    const name = safeDownloadName(file?.name ?? id)
    const headers = new Headers({
      'Content-Type': upstream.headers.get('content-type') ?? file?.contentType ?? 'application/octet-stream',
      // filename* carries a non-ASCII name; the plain one is the ASCII fallback.
      'Content-Disposition': `attachment; filename="${name.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'private, no-store',
    })
    // fetch() hands over a gzip/br body decoded, so an encoded response's length no longer applies.
    const length = upstream.headers.get('content-length')
    if (length && !upstream.headers.get('content-encoding')) headers.set('Content-Length', length)
    return new Response(upstream.body, { headers })
  } catch (err) {
    const status = err instanceof MediaError && err.status === 404 ? 404 : 502
    return new Response(err instanceof MediaError ? err.message : 'The file could not be downloaded.', {
      status,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  }
}
