import { ContainerConfigurator } from '@/components/rentToOwn/ContainerConfigurator'
import { RENTAL_CONFIGURATOR } from '@/lib/data/rentalContent'
import type { ConfiguratorData } from '@/hooks/useConfiguratorProducts'
import type { RtoOptionStyle } from '@/types/rtoPage'

type Props = {
  /** The generic listing's rental products; null if the search failed. */
  initial: ConfiguratorData | null
  /** The option buttons' look (Admin → Rental Page). */
  optionStyle?: RtoOptionStyle
}

/**
 * Pick a rental container and add it to the cart: the rent-to-own page's
 * configurator on rental products (docs/reference/shipping-container-rental-page.md
 * §4.4). The server renders it with the generic listing's prices, so a first
 * visit shows prices with no fetch; it moves to the visitor's depot once it
 * knows it.
 */
export function RentalConfigurator({ initial, optionStyle = 'figma' }: Props) {
  return (
    <section
      id="rental-configurator"
      aria-label="Choose your rental container"
      className="scroll-mt-24 bg-white px-[5%] py-10 sm:py-12 dark:bg-neutral-950"
    >
      <ContainerConfigurator setup={RENTAL_CONFIGURATOR} initial={initial} optionStyle={optionStyle} />
    </section>
  )
}
