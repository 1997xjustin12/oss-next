import { BlogIndexCard } from './BlogIndexCard'
import type { BlogIndexItem } from '@/types/blogIndex'

type Props = {
  posts: readonly BlogIndexItem[]
  /** Preload the first picture: on the listing's page 1, where it is the likely LCP after the banner. */
  preloadFirst?: boolean
}

/**
 * The cards. Each its own height: a text-only card (an old post without a
 * picture) would otherwise stretch to its row with a gap above "Read more".
 */
export function BlogIndexGrid({ posts, preloadFirst }: Props) {
  const firstPicture = preloadFirst ? posts.findIndex((post) => post.image) : -1
  return (
    <ul className="mt-4 grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {posts.map((post, i) => (
        <li key={post.key}>
          <BlogIndexCard post={post} preload={i === firstPicture} />
        </li>
      ))}
    </ul>
  )
}
