import type { CSSProperties } from 'react'
import { RtoApplicationPanel } from '@/components/rentToOwn/RtoApplicationPanel'
import { AccentText } from '@/components/shared/AccentText'
import { ForSaleQuoteFormPlaceholder } from './ForSaleQuoteFormPlaceholder'
import type { ForSaleQuoteProps } from '@/types/forSalePage'

type Props = { section: ForSaleQuoteProps }

/**
 * "Get A Free Container Quote" (2026 redesign,
 * docs/reference/shipping-containers-for-sale-page.md §4.7): a centred
 * heading, then the rental page's dark panel (RtoApplicationPanel) with the
 * form on the left and the words on the right (words first on a phone).
 * The form is a placeholder until its Zoho form is given (§4.0.2).
 */
export function ForSaleQuote({ section }: Props) {
  const { title, titleColor, accentColor, ...panel } = section
  const vars = { '--q-title': titleColor, '--q-accent': accentColor } as CSSProperties

  return (
    <section
      id="for-sale-quote"
      aria-labelledby="for-sale-quote-title"
      style={vars}
      className="scroll-mt-24 bg-white px-[5%] py-10 sm:py-12 dark:bg-neutral-950"
    >
      <h2 id="for-sale-quote-title" className="mb-6 text-center text-2xl font-bold text-(--q-title) sm:mb-8 sm:text-[32px] dark:text-white">
        <AccentText text={title} accentClassName="text-(--q-accent) dark:text-red-400" />
      </h2>
      <RtoApplicationPanel {...panel} headingId="for-sale-quote-panel" large>
        <ForSaleQuoteFormPlaceholder />
      </RtoApplicationPanel>
    </section>
  )
}
