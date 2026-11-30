import { MEDIA_PAGE_SIZE, isMediaId, normalizeMediaFile, normalizeMediaList } from '@/lib/media'
import type { MediaFile, MediaPage } from '@/types/media'

/**
 * The backend's file store (/api/files), for Admin → Media.
 *
 * Its own credential: `Authorization: Bearer <file API key>`, a key issued in
 * the backend for the file API. The storefront's NEXT_OSS_BACKEND_KEY is not
 * accepted there. The key is BACKEND_FILES_API_KEY, server-only: it must never
 * reach a NEXT_PUBLIC_ variable or the browser, so downloads and uploads go
 * through admin Route Handlers rather than the browser calling the backend.
 *
 * Nothing here is cached. Only admins call it, and the grid has to show an
 * upload or a delete straight away.
 *
 * The backend's routes end in a slash (/api/files/ answers, /api/files is a
 * 404), and its file ids are UUIDs.
 */

const BACKEND = (process.env.NEXT_OSS_BACKEND_URL ?? '').replace(/\/+$/, '')
const FILES_KEY = process.env.BACKEND_FILES_API_KEY

/** A failed call, with a message an admin can act on. */
export class MediaError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'MediaError'
  }
}

export function isMediaConfigured(): boolean {
  return Boolean(BACKEND && FILES_KEY)
}

function authHeaders(): Record<string, string> {
  if (!isMediaConfigured()) {
    throw new MediaError('The file API is not set up: BACKEND_FILES_API_KEY (or NEXT_OSS_BACKEND_URL) is missing.', 503)
  }
  return { Authorization: `Bearer ${FILES_KEY}` }
}

/** The backend's own explanation (DRF's `detail`), else a generic one per status. */
async function failure(res: Response, doing: string): Promise<MediaError> {
  let detail = ''
  try {
    const body: unknown = await res.json()
    if (body && typeof body === 'object') {
      const record = body as Record<string, unknown>
      const first = record.detail ?? record.error ?? record.message ?? Object.values(record)[0]
      detail = Array.isArray(first) ? String(first[0] ?? '') : typeof first === 'string' ? first : ''
    }
  } catch {
    // Not JSON: fall back to the status below.
  }
  const fallback =
    res.status === 401 || res.status === 403
      ? 'the file API key was refused'
      : res.status === 404
        ? 'the file no longer exists'
        : res.status === 413
          ? 'the file is too large for the backend'
          : `the backend answered ${res.status}`
  console.error(`[media] ${doing} failed: ${res.status} ${detail}`)
  return new MediaError(`Could not ${doing}: ${detail.trim().replace(/\.+$/, '') || fallback}.`, res.status)
}

function fileUrl(id: string, suffix = ''): string {
  if (!isMediaId(id)) throw new MediaError('That is not a file id.', 404)
  return `${BACKEND}/api/files/${id}/${suffix}`
}

/** One page of the grid, newest first as the backend orders them. */
export async function listMediaFiles(page: number): Promise<MediaPage> {
  const current = Math.max(1, Math.floor(page) || 1)
  const params = new URLSearchParams({
    page: String(current),
    page_size: String(MEDIA_PAGE_SIZE),
    // For a backend paginated by limit/offset instead; each style ignores the other's.
    limit: String(MEDIA_PAGE_SIZE),
    offset: String((current - 1) * MEDIA_PAGE_SIZE),
  })
  const res = await fetch(`${BACKEND}/api/files/?${params}`, { headers: authHeaders(), cache: 'no-store' })
  // DRF answers a page past the end (an old link, or the last file of the last
  // page deleted) with 404 "Invalid page.": show the first page instead.
  if (res.status === 404 && current > 1) return listMediaFiles(1)
  if (!res.ok) throw await failure(res, 'list the files')
  return normalizeMediaList(await res.json(), current, BACKEND)
}

/** One file, or null if the backend has none by that id. */
export async function getMediaFile(id: string): Promise<MediaFile | null> {
  if (!isMediaId(id)) return null
  const res = await fetch(fileUrl(id), { headers: authHeaders(), cache: 'no-store' })
  if (res.status === 404) return null
  if (!res.ok) throw await failure(res, 'read the file')
  return normalizeMediaFile(await res.json(), BACKEND)
}

/** Store one file. Sent as multipart `file`, the field a DRF FileField reads. */
export async function uploadMediaFile(file: File): Promise<MediaFile | null> {
  const body = new FormData()
  body.append('file', file, file.name)
  const res = await fetch(`${BACKEND}/api/files/`, { method: 'POST', headers: authHeaders(), body, cache: 'no-store' })
  if (!res.ok) throw await failure(res, `upload ${file.name}`)
  return normalizeMediaFile(await res.json().catch(() => null), BACKEND)
}

export async function deleteMediaFile(id: string): Promise<void> {
  const res = await fetch(fileUrl(id), { method: 'DELETE', headers: authHeaders(), cache: 'no-store' })
  // Already gone is what was asked for.
  if (!res.ok && res.status !== 404) throw await failure(res, 'delete the file')
}

/** The backend's download response, for the admin download route to stream on. */
export async function fetchMediaDownload(id: string): Promise<Response> {
  const res = await fetch(fileUrl(id, 'download/'), { headers: authHeaders(), cache: 'no-store' })
  if (!res.ok) throw await failure(res, 'download the file')
  return res
}
