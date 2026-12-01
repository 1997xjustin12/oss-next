import { getContainerImages } from '@/lib/containerImages'
import { getContainerVideo } from '@/lib/containerVideo'
import { isContainerHit } from '@/lib/pricing'
import type { PdpMediaOverrides } from '@/types/pdpMedia'
import type { ProductHit } from '@/types/product'

/**
 * The picture a product page leads with: the same one as the gallery's first
 * slide (components/product/ProductImageGallery.tsx), so a small preview of
 * the product (the mobile add-to-cart bar) shows what the visitor saw above.
 *
 * In the gallery's order: the walkaround's video image when the spec has a
 * video, else the first gallery photo (Admin → Container Media's, the site's,
 * or the product record's own). Overrides apply to shipping containers only.
 */
export function containerLeadImage(product: ProductHit, overrides: PdpMediaOverrides): string | null {
  const own = product.images?.[0]?.src || null
  if (!isContainerHit(product)) return own
  const first = getContainerImages(product, overrides)[0] ?? own
  return getContainerVideo(product, overrides)?.poster ?? first
}
