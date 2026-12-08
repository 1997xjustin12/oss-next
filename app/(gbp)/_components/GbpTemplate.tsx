import type { ReactNode } from 'react'
import { ReviewsSection } from '@/components/shared/ReviewsSection'
import { gbpPageLabel, gbpPath, gbpTelHref } from '@/lib/gbp'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { GbpAbout } from './GbpAbout'
import { GbpFaq } from './GbpFaq'
import { GbpFooter } from './GbpFooter'
import { GbpHeader } from './GbpHeader'
import { GbpHero } from './GbpHero'
import { GbpNewsletter } from './GbpNewsletter'
import { GbpProducts } from './GbpProducts'
import { GbpQuote } from './GbpQuote'
import { GbpResources } from './GbpResources'
import { GbpTrustedBy } from './GbpTrustedBy'
import { GbpTypes } from './GbpTypes'
import { GbpWhyChoose } from './GbpWhyChoose'
import { GBP_ACCENT, GBP_BG_WHITE, sectionVars, themeVars } from './gbpStyles'
import { GbpLandingSection, isLandingSectionType } from './sections/GbpLandingSection'
import { GbpLibrarySection } from './sections/GbpLibrarySection'
import { LandingFooter } from './sections/landing/LandingFooter'
import { LandingHeader } from './sections/landing/LandingHeader'
import { StickyCallBar } from './sections/landing/StickyCallBar'
import type { Review } from '@/config/reviews'
import type { GbpCoreSectionType, GbpLibrarySectionType, GbpPage, GbpSectionInstance, GbpSharedContent, GbpTemplate as Template } from '@/types/gbp'

type Props = {
  page: GbpPage
  shared: GbpSharedContent
  template: Template
  reviews: Review[]
}

type Ctx = Props & { call: { phone: string; telHref: string } }

/**
 * The built-in sections, by type: what each renders from the page, the shared
 * content and its own style. The template's `sections` list decides which
 * appear and in what order (default: the WordPress order,
 * lib/data/gbpTemplate.ts).
 */
const CORE: Record<GbpCoreSectionType, (ctx: Ctx, section: GbpSectionInstance) => ReactNode> = {
  hero: ({ page, shared, call }, { style }) => <GbpHero heading={page.headings.hero} content={shared.hero} style={style} {...call} />,
  trustedBy: ({ page, shared }, { style }) => <GbpTrustedBy heading={page.headings.trustedBy} logos={shared.trustedLogos} style={style} />,
  products: ({ page, shared, call }, { style }) => (
    <GbpProducts heading={page.headings.products} cards={shared.productCards} style={style} {...call} />
  ),
  reviews: ({ shared, reviews }, { style }) => (
    // ReviewsSection is shared with the storefront; the section's style rides
    // on a wrapper as custom properties, read by the classes passed in.
    <div style={sectionVars(style)}>
      <ReviewsSection
        heading={shared.reviewsHeading}
        reviews={reviews}
        className={GBP_BG_WHITE}
        headingClassName="text-2xl leading-[1.1] text-[var(--gbp-heading,#000000)] md:text-[30px]"
        accentClassName={GBP_ACCENT}
      />
    </div>
  ),
  types: ({ page, shared, call }, { style }) => (
    <GbpTypes heading={page.headings.types} types={shared.containerTypes} style={style} {...call} />
  ),
  resources: ({ page }, { style }) => <GbpResources heading={page.headings.resources} cards={page.blogCards} style={style} />,
  whyChoose: ({ shared }, { style }) => <GbpWhyChoose content={shared.whyChoose} style={style} />,
  about: ({ page, shared, call }, { style }) => <GbpAbout paragraphs={page.about} content={shared.about} style={style} {...call} />,
  quote: ({ page, shared }, { style }) => (
    <GbpQuote heading={shared.quote.heading} mapEmbedUrl={page.mapEmbedUrl} place={gbpPageLabel(page)} style={style} />
  ),
  newsletter: ({ shared }, { style }) => <GbpNewsletter content={shared.newsletter} style={style} />,
  faq: ({ page, shared }, { style }) => (
    <GbpFaq
      heading={shared.faqHeading}
      faqs={page.faqs}
      youtubeId={page.youtubeId}
      videoTitle={page.location ? `On-Site Storage Solutions in ${page.location.city}` : 'On-Site Storage Solutions'}
      style={style}
    />
  ),
}

function renderSection(ctx: Ctx, section: GbpSectionInstance): ReactNode {
  if (section.type in CORE) return CORE[section.type as GbpCoreSectionType](ctx, section)
  if (!section.props) return null
  if (isLandingSectionType(section.type)) {
    return (
      <GbpLandingSection
        id={section.id}
        type={section.type}
        props={section.props as never}
        page={ctx.page}
        telHref={ctx.call.telHref}
        reviews={ctx.reviews}
      />
    )
  }
  return (
    <GbpLibrarySection
      type={section.type as GbpLibrarySectionType}
      props={section.props}
      page={ctx.page}
      telHref={ctx.call.telHref}
      style={section.style}
    />
  )
}

/**
 * What every GBP location page renders, whichever preset it uses: header, the
 * template's sections in order, footer. Everything per page comes from `page`, what all
 * pages share from `shared`, and the layout and look from `template`.
 * Reference: docs/reference/gbp-subdomain-pages.md ("Page anatomy",
 * "Admin configurators").
 */
export function GbpTemplate(props: Props) {
  const { page, shared, template } = props
  const ctx: Ctx = { ...props, call: { phone: page.contact.phone, telHref: gbpTelHref(page) } }

  return (
    <GbpShell page={page} shared={shared} template={template}>
      {template.sections
        .filter((section) => section.enabled)
        .map((section) => (
          <div key={section.id} data-gbp-section={section.type} className="contents">
            {renderSection(ctx, section)}
          </div>
        ))}
    </GbpShell>
  )
}

/**
 * The page's frame from its template: header, `<main>` with the children,
 * footer and the phone call bar. Also used by the pages under a GBP page that
 * keep its header and footer (the /get policy pages).
 */
export function GbpShell({ page, shared, template, children }: Omit<Props, 'reviews'> & { children: ReactNode }) {
  const call = { phone: page.contact.phone, telHref: gbpTelHref(page) }
  const homeHref = withTrailingSlash(gbpPath(page))
  return (
    <div className="flex flex-1 flex-col" style={themeVars(template.theme)}>
      {template.header.style === 'minimal' ? (
        <LandingHeader logo={shared.header.logo} showCallButton={template.header.showCallButton} homeHref={homeHref} {...call} />
      ) : (
        <GbpHeader {...call} content={shared.header} options={template.header} />
      )}
      <main className="flex-1">{children}</main>
      {template.footer.style === 'minimal' ? (
        <LandingFooter contact={page.contact} telHref={call.telHref} options={template.footer} homeHref={homeHref} />
      ) : (
        <GbpFooter contact={page.contact} telHref={call.telHref} content={shared.footer} logo={shared.header.logo} options={template.footer} />
      )}
      {template.footer.callBar && <StickyCallBar {...call} />}
    </div>
  )
}
