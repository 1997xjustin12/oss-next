import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { HoverPrefetchLink as Link } from '@/components/shared/HoverPrefetchLink'
import { formatBlogDate } from '@/lib/blog'
import { withTrailingSlash } from '@/lib/trailingSlash'
import type { BlogIndexItem } from '@/types/blogIndex'

type Props = {
  post: BlogIndexItem
  /** The first card with a picture: the likely LCP below the banner. */
  preload?: boolean
}

/**
 * One post in the blog listing, old or new alike. An old post WordPress
 * showed without a picture stays a text-only card (no stand-in image).
 */
export function BlogIndexCard({ post, preload }: Props) {
  return (
    <article className="group overflow-hidden rounded-lg border border-theme-border bg-theme-bg transition-shadow hover:shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
      <Link href={withTrailingSlash(post.path)} className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary">
        {post.image && (
          <div className="relative aspect-[16/9] overflow-hidden bg-theme-subtle dark:bg-neutral-800">
            <Image
              src={post.image}
              alt={post.imageAlt}
              fill
              sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, (max-width: 1280px) 30vw, 22vw"
              preload={preload}
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        )}
        <div className="p-5">
          <time dateTime={post.date} className="text-xs font-semibold uppercase tracking-wider text-theme-muted dark:text-neutral-400">
            {formatBlogDate(post.date)}
          </time>
          <h3 className="mt-2 line-clamp-3 text-lg font-extrabold leading-snug tracking-tight text-theme-dark group-hover:text-theme-primary dark:text-neutral-100 dark:group-hover:text-red-400">
            {post.title}
          </h3>
          {post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-theme-muted dark:text-neutral-400">{post.excerpt}</p>}
          <span className="mt-3 inline-block text-sm font-bold text-theme-primary dark:text-red-400">
            Read more <ArrowRight className="inline h-4 w-4 align-[-0.125em]" aria-hidden />
          </span>
        </div>
      </Link>
    </article>
  )
}
