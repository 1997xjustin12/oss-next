import { ArrowLeft, ArrowRight } from 'lucide-react'
import { HoverPrefetchLink as Link } from '@/components/shared/HoverPrefetchLink'

type Props = {
  page: number
  totalPages: number
  /** A page's URL: the plain list's path style, or the current query's (step 3). */
  href: (page: number) => string
}

const BASE = 'inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-md border px-3 text-sm font-bold transition-colors'
const IDLE =
  'border-theme-border bg-theme-bg text-theme-dark-2 hover:border-theme-primary hover:text-theme-primary dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:text-red-400'
const CURRENT = 'border-theme-primary bg-theme-primary text-white'
const OFF = 'border-theme-border text-theme-muted opacity-50 dark:border-neutral-800 dark:text-neutral-500'

/**
 * WordPress's pager (paginate_links): Previous, the first and last page, two
 * either side of the current one, dots between, Next. Plain links, no script.
 */
export function BlogIndexPager({ page, totalPages, href }: Props) {
  if (totalPages < 2) return null

  const items: (number | 'dots')[] = []
  for (let n = 1; n <= totalPages; n++) {
    if (n === 1 || n === totalPages || Math.abs(n - page) <= 2) items.push(n)
    else if (items.at(-1) !== 'dots') items.push('dots')
  }

  return (
    <nav aria-label="Blog pages" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className={`${BASE} ${IDLE}`}>
          <ArrowLeft className="h-4 w-4" aria-hidden /> Previous
        </Link>
      ) : (
        <span className={`${BASE} ${OFF}`} aria-hidden>
          <ArrowLeft className="h-4 w-4" /> Previous
        </span>
      )}

      {items.map((item, i) =>
        item === 'dots' ? (
          <span key={`dots-${i}`} className="px-1 text-theme-muted dark:text-neutral-400" aria-hidden>
            …
          </span>
        ) : item === page ? (
          <span key={item} aria-current="page" className={`${BASE} ${CURRENT}`}>
            <span className="sr-only">Page </span>
            {item}
          </span>
        ) : (
          <Link key={item} href={href(item)} className={`${BASE} ${IDLE}`}>
            <span className="sr-only">Page </span>
            {item}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link href={href(page + 1)} rel="next" className={`${BASE} ${IDLE}`}>
          Next <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span className={`${BASE} ${OFF}`} aria-hidden>
          Next <ArrowRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  )
}
