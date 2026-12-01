import {
  PDP_GALLERY_MAX,
  PDP_MEDIA_HOSTS,
  PDP_VIDEO_DURATION_PATTERN,
  PDP_VIDEO_TITLE_MAX,
} from '@/config/pdpMedia';
import {
  CONTAINER_VARIANTS,
  OFFERED_PAIRS,
  SIZE_TERMS,
  gradeAbbr,
  specFileStem,
  type ContainerCondition,
  type ContainerGrade,
  type ContainerVariantKey,
} from '@/lib/containerSpecTerms';
import { isMediaId } from '@/lib/media';
import type { MediaRef } from '@/types/media';
import type { PdpMediaOverrides, PdpMediaRecord, PdpStemMedia, PdpStemOverrides } from '@/types/pdpMedia';

/**
 * Admin → Container Media: shipping-container photos, video stills and spec
 * sheets per spec stem, picked from the backend's file store.
 *
 * Pure: no I/O (services/pdpMedia.service.ts stores it), so it is unit tested.
 *
 * ## Where it applies
 *
 * Only to shipping containers. The lookups that read it
 * (lib/containerImages.ts, lib/containerVideo.ts, lib/data/pdpResources.ts)
 * check `isContainerHit` before using an override, because the spec resolvers
 * give any product a stem: an accessory with no container fields resolves to
 * `used_20s_asis`.
 *
 * ## Fallback, slot by slot
 *
 * A slot left empty keeps today's behaviour: the file under public/resources/
 * if the stem has one, else the product record's own photos. So the site's
 * files can move to the file store one stem (or one slot) at a time.
 *
 * Videos are not here yet: the file store accepts images and PDFs only
 * (it answers 415 to an MP4), so the walkaround videos stay in
 * public/resources/pdp-videos. Their still, title and duration are here.
 */

export type PdpStem = {
  stem: string;
  size: ContainerVariantKey;
  condition: ContainerCondition;
  grade: ContainerGrade;
  /** e.g. "Used 20ft WWT". */
  label: string;
};

/** The 15 stems that can be sold: 3 sizes × the 5 offered condition/grade pairs. */
export const PDP_MEDIA_STEMS: readonly PdpStem[] = CONTAINER_VARIANTS.flatMap((size) =>
  OFFERED_PAIRS.map(([condition, grade]) => ({
    stem: specFileStem(size, condition, grade),
    size,
    condition,
    grade,
    label: `${condition} ${SIZE_TERMS[size].abbr} ${gradeAbbr(grade)}`,
  })),
);

const STEMS = new Map(PDP_MEDIA_STEMS.map((s) => [s.stem, s]));

export function findPdpStem(stem: string): PdpStem | null {
  return STEMS.get(stem) ?? null;
}

/** The slots that hold a file, in the order the admin form shows them. */
export const PDP_MEDIA_SLOTS = {
  gallery: { label: 'Gallery photos', kind: 'image' },
  poster: { label: 'Video image', kind: 'image' },
  expectImage: { label: '“What to expect” image', kind: 'image' },
  guidePdf: { label: 'Complete guide PDF', kind: 'pdf' },
  dimensionsPdf: { label: 'Dimensions PDF', kind: 'pdf' },
} as const;

export type PdpMediaSlot = keyof typeof PDP_MEDIA_SLOTS;
type SlotKind = (typeof PDP_MEDIA_SLOTS)[PdpMediaSlot]['kind'];

export const EMPTY_STEM_MEDIA: PdpStemMedia = {
  gallery: [],
  poster: null,
  videoTitle: '',
  videoDuration: '',
  expectImage: null,
  guidePdf: null,
  dimensionsPdf: null,
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Why a file cannot fill a slot, or null when it can. */
export function mediaRefProblem(raw: unknown, kind: SlotKind): string | null {
  if (!isRecord(raw)) return 'is not a file';
  if (!isMediaId(raw.id)) return 'has no file id';
  let url: URL;
  try {
    url = new URL(String(raw.url));
  } catch {
    return 'has no URL';
  }
  if (url.protocol !== 'https:') return 'is not served over https';
  if (!PDP_MEDIA_HOSTS.includes(url.hostname)) return `is served from ${url.hostname}, which the storefront cannot show`;
  const type = String(raw.contentType ?? '');
  if (kind === 'image' && !type.startsWith('image/')) return 'is not an image';
  if (kind === 'pdf' && type !== 'application/pdf') return 'is not a PDF';
  return null;
}

const dimension = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : null);

/** A stored or submitted file reference, cleaned, or null when it cannot fill the slot. */
export function conformMediaRef(raw: unknown, kind: SlotKind): MediaRef | null {
  if (mediaRefProblem(raw, kind) !== null || !isRecord(raw)) return null;
  return {
    id: String(raw.id),
    name: String(raw.name ?? '').slice(0, 255) || String(raw.id),
    url: new URL(String(raw.url)).toString(),
    contentType: String(raw.contentType),
    width: dimension(raw.width),
    height: dimension(raw.height),
  };
}

