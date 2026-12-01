import { CONTAINER_VIDEO_DIR, CONTAINER_VIDEO_EXTENSIONS, CONTAINER_VIDEO_POSTER_EXTENSIONS } from '@/config/containerVideos';
import { getContainerImagesForStem } from '@/lib/containerImages';
import { sizeSlug } from '@/lib/containerSpecTerms';
import { CONTAINER_VIDEO_FILES } from '@/lib/data/containerVideoManifest';
import { PDP_RESOURCE_FILES } from '@/lib/data/pdpResourceManifest';
import { findPdpStem } from '@/lib/pdpMedia';

/**
 * What a stem shows today from public/resources/, for Admin → Container Media:
 * the fallback an empty slot keeps. Site-absolute paths, or null / [] where the
 * stem has no file.
 *
 * Read from the build-time manifests (scripts/generate-pdp-resources.mjs),
 * the same lists the storefront reads.
 */
export type PdpSiteFiles = {
  gallery: string[];
  /** The walkaround video, which stays in public/ (the file store takes no video). */
  video: string | null;
  poster: string | null;
  expectImage: string | null;
  guidePdf: string | null;
  dimensionsPdf: string | null;
};

function first(files: readonly string[], dir: string, stem: string, extensions: readonly string[]): string | null {
  for (const ext of extensions) if (files.includes(`${stem}.${ext}`)) return `${dir}/${stem}.${ext}`;
  return null;
}

export function pdpSiteFiles(stem: string): PdpSiteFiles {
  const spec = findPdpStem(stem);
  return {
    gallery: getContainerImagesForStem(stem, {}),
    video: first(CONTAINER_VIDEO_FILES, CONTAINER_VIDEO_DIR, stem, CONTAINER_VIDEO_EXTENSIONS),
    poster: first(CONTAINER_VIDEO_FILES, CONTAINER_VIDEO_DIR, stem, CONTAINER_VIDEO_POSTER_EXTENSIONS),
    expectImage: first(PDP_RESOURCE_FILES, '/resources/pdp', stem, ['webp', 'png', 'jpg', 'jpeg']),
    guidePdf: first(PDP_RESOURCE_FILES, '/resources/pdp', stem, ['pdf']),
    dimensionsPdf: spec ? first(PDP_RESOURCE_FILES, '/resources/pdp', `${sizeSlug(spec.size)}_dimension`, ['pdf']) : null,
  };
}
