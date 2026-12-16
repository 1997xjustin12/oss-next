import type { CSSProperties } from 'react'
import Link from 'next/link'
import { RtoSteps } from '@/components/rentToOwn/RtoSteps'
import type { ForSaleHowToBuyProps } from '@/types/forSalePage'

type Props = { section: ForSaleHowToBuyProps }

/**
 * "How To Buy Shipping Containers In 4 Easy Steps" (2026 redesign,
 * docs/reference/shipping-containers-for-sale-page.md §4.6): the rental
 * page's numbered steps (RtoSteps), and a button under them, centred, to the
 * delivery guide. Everything from Admin → For-Sale Page.
 */
export function ForSaleHowToBuy({ section }: Props) {
  const { cta } = section
  const vars = { '--htb-button': section.buttonColor, '--htb-button-text': section.buttonTextColor } as CSSProperties
  const button =
    'inline-flex min-h-12 items-center justify-center gap-2 bg-(--htb-button) px-6 py-2.5 text-center text-base font-bold text-(--htb-button-text) sm:px-8 sm:text-lg ' +
    'transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--htb-button)'
  const label = (
    <>
      {cta.label}
      <span aria-hidden>→</span>
    </>
  )

  return (
    <RtoSteps process={section} headingId="for-sale-how-to-buy">
      {cta.label && (
        <div style={vars} className="mt-10 flex justify-center sm:mt-12">
          {cta.href.startsWith('tel:') ? (
            <a href={cta.href} className={button}>
              {label}
            </a>
          ) : (
            <Link href={cta.href} className={button}>
              {label}
            </Link>
          )}
        </div>
      )}
    </RtoSteps>
  )
}