/** One stem's media from storage, dropping whatever no longer passes (never throws). */
export function conformStemMedia(raw: unknown): PdpStemMedia {
  if (!isRecord(raw)) return { ...EMPTY_STEM_MEDIA };
  const gallery = Array.isArray(raw.gallery)
    ? raw.gallery.map((ref) => conformMediaRef(ref, 'image')).filter((ref): ref is MediaRef => ref !== null).slice(0, PDP_GALLERY_MAX)
    : [];
  const title = typeof raw.videoTitle === 'string' ? raw.videoTitle.trim().slice(0, PDP_VIDEO_TITLE_MAX) : '';
  const duration = typeof raw.videoDuration === 'string' && PDP_VIDEO_DURATION_PATTERN.test(raw.videoDuration.trim()) ? raw.videoDuration.trim() : '';
  return {
    gallery,
    poster: conformMediaRef(raw.poster, 'image'),
    videoTitle: title,
    videoDuration: duration,
    expectImage: conformMediaRef(raw.expectImage, 'image'),
    guidePdf: conformMediaRef(raw.guidePdf, 'pdf'),
    dimensionsPdf: conformMediaRef(raw.dimensionsPdf, 'pdf'),
  };
}

export function isEmptyStemMedia(media: PdpStemMedia): boolean {
  return (
    media.gallery.length === 0 &&
    !media.poster &&
    !media.videoTitle &&
    !media.videoDuration &&
    !media.expectImage &&
    !media.guidePdf &&
    !media.dimensionsPdf
  );
}

/** The whole stored record, keeping only known stems with something set. */
export function conformPdpMediaRecord(raw: unknown): PdpMediaRecord {
  const out: PdpMediaRecord = {};
  if (!isRecord(raw)) return out;
  for (const { stem } of PDP_MEDIA_STEMS) {
    const media = conformStemMedia(raw[stem]);
    if (!isEmptyStemMedia(media)) out[stem] = media;
  }
  return out;
}

/**
 * The admin form's fields, checked strictly: unlike reading storage, a save
 * that would silently drop a file is refused with what is wrong.
 *
 * File slots arrive as JSON (the picker's hidden inputs): an array for the
 * gallery, a one-element array or `[]` for the others.
 */
export function parseStemForm(fields: Record<PdpMediaSlot | 'videoTitle' | 'videoDuration', string>):
  | { ok: true; media: PdpStemMedia }
  | { ok: false; error: string } {
  const media: PdpStemMedia = { ...EMPTY_STEM_MEDIA };

  for (const [slot, { label, kind }] of Object.entries(PDP_MEDIA_SLOTS) as [PdpMediaSlot, (typeof PDP_MEDIA_SLOTS)[PdpMediaSlot]][]) {
    let refs: unknown;
    try {
      refs = JSON.parse(fields[slot] || '[]');
    } catch {
      return { ok: false, error: `${label}: the selection could not be read. Pick the files again.` };
    }
    if (!Array.isArray(refs)) return { ok: false, error: `${label}: the selection could not be read. Pick the files again.` };
    if (slot !== 'gallery' && refs.length > 1) return { ok: false, error: `${label}: pick one file.` };
    if (slot === 'gallery' && refs.length > PDP_GALLERY_MAX) return { ok: false, error: `${label}: at most ${PDP_GALLERY_MAX}.` };

    const clean: MediaRef[] = [];
    for (const ref of refs) {
      const problem = mediaRefProblem(ref, kind);
      if (problem) return { ok: false, error: `${label}: ${String((ref as { name?: unknown })?.name ?? 'a file')} ${problem}.` };
      clean.push(conformMediaRef(ref, kind)!);
    }
    if (slot === 'gallery') media.gallery = clean;
    else media[slot] = clean[0] ?? null;
  }

  const title = fields.videoTitle.trim();
  if (title.length > PDP_VIDEO_TITLE_MAX) return { ok: false, error: `Video title: at most ${PDP_VIDEO_TITLE_MAX} characters.` };
  const duration = fields.videoDuration.trim();
  if (duration && !PDP_VIDEO_DURATION_PATTERN.test(duration)) return { ok: false, error: 'Video duration: write it as 0:42 (minutes:seconds).' };
  media.videoTitle = title;
  media.videoDuration = duration;
  return { ok: true, media };
}

/** What the storefront receives: URLs only, empty slots left out. */
export function toPdpMediaOverrides(record: PdpMediaRecord): PdpMediaOverrides {
  const out: PdpMediaOverrides = {};
  for (const [stem, media] of Object.entries(record)) {
    if (!media) continue;
    const o: PdpStemOverrides = {};
    if (media.gallery.length) o.gallery = media.gallery.map((ref) => ref.url);
    if (media.poster) o.poster = media.poster.url;
    if (media.videoTitle) o.videoTitle = media.videoTitle;
    if (media.videoDuration) o.videoDuration = media.videoDuration;
    if (media.expectImage) o.expectImage = media.expectImage.url;
    if (media.guidePdf) o.guidePdf = media.guidePdf.url;
    if (media.dimensionsPdf) o.dimensionsPdf = media.dimensionsPdf.url;
    if (Object.keys(o).length) out[stem] = o;
  }
  return out;
}

/** Where a file is used, for the warning before it is deleted: "Used 20ft WWT — Gallery photos". */
export function pdpMediaUsage(record: PdpMediaRecord, fileId: string): { stem: string; label: string; slot: string }[] {
  const uses: { stem: string; label: string; slot: string }[] = [];
  for (const { stem, label } of PDP_MEDIA_STEMS) {
    const media = record[stem];
    if (!media) continue;
    for (const [slot, { label: slotLabel }] of Object.entries(PDP_MEDIA_SLOTS) as [PdpMediaSlot, { label: string }][]) {
      const value = media[slot];
      const refs = Array.isArray(value) ? value : value ? [value] : [];
      if (refs.some((ref) => ref.id === fileId)) uses.push({ stem, label, slot: slotLabel });
    }
  }
  return uses;
}
