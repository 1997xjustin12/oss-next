import { getImageProps } from 'next/image'
import { SITE_IMAGE_HOSTS } from '@/config/media'

/**
 * Makes the <img> tags inside WordPress / blog HTML responsive: each gets the
 * same `srcset` and `sizes` a next/image would, so a phone downloads a phone-
 * sized copy (through the site's image optimizer) instead of the full file.
 *
 * Only images the optimizer can fetch are changed: site paths and the CDNs in
 * SITE_IMAGE_HOSTS, with width and height in the tag (an image without them is
 * left as it is). SVGs, GIFs and tags that already have a srcset are left alone.
 * The original `src` stays as the fallback, and alt, width, height and loading
 * are kept.
 */
export function responsiveHtmlImages(html: string, sizes = '(max-width: 768px) 92vw, 800px'): string {
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    if (/\ssrcset\s*=/i.test(tag)) return tag
    const src = attr(tag, 'src')
    const width = Number(attr(tag, 'width'))
    const height = Number(attr(tag, 'height'))
    if (!src || !(width > 0) || !(height > 0) || !optimizable(src)) return tag
    let srcSet: string | undefined
    try {
      srcSet = getImageProps({ src, alt: '', width, height, sizes }).props.srcSet
    } catch {
      // Next refused the image (e.g. a host not in next.config.ts): leave the tag as it was rather than fail the page.
      return tag
    }
    if (!srcSet) return tag
    return tag.replace(/\s*\/?>$/, (end) => ` srcset="${escapeAttr(srcSet)}" sizes="${escapeAttr(sizes)}"${end}`)
  })
}

function attr(tag: string, name: string): string | undefined {
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)
  return m ? (m[2] ?? m[3] ?? m[4]) : undefined
}

function optimizable(src: string): boolean {
  if (/\.(svg|gif)(\?|$)/i.test(src)) return false
  if (/^\/(?!\/)/.test(src)) return true
  try {
    const url = new URL(src)
    return url.protocol === 'https:' && SITE_IMAGE_HOSTS.includes(url.hostname)
  } catch {
    return false
  }
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
}
