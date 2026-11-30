import { MEDIA_PAGE_SIZE, isMediaId, normalizeMediaFile, normalizeMediaList } from '@/lib/media'
import type { MediaFile, MediaKind, MediaPage } from '@/types/media'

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

/**
 * One page of the grid, as the backend orders them.
 *
 * The backend pages by `limit`/`offset` and answers `{ count, results }` (it
 * ignores `page`). Past the end it answers an empty `results`, not a 404: an
 * old link, or the last file of the last page deleted. That shows the last
 * page there is instead.
 */
export async function listMediaFiles(page: number, filter: MediaFilter = {}): Promise<MediaPage> {
  const current = Math.max(1, Math.floor(page) || 1)
  const query = filter.query?.trim().toLowerCase() ?? ''
  if (query) return searchMediaFiles(current, query, filter.kind)

  const params = new URLSearchParams({ limit: String(MEDIA_PAGE_SIZE), offset: String((current - 1) * MEDIA_PAGE_SIZE) })
  if (filter.kind) params.set('kind', filter.kind)
  const res = await fetch(`${BACKEND}/api/files/?${params}`, { headers: authHeaders(), cache: 'no-store' })
  if (!res.ok) throw await failure(res, 'list the files')
  const data = normalizeMediaList(await res.json(), current, BACKEND)
  if (data.files.length === 0 && current > 1 && data.pages < current) return listMediaFiles(data.pages, filter)
  return data
}

export type MediaFilter = {
  /** Part of a file name, any case. */
  query?: string
  /** The backend's own filter: images, or documents (PDFs). */
  kind?: MediaKind
}

/** Most files a name search reads (100 a request). Past that the search says so rather than guessing. */
const SEARCH_SCAN_LIMIT = 2_000
const SEARCH_BATCH = 100

/**
 * A name search. The backend has none (2026-11-30: `search`, `q`, `name` are
 * all ignored), so this reads the list in batches and matches names here,
 * then pages the matches 25 at a time. `search` is sent anyway: once the
 * backend supports it, fewer files come back and the matching here still holds.
 */
async function searchMediaFiles(page: number, query: string, kind?: MediaKind): Promise<MediaPage> {
  const matches: MediaFile[] = []
  for (let offset = 0; offset < SEARCH_SCAN_LIMIT; offset += SEARCH_BATCH) {
    const params = new URLSearchParams({ limit: String(SEARCH_BATCH), offset: String(offset), search: query })
    if (kind) params.set('kind', kind)
    const res = await fetch(`${BACKEND}/api/files/?${params}`, { headers: authHeaders(), cache: 'no-store' })
    if (!res.ok) throw await failure(res, 'search the files')
    const body: unknown = await res.json()
    const batch = normalizeMediaList(body, 1, BACKEND)
    const results = (body as { results?: unknown[] } | null)?.results
    // The whole collection came back at once (no paging), or this was the last batch.
    const rawCount = Array.isArray(results) ? results.length : batch.total
    for (const file of Array.isArray(results) ? results.map((r) => normalizeMediaFile(r, BACKEND)) : batch.files) {
      if (file && file.name.toLowerCase().includes(query)) matches.push(file)
    }
    if (rawCount < SEARCH_BATCH || offset + rawCount >= batch.total) break
  }
  return normalizeMediaList(matches.map(toRaw), page, BACKEND)
}

/** A normalized file back in the backend's shape, so the paging in normalizeMediaList applies to search results too. */
function toRaw(file: MediaFile) {
  return { id: file.id, name: file.name, url: file.url, public: file.public, size: file.size, content_type: file.contentType, created_at: file.createdAt, width: file.width, height: file.height }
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
