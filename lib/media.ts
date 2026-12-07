import type { MediaFile, MediaPage, MediaRef } from '@/types/media';

/**
 * Admin → Media: reading the backend's file store (/api/files).
 *
 * Pure helpers, no I/O (services/media.service.ts does the calls), so the
 * parsing is unit tested.
 *
 * What the backend sends (seen 2026-11-30): a list is `{ count, results }`,
 * paged by `limit`/`offset`. A file is `{ id (UUID), name, kind,
 * content_type, size, width, height, created_at, public, url (the CDN copy),
 * download_url (behind the key), sha256, original, ... }`. The parsing also
 * takes a few other common Django REST shapes and field names, so a small
 * change on the backend does not empty the grid.
 */

/** Files per page in the Media grid. */
export const MEDIA_PAGE_SIZE = 25;

/**
 * Largest upload, all files in one submit together.
 *
 * proxy.ts runs on /admin, and Next buffers a request body for the proxy only
 * up to 10MB (experimental.proxyClientMaxBodySize). It does not fail past that,
 * it passes on a truncated body, so the upload route refuses anything bigger
 * rather than forwarding a cut-off file. Kept under 10MB for the multipart
 * framing.
 */
export const MEDIA_MAX_UPLOAD_BYTES = 9 * 1024 * 1024;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The backend's file ids are UUIDs (its routes 404 anything else). Checked before an id goes into a backend URL. */
export function isMediaId(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}

const EXTENSION_TYPES: Record<string, string> = {
  avif: 'image/avif',
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  ico: 'image/x-icon',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  webm: 'video/webm',
  csv: 'text/csv',
  txt: 'text/plain',
  json: 'application/json',
  zip: 'application/zip',
};

