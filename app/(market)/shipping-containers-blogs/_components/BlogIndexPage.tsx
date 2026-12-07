import Image from 'next/image'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/shared/JsonLd'
import { PageHeadScripts } from '@/components/shared/PageHeadScripts'
import { ROUTES } from '@/config/routes'
import { absoluteUrl, SCHEMA_ID } from '@/config/site'
import { parseBlogIndexQuery } from '@/lib/blogIndex'
import { BLOG_INDEX_CONTENT as C } from '@/lib/data/blogIndexContent'
import { breadcrumbNode, graph, ref, siteNodes } from '@/lib/schema'
import { resolvePageMetadata } from '@/lib/seo'
import { getBlogIndexResult } from '@/services/blogIndex.service'
import { BlogIndexCard } from './BlogIndexCard'
import { BlogIndexPager } from './BlogIndexPager'
import type { Metadata } from 'next'
import type { BlogIndexResult } from '@/types/blogIndex'

/**
 * The blog listing: every post, old (WordPress's archive) and new (the
 * backend), newest first (docs/reference/blog-list-merge.md). WordPress's
 * page around it, same words, in the app's own design.
 */
export async function BlogIndexPage({ page }: { page: number }) {
  const result = await getBlogIndexResult(parseBlogIndexQuery({ page: String(page) }))
  // The proxy answers a page past the end with a real 404 (proxy.ts); this
  // catches what it lets through.
  if (result.items.length === 0 && page > 1) notFound()

  const path = ROUTES.WP_BLOG_LIST_PAGE(page)
  const first = (result.page - 1) * result.pageSize + 1
  const last = first + result.items.length - 1
  const firstPicture = result.items.findIndex((post) => post.image)

  return (
    <div className="page-fill bg-theme-bg text-theme-dark dark:bg-neutral-950 dark:text-neutral-200">
      <PageHeadScripts path={ROUTES.WP_BLOG_LIST} />
      <JsonLd data={listJsonLd(result, path, page)} />

      <section className="border-b border-theme-border bg-theme-subtle px-[5%] py-10 sm:py-14 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">
          <Image
            src={C.banner.src}
            alt={C.banner.alt}
            width={C.banner.width}
            height={C.banner.height}
            sizes="(max-width: 768px) 90vw, 352px"
            preload
            className="h-auto w-full rounded-lg"
          />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-theme-dark sm:text-4xl dark:text-white">{C.heading}</h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-theme-mid dark:text-neutral-300">{C.intro}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="blog-list-heading" className="px-[5%] py-10 sm:py-14">
        <h2 id="blog-list-heading" className="text-2xl font-extrabold tracking-tight text-theme-dark sm:text-3xl dark:text-white">
          {C.subheading}
        </h2>
        <p className="mt-3 max-w-4xl text-base leading-relaxed text-theme-mid dark:text-neutral-300">{C.body}</p>

        <p className="mt-8 text-sm text-theme-muted dark:text-neutral-400">
          Showing {first}–{last} of {result.total} articles
        </p>
        {/* Each card its own height: a text-only card (an old post without a picture) would otherwise stretch to its row with a gap above "Read more". */}
        <ul className="mt-4 grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {result.items.map((post, i) => (
            <li key={post.key}>
              <BlogIndexCard post={post} preload={i === firstPicture && page === 1} />
            </li>
          ))}
        </ul>

        <BlogIndexPager page={result.page} totalPages={result.totalPages} href={ROUTES.WP_BLOG_LIST_PAGE} />
      </section>
    </div>
  )
}

/** The list as a CollectionPage of the posts on this page, with the breadcrumb trail. */
function listJsonLd(result: BlogIndexResult, path: string, page: number) {
  const url = absoluteUrl(path)
  return graph([
    ...siteNodes(),
    {
      '@type': 'CollectionPage',
      '@id': SCHEMA_ID.webPage(path),
      url,
      name: page > 1 ? `${C.heading}, page ${page}` : C.heading,
      isPartOf: ref(SCHEMA_ID.website),
      about: ref(SCHEMA_ID.organization),
      inLanguage: 'en-US',
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: result.items.length,
        itemListElement: result.items.map((post, i) => ({
          '@type': 'ListItem',
          position: (result.page - 1) * result.pageSize + i + 1,
          url: absoluteUrl(post.path),
          name: post.title,
        })),
      },
    },
    breadcrumbNode([
      { name: 'Home', path: ROUTES.HOME },
      { name: C.heading, path: ROUTES.WP_BLOG_LIST },
      ...(page > 1 ? [{ name: `Page ${page}` }] : []),
    ]),
  ])
}

/**
 * Page 1's head is the Page Configurator's (WordPress's title and description
 * as defaults). A numbered page says which page it is and is its own
 * canonical: each lists different posts, so pointing them all at page 1 would
 * tell search engines to drop the posts only they link to.
 */
export async function blogIndexMetadata(page: number): Promise<Metadata> {
  const [base, result] = await Promise.all([
    resolvePageMetadata(ROUTES.WP_BLOG_LIST),
    page > 1 ? getBlogIndexResult(parseBlogIndexQuery({ page: String(page) })) : null,
  ])
  if (!result) return base

  const suffix = ` – Page ${page} of ${result.totalPages}`
  const title =
    base.title && typeof base.title === 'object' && 'absolute' in base.title ? { absolute: `${base.title.absolute}${suffix}` } : `${base.title ?? C.heading}${suffix}`
  const url = ROUTES.WP_BLOG_LIST_PAGE(page)
  return { ...base, title, alternates: { canonical: url }, openGraph: { ...base.openGraph, url } }
}
