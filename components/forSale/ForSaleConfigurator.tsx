import { ContainerConfigurator } from '@/components/rentToOwn/ContainerConfigurator'
import { FOR_SALE_CONFIGURATOR } from '@/lib/data/forSaleContent'
import type { ConfiguratorData } from '@/hooks/useConfiguratorProducts'
import type { RtoOptionStyle } from '@/types/rtoPage'

type Props = {
  /** The generic listing's purchase products; null if the search failed. */
  initial: ConfiguratorData | null
  /** The option buttons' look (Admin → For-Sale Page). */
  optionStyle?: RtoOptionStyle
}

/**
 * Pick a container to buy and add it to the cart: the rent-to-own page's
 * configurator on purchase products, without a term
 * (docs/reference/shipping-containers-for-sale-page.md §4.4). The server
 * renders it with the generic listing's prices, so a first visit shows prices
 * with no fetch; it moves to the visitor's depot once it knows it.
 */
export function ForSaleConfigurator({ initial, optionStyle = 'figma' }: Props) {
  return (
    <section
      id="for-sale-configurator"
      aria-label="Choose your container"
      className="scroll-mt-24 bg-white px-[5%] py-10 sm:py-12 dark:bg-neutral-950"
    >
      <ContainerConfigurator setup={FOR_SALE_CONFIGURATOR} initial={initial} optionStyle={optionStyle} />
    </section>
  )
}
