import { HomeReviews } from '@/components/shared/HomeReviews'
import { HowItWorks } from '@/components/shared/HowItWorks'
import { OnsiteDifference } from '@/components/shared/OnsiteDifference'
import { ClosingQuote } from './landing/ClosingQuote'
import { LandingContainerCards } from './landing/LandingContainerCards'
import { LandingHero } from './landing/LandingHero'
import { fillPlaceholders } from './GbpLibrarySection'
import type { Review } from '@/config/reviews'
import type { GbpLibraryProps, GbpPage } from '@/types/gbp'

/** The library sections the Landing (paid ads) preset is made of (types/gbp.ts). */
export const LANDING_SECTION_TYPES = ['landingHero', 'containerCards', 'onsiteDifference', 'howItWorks', 'reviewsSlider', 'closingQuote'] as const
export type GbpLandingSectionType = (typeof LANDING_SECTION_TYPES)[number]

export function isLandingSectionType(type: string): type is GbpLandingSectionType {
  return (LANDING_SECTION_TYPES as readonly string[]).includes(type)
}

type Props<T extends GbpLandingSectionType> = {
  /** The section's id: its form fields' ids start with it. */
  id: string
  type: T
  props: GbpLibraryProps[T]
  page: GbpPage
  telHref: string
  reviews: Review[]
}

/**
 * One Landing section, with `{city}`, `{state}` and `{phone}` filled in for
 * the page. The homepage's own sections (On-Site Difference, How It Works, the
 * review slider) are reused with this section's words; nothing in them links
 * out (the review slider is unlinked, How It Works has no button).
 */
export function GbpLandingSection<T extends GbpLandingSectionType>({ id, type, props, page, telHref, reviews }: Props<T>) {
  const fill = (text: string) => fillPlaceholders(text, page)
  const phone = page.contact.phone

  switch (type) {
    case 'landingHero': {
      const p = props as GbpLibraryProps['landingHero']
      return (
        <LandingHero
          formId={id}
          badge={fill(p.badge)}
          heading={fill(p.heading)}
          subheading={fill(p.subheading)}
          bullets={p.bullets.map(fill)}
          stats={p.stats.map((stat) => ({ figure: stat.figure, label: fill(stat.label) }))}
          formHeading={fill(p.formHeading)}
          background={p.background}
        />
      )
    }
    case 'containerCards': {
      const p = props as GbpLibraryProps['containerCards']
      return <LandingContainerCards heading={fill(p.heading)} body={fill(p.body)} buttonLabel={fill(p.buttonLabel)} />
    }
    case 'onsiteDifference': {
      const p = props as GbpLibraryProps['onsiteDifference']
      return (
        <OnsiteDifference
          heading={fill(p.heading)}
          body={fill(p.body)}
          points={p.points.map((point) => ({ title: fill(point.title), desc: fill(point.desc) }))}
          image={{ src: p.image.src, alt: p.image.alt }}
          button={fill(p.buttonLabel)}
          buttonHref={telHref}
        />
      )
    }
    case 'howItWorks': {
      const p = props as GbpLibraryProps['howItWorks']
      if (p.steps.length === 0) return null
      return (
        <HowItWorks
          eyebrow={fill(p.eyebrow)}
          heading={fill(p.heading)}
          subtitle={fill(p.subtitle)}
          steps={p.steps.map((step) => ({ title: fill(step.title), desc: fill(step.desc) }))}
          button={{ label: '', href: '' }}
        />
      )
    }
    case 'reviewsSlider': {
      const p = props as GbpLibraryProps['reviewsSlider']
      return <HomeReviews heading={fill(p.heading)} reviews={reviews} linked={false} />
    }
    case 'closingQuote': {
      const p = props as GbpLibraryProps['closingQuote']
      return (
        <ClosingQuote
          formId={id}
          heading={fill(p.heading)}
          points={p.points.map(fill)}
          callText={fill(p.callText)}
          formHeading={fill(p.formHeading)}
          phone={phone}
          telHref={telHref}
        />
      )
    }
    default:
      return null
  }
}