function extension(name: string): string {
  const clean = name.split(/[?#]/)[0];
  const dot = clean.lastIndexOf('.');
  return dot === -1 ? '' : clean.slice(dot + 1).toLowerCase();
}

/** The MIME type a file name implies, or a generic binary type. */
export function guessContentType(name: string): string {
  return EXTENSION_TYPES[extension(name)] ?? 'application/octet-stream';
}

export function isImage(file: Pick<MediaFile, 'contentType'>): boolean {
  return file.contentType.startsWith('image/');
}

/** "1.4 MB", "820 KB", "512 B"; "—" when unknown. */
export function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

type Raw = Record<string, unknown>;

const isRecord = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);

function firstString(raw: Raw, keys: readonly string[]): string | null {
  for (const key of keys) {
    const value = raw[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return null;
}

function firstNumber(raw: Raw, keys: readonly string[]): number | null {
  for (const key of keys) {
    const value = Number(raw[key]);
    if (raw[key] !== null && raw[key] !== '' && Number.isFinite(value) && value >= 0) return value;
  }
  return null;
}

/** An absolute http(s) URL, resolving a relative one (Django's /media/...) against the backend. */
function absoluteUrl(value: string | null, base: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, base || undefined);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * One file from the backend, or null when it lacks an id or a URL (it could be
 * neither shown nor acted on).
 *
 * `base` is the backend's origin, for a URL given relative to it.
 */
export function normalizeMediaFile(raw: unknown, base: string): MediaFile | null {
  if (!isRecord(raw)) return null;
  // A detail response may be wrapped: { data: {...} } or { file: {...} }.
  for (const key of ['data', 'file']) {
    if (isRecord(raw[key]) && !firstString(raw, ['id'])) return normalizeMediaFile(raw[key], base);
  }

  const id = firstString(raw, ['id', 'uuid', 'file_id']);
  // `file` is what a Django FileField serializes to: the file's URL.
  const url = absoluteUrl(firstString(raw, ['url', 'file_url', 'public_url', 'download_url', 'file']), base);
  if (!id || !url) return null;

  const fromUrl = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? '') || id;
  const name = firstString(raw, ['name', 'original_name', 'original_filename', 'filename', 'file_name', 'title']) ?? fromUrl;
  const declaredType = firstString(raw, ['content_type', 'mime_type', 'mimetype', 'type']);

  return {
    id,
    name,
    url,
    // Only an explicit `public: false` is private; older or other shapes without the flag are taken as public.
    public: raw.public !== false,
    size: firstNumber(raw, ['size', 'file_size', 'bytes', 'size_bytes']),
    contentType: declaredType?.includes('/') ? declaredType.toLowerCase() : guessContentType(name.includes('.') ? name : fromUrl),
    createdAt: firstString(raw, ['created_at', 'uploaded_at', 'created', 'date_created', 'timestamp']),
    width: firstNumber(raw, ['width']),
    height: firstNumber(raw, ['height']),
  };
}

/**
 * One page of the grid from a list response.
 *
 * The service asks for one page by `limit`/`offset`. What comes back decides
 * how it is read:
 *
 * - A bare array, or a `results` list holding the whole `count`, is the whole
 *   collection: the page is cut from it here.
 * - A `results` list holding less than `count` is the backend's own page: it
 *   is shown as is, `count` giving the number of pages.
 */
export function normalizeMediaList(raw: unknown, page: number, base: string): MediaPage {
  const requested = Math.max(1, Math.floor(page) || 1);

  let list: unknown[] = [];
  let count: number | null = null;
  if (Array.isArray(raw)) {
    list = raw;
  } else if (isRecord(raw)) {
    const key = ['results', 'data', 'files', 'items'].find((k) => Array.isArray(raw[k]));
    list = key ? (raw[key] as unknown[]) : [];
    count = firstNumber(raw, ['count', 'total', 'total_count']);
  }
  const files = list.map((item) => normalizeMediaFile(item, base)).filter((f): f is MediaFile => f !== null);

  const wholeCollection = count === null || count <= list.length;
  if (wholeCollection) {
    const total = files.length;
    const pages = Math.max(1, Math.ceil(total / MEDIA_PAGE_SIZE));
    const current = Math.min(requested, pages);
    return { files: files.slice((current - 1) * MEDIA_PAGE_SIZE, current * MEDIA_PAGE_SIZE), page: current, pages, total };
  }

  const total = count ?? files.length;
  return {
    files: files.slice(0, MEDIA_PAGE_SIZE),
    page: requested,
    pages: Math.max(1, Math.ceil(total / MEDIA_PAGE_SIZE)),
    total,
  };
}

/** What a picker keeps of a file (types/media.ts, MediaRef). */
export function toMediaRef(file: MediaFile): MediaRef {
  return { id: file.id, name: file.name, url: file.url, contentType: file.contentType, width: file.width, height: file.height };
}

/** The file name to save a download under: no path, no quotes or control characters. */
export function safeDownloadName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const clean = base.replace(/[\u0000-\u001f\u007f"]/g, '').trim();
  return clean || 'file';
}

/**
 * The three ways an admin setting stores an image:
 * - `url`: just the link, as text.
 * - `image`: `{ src, alt?, width?, height? }`.
 * - `og`: a sharing image, `{ url, width?, height? }`.
 */
export type ImageFormat = 'url' | 'image' | 'og';

/**
 * An image link an admin may save: a site path (`/images/…`) or an http(s)
 * link. Anything else (`javascript:`, `//host`, spaces) is dropped.
 */
export function cleanImageLink(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const link = value.trim();
  if (/^\/(?!\/)\S+$/.test(link)) return link;
  try {
    const url = new URL(link);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !/\s/.test(link) ? link : undefined;
  } catch {
    return undefined;
  }
}

/** How this value stores its image, or null when it is not an image value. A string counts only where a field says it is an image. */
export function imageFormatOf(value: unknown): ImageFormat | null {
  if (typeof value === 'string') return 'url';
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const keys = Object.keys(value);
  const record = value as Record<string, unknown>;
  if (typeof record.src === 'string' && keys.every((k) => ['src', 'alt', 'width', 'height'].includes(k))) return 'image';
  if (typeof record.url === 'string' && keys.every((k) => ['url', 'width', 'height'].includes(k))) return 'og';
  return null;
}
