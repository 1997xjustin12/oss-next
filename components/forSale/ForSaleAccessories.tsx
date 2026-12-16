import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AccentText } from '@/components/shared/AccentText'
import { ROUTES } from '@/config/routes'
import { formatMoney } from '@/lib/formatters'
import { getFeaturedAccessories, type AccessoryCard } from '@/services/accessoryCatalog.service'
import type { ForSaleAccessoriesProps } from '@/types/forSalePage'

type Props = { section: ForSaleAccessoriesProps }

/**
 * "Popular Accessories Customers Also Buy" (2026 redesign,
 * docs/reference/shipping-containers-for-sale-page.md §4.11): up to four
 * products from the catalogue's accessories, picked in Admin → For-Sale Page,
 * each a card (photo, title, live price, "View Product") linking to its
 * product page; a button to every accessory under them.
 *
 * The products are read by id when the page is built (cached, tag
 * `products`), so a price change shows without a publish. None picked, or none
 * of the picked still listed: the first four the Added to Cart dialog offers.
 */
export async function ForSaleAccessories({ section }: Props) {
  const products = await getFeaturedAccessories(section.products)
  const vars = {
    '--ac-heading': section.headingColor,
    '--ac-accent': section.accentColor,
    '--ac-bg': section.background,
    '--ac-button': section.buttonColor,
    '--ac-button-text': section.buttonTextColor,
  } as CSSProperties
  const button =
    'inline-flex items-center justify-center gap-2 bg-(--ac-button) text-center font-semibold text-(--ac-button-text) transition-opacity hover:opacity-90'

  return (
    <section aria-labelledby="for-sale-accessories" style={vars} className="bg-(--ac-bg) px-[5%] py-12 sm:py-14 dark:bg-neutral-900">
      <h2 id="for-sale-accessories" className="text-center text-2xl font-bold text-(--ac-heading) sm:text-[32px] dark:text-white">
        <AccentText text={section.heading} accentClassName="text-(--ac-accent) dark:text-red-400" />
      </h2>

      {products.length > 0 && (
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {products.map((product) => (
            <li key={product.id} className="flex">
              <Card product={product} buttonLabel={section.productButtonLabel} button={button} />
            </li>
          ))}
        </ul>
      )}

      {section.cta.label && (
        <p className="mt-10 text-center">
          <Link
            href={section.cta.href}
            className={`${button} min-h-12 px-8 py-2.5 text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ac-button) sm:text-xl`}
          >
            {section.cta.label} <span aria-hidden>→</span>
          </Link>
        </p>
      )}
    </section>
  )
}

/** One product: the whole card is the link (its title its name); the button is drawn inside it. */
function Card({ product, buttonLabel, button }: { product: AccessoryCard; buttonLabel: string; button: string }) {
  return (
    <Link
      href={ROUTES.PRODUCT(product.handle)}
      className="group flex w-full flex-col rounded-md border-2 border-transparent bg-white p-3 shadow-[0_2px_6px_rgba(0,0,0,0.18)] transition-colors
                 hover:border-(--ac-button) focus-visible:border-(--ac-button) focus-visible:outline-none sm:p-4 dark:bg-neutral-800"
    >
      <div className="relative flex aspect-4/3 items-center justify-center overflow-hidden">
        {product.image && (
          <Image
            src={product.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 22vw, 45vw"
            className="object-contain transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </div>
      <h3 className="mt-3 line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-theme-dark dark:text-white">{product.title}</h3>
      <p className="mt-2 text-xl font-medium text-theme-dark sm:text-2xl dark:text-white">
        {product.price > 0 ? formatMoney(product.price) : <span className="text-base font-semibold text-(--ac-button) dark:text-red-400">Call for pricing</span>}
      </p>
      {buttonLabel && <span className={`${button} mt-3 min-h-10 px-3 py-2 text-sm sm:text-base`}>{buttonLabel}</span>}
    </Link>
  )
}
