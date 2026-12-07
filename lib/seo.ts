import type { Metadata } from 'next';
import { PAGE_SEO_DEFAULTS } from '@/config/pageSeoDefaults';
import { isDisallowedPath } from '@/config/crawlers';
import { metaKeywords } from '@/lib/seoKeywords';
import { getPageSeo } from '@/services/seo.service';
import type { PageSeoDefaults } from '@/types/seo';

// Merges a page's built-in SEO copy with the overrides authored in the admin
// Page Configurator, and hands the result to Next as a Metadata object.
//
// Precedence is always: admin override → page default → global fallback. A
// blank field in the admin form is not an override, it's "leave it alone" —
// which is what makes the configurator safe to save from with fields empty.

/** Used when neither the override nor the page supplies an OG image. */
export const FALLBACK_OG_IMAGE = '/images/logo/oss-logo.webp';

export type { PageSeoDefaults };

/**
 * The agent-facing summary for a native page: admin override, then the built-in
 * default, then the meta description as a last resort.
 *
 * Separate from resolvePageMetadata() because the consumers are different —
 * /llms.txt and the JSON-LD WebPage node want this one string, not a whole
 * Metadata object, and they read it for many pages at once.
 */
export async function resolveAgentSummary(path: string): Promise<string | undefined> {
  const defaults = PAGE_SEO_DEFAULTS[path];
  const override = await getPageSeo(path);
  return override?.agentSummary || defaults?.agentSummary || defaults?.description;
}

/**
 * Builds the final Metadata for a native page.
 *
 * Safe to call directly from `generateMetadata`: the only I/O is `getPageSeo`,
 * which is a `'use cache'` read, so the page stays prerenderable and no dynamic
 * marker is needed (see generate-metadata.md § With Cache Components).
 *
 * @param path      The page's live path — its key in both registries.
 * @param defaults  Overrides the static defaults for this path. Pages whose
 *                  metadata varies per request (the PLP's location, the blog
 *                  index's search term) pass their computed copy here; an admin
 *                  override still wins over it.
 */
export async function resolvePageMetadata(
  path: string,
  defaults: PageSeoDefaults = PAGE_SEO_DEFAULTS[path],
): Promise<Metadata> {
  if (!defaults) {
    throw new Error(
      `[seo] no defaults registered for "${path}" — add it to config/pageSeoDefaults.ts (and config/pages.ts).`,
    );
  }

  const override = await getPageSeo(path);

  const title = override?.title || defaults.title;
  const description = override?.description || defaults.description;
  const canonical = override?.canonical || defaults.canonical;
  // The focus keyphrase leads the keywords tag; each layer falls back on its own.
  const keywords = metaKeywords(
    override?.focusKeyphrase || defaults.focusKeyphrase,
    override?.keywords?.length ? override.keywords : defaults.keywords,
  );

  // Paths disallowed in robots.txt are non-negotiably noindex, whatever the
  // defaults or the admin override say. Without this, ticking "index" in the
  // Page Configurator would publish the cart or checkout page — and the two
  // signals (robots.txt, meta robots) would contradict each other.
  const robots = isDisallowedPath(path)
    ? { index: false, follow: true }
    : (override?.robots ?? defaults.robots);

  const ogImage = override?.openGraph?.image;
  const images = ogImage ? [ogImage] : (defaults.openGraph?.images ?? [FALLBACK_OG_IMAGE]);

  return {
    title: defaults.absoluteTitle ? { absolute: title } : title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: { canonical },
    ...(robots ? { robots } : {}),
    openGraph: {
      title: override?.openGraph?.title || defaults.openGraph?.title || title,
      description:
        override?.openGraph?.description || defaults.openGraph?.description || description,
      ...(defaults.openGraph?.type ? { type: defaults.openGraph.type } : {}),
      ...(defaults.openGraph?.url ? { url: defaults.openGraph.url } : {}),
      images,
    },
    ...(defaults.twitter ? { twitter: defaults.twitter } : {}),
  };
}
