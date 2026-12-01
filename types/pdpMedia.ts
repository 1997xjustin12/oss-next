import type { MediaRef } from '@/types/media';

/**
 * Admin → Container Media: one spec stem's media, as stored.
 *
 * Every slot is optional. An empty slot falls back to what the stem has today:
 * the file under public/resources/, else the product record's own photos.
 * See lib/pdpMedia.ts.
 */
export type PdpStemMedia = {
  /** Gallery photographs in order. Non-empty replaces the stem's photos. */
  gallery: MediaRef[];
  /** The walkaround video's still (shown before playback). Only used when the stem has a video. */
  poster: MediaRef | null;
  /** The video's accessible name. '' keeps the default built from the specs. */
  videoTitle: string;
  /** e.g. '0:42', shown on the thumbnail. '' for none. */
  videoDuration: string;
  /** Resources row: "What to expect" image. */
  expectImage: MediaRef | null;
  /** Resources row: "Complete guide" PDF. */
  guidePdf: MediaRef | null;
  /** Resources row: "Container dimensions" PDF (otherwise the size's own file). */
  dimensionsPdf: MediaRef | null;
};

/** Everything stored: stem (e.g. `used_20s_wwt`) → its media. Stems with nothing set are absent. */
export type PdpMediaRecord = Partial<Record<string, PdpStemMedia>>;

/**
 * What the storefront needs from a stem: URLs only. This is what the pages
 * receive (and what reaches the browser), so it carries no file ids or names.
 */
export type PdpStemOverrides = {
  gallery?: string[];
  poster?: string;
  videoTitle?: string;
  videoDuration?: string;
  expectImage?: string;
  guidePdf?: string;
  dimensionsPdf?: string;
};

export type PdpMediaOverrides = Partial<Record<string, PdpStemOverrides>>;
