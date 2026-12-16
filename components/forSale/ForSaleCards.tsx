import type { CSSProperties, ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AccentText } from '@/components/shared/AccentText'
import type { ForSaleCard, ForSaleCardsProps } from '@/types/forSalePage'

type Props = {
  section: ForSaleCardsProps
  /** The heading's id (unique on the page). */
  headingId: string
}

/**
 * The for-sale page's card sections (2026 redesign,
 * docs/reference/shipping-containers-for-sale-page.md): "Compare Container
 * Conditions" (§4.9, white cards on a grey band) and "Explore Container
 * Types" (§4.10, grey cards on white). The heading on white, then the band of
 * cards (photo, title, text) and a link under them.
 *
 * A card with a link is one link, the whole card (title as its name); a card
 * without one is plain. A card with no photo picked shows a grey box the
 * photo's size, so the cards still line up. Side by side from 768 px,
 * stacked on a phone. Everything from Admin → For-Sale Page.
 */
export function ForSaleCards({ section, headingId }: Props) {
  const vars = {
    '--cd-heading': section.headingColor,
    '--cd-accent': section.accentColor,
    '--cd-bg': section.background,
    '--cd-card': section.cardColor,
  } as CSSProperties
  const { readMore } = section
  // A white band joins the white heading above it (§4.10): no second gap between them.
  const joined = section.background.toUpperCase() === '#FFFFFF'

  return (
    <section aria-labelledby={headingId} style={vars} className="dark:bg-neutral-950">
      <h2
        id={headingId}
        className="bg-white px-[5%] py-8 text-center text-2xl font-bold text-(--cd-heading) sm:py-10 sm:text-[32px] dark:bg-neutral-950 dark:text-white"
      >
        <AccentText text={section.heading} accentClassName="text-(--cd-accent) dark:text-red-400" />
      </h2>
      <div className={`bg-(--cd-bg) px-[5%] py-10 sm:py-12 dark:bg-neutral-900 ${joined ? 'pt-0 sm:pt-0' : ''}`}>
        <ul className="grid gap-6 md:grid-cols-(--cd-cols) md:gap-4 lg:gap-8 xl:gap-14" style={{ '--cd-cols': `repeat(${section.cards.length}, minmax(0, 1fr))` } as CSSProperties}>
          {section.cards.map((card, i) => (
            <li key={`${card.title}-${i}`} className="flex">
              <Card card={card} />
            </li>
          ))}
        </ul>
        {readMore.label && (
          <p className="mt-8 text-center sm:mt-10">
            <Link
              href={readMore.href}
              className="text-base font-bold text-(--cd-accent) underline underline-offset-2 hover:opacity-80 sm:text-lg dark:text-red-400"
            >
              {readMore.label} <span aria-hidden>→</span>
            </Link>
          </p>
        )}
      </div>
    </section>
  )
}

function Card({ card }: { card: ForSaleCard }) {
  const body: ReactNode = (
    <>
      <div className="relative aspect-3/2 w-full overflow-hidden bg-neutral-200 dark:bg-neutral-700">
        {card.image && (
          <Image
            src={card.image.src}
            alt={card.image.alt}
            fill
            sizes="(min-width: 768px) 30vw, 90vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}
      </div>
      <h3 className="mt-6 text-xl font-bold md:mt-4 lg:mt-6 text-black dark:text-white">{card.title}</h3>
      {card.body && <p className="mt-1 text-[15px] font-light leading-snug text-theme-dark dark:text-neutral-300">{card.body}</p>}
    </>
  )
  const box = 'flex w-full flex-col rounded-[3px] bg-(--cd-card) p-6 pb-10 md:p-4 md:pb-8 lg:p-8 lg:pb-14 dark:bg-neutral-800'

  if (!card.href) return <article className={box}>{body}</article>
  return (
    <Link
      href={card.href}
      className={`group ${box} transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--cd-accent)`}
    >
      {body}
    </Link>
  )
}
