'use client'

import { useMemo, useRef, useState } from 'react'
import { ProductImageGallery } from '@/components/product/ProductImageGallery'
import { Stars } from '@/components/product/Stars'
import { GOOGLE_REVIEWS_URL, GOOGLE_REVIEW_STATS } from '@/config/reviews'
import { useAddContainerToCart } from '@/hooks/useAddContainerToCart'
import { useConfiguratorProducts, type ConfiguratorData } from '@/hooks/useConfiguratorProducts'
import { DEFAULT_LOCATION } from '@/lib/constants'
import { formatMoney } from '@/lib/formatters'
import { CONTACT_NUMBER, telHref } from '@/lib/helpers'
import {
  productsByLastGroup,
  resolveSelection,
  startingPrice,
  type ConfiguratorGroup,
  type ConfiguratorPaymentType,
  type ConfiguratorSelection,
} from '@/lib/configurator'
import { ConfiguratorOptionGroup, type OptionStyle } from './ConfiguratorOptionGroup'
import { ConfiguratorZipBox } from './ConfiguratorZipBox'
import type { ShippingContainerHit } from '@/types/product'

export type ConfiguratorSetup = {
  paymentType: ConfiguratorPaymentType
  /** Spec groups, then the term group last. */
  groups: readonly ConfiguratorGroup[]
  defaults: Readonly<ConfiguratorSelection>
  leadTerm: string
  fallbackRating: number
  maxQuantity: number
}

type Props = {
  setup: ConfiguratorSetup
  /** The generic listing's products, rendered on the server. Null if that failed. */
  initial: ConfiguratorData | null
  /** The option buttons' look: the Figma design's (default) or the product page's. */
  optionStyle?: OptionStyle
}

const ORDER_LABEL: Record<ConfiguratorPaymentType, string> = { rto: 'Rent-to-Own', rental: 'Rental', buy: 'Purchase' }

/**
 * The container configurator: the visitor's depot, a spec and a term → one
 * product, priced, and into the cart. Carried over from the WordPress plugin's
 * block on the rent-to-own page; built from props so rentals or purchases can
 * use it later.
 *
 * Spec: docs/reference/shipping-container-configurator-to-cart-component.md
 */
export function ContainerConfigurator({ setup, initial, optionStyle = 'figma' }: Props) {
  const { groups, defaults, leadTerm, maxQuantity, paymentType } = setup
  const specGroups = groups.slice(0, -1)
  const termGroup = groups[groups.length - 1]

  const { location, products, loading, failed, retry } = useConfiguratorProducts(paymentType, initial)
  const { addContainerToCart } = useAddContainerToCart()

  const [wanted, setWanted] = useState<ConfiguratorSelection>(defaults)
  const [quantity, setQuantity] = useState(1)
  const [adding, setAdding] = useState(false)
  const zipRef = useRef<HTMLInputElement>(null)

  const { selection, available } = useMemo(() => resolveSelection(products, groups, wanted), [products, groups, wanted])
  const byTerm = useMemo(
    () => (selection ? productsByLastGroup(products, groups, selection) : new Map()),
    [products, groups, selection],
  )
  const selected = selection ? (byTerm.get(selection[termGroup.key]) ?? null) : null
  const leadPrice = startingPrice(byTerm, leadTerm)

  const ready = !loading && !failed && selected !== null
  // The generic listings have no depot behind them; the cart refuses them.
  const needsZip = !location || location === DEFAULT_LOCATION || selected?.location === DEFAULT_LOCATION
  const total = selected ? selected.price * quantity : null

  function pick(key: string, value: string) {
    // From the resolved selection, so a choice the cascade moved stays moved.
    setWanted({ ...(selection ?? wanted), [key]: value })
  }

  function setQty(next: number) {
    setQuantity(Math.min(maxQuantity, Math.max(1, Math.floor(next) || 1)))
  }

  /**
   * The catalogue product behind the choice, as every other add-to-cart
   * stores it (`rawHit`). The configurator's own list is trimmed for the page,
   * and a line without it can't be priced or ordered: from 2026-10-28 every
   * container added here left checkout on "Checking delivery…", later on
   * "needs to be added again" (found 2026-12-10). If the lookup fails the line
   * is added anyway; CartContext rebuilds it by SKU on the next page load.
   */
  async function catalogueProduct(id: string): Promise<ShippingContainerHit | undefined> {
    try {
      const res = await fetch(`/api/products/by-ids?ids=${encodeURIComponent(id)}`)
      if (!res.ok) return undefined
      const { products = [] } = (await res.json()) as { products?: ShippingContainerHit[] }
      return products.find((product) => String(product.objectID) === id)
    } catch {
      return undefined
    }
  }

  async function addToCart() {
    if (!selected || !selection || needsZip || adding) return
    const size = specGroups.find((g) => g.key === 'size')?.options.find((o) => o.value === selection.size)?.label
    setAdding(true)
    const rawHit = await catalogueProduct(selected.id)
    setAdding(false)
    addContainerToCart({
      id: selected.id,
      name: selected.title,
      price: selected.price,
      quantity,
      sku: selected.sku || undefined,
      size: size ?? selected.sizeLabel,
      condition: selected.conditionLabel,
      orderType: `${ORDER_LABEL[paymentType]} · ${selection[termGroup.key]} Months`,
      image: selected.images[0],
      isContainer: true,
      location: selected.location,
      rawHit,
    })
  }

  const stem = selection ? `${selection.condition}_${selection.size}_${selection.grade}` : 'none'
  // Nothing stocked at this depot (rather than still loading, or failed).
  const empty = !loading && !failed && selection === null

  const LINK = 'font-semibold text-theme-primary underline underline-offset-2 dark:text-red-400'

  return (
    <div aria-busy={loading} className="grid grid-cols-1 items-start gap-x-10 gap-y-6 lg:grid-cols-2">
      {/* Gallery. Keyed on the spec so it starts from the first slide when the
          container changes, and not on a term change (same photographs). */}
      <div className={`min-w-0 ${loading ? 'opacity-60' : ''}`}>
        {selected ? (
          <ProductImageGallery key={stem} images={selected.images} video={selected.video} title={selected.title} lcp={false} />
        ) : (
          <div className="aspect-4/3 animate-pulse rounded-md bg-neutral-200 dark:bg-neutral-800" />
        )}
      </div>

      {/* The panel (2026 design): price and rating, ZIP, the product, its options, total. */}
      <div className="min-w-0 rounded-[3px] border border-neutral-200 bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.12)] sm:p-5 dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="text-lg font-bold text-theme-primary dark:text-red-400">
            Starts at <span className={loading ? 'opacity-60' : ''}>{leadPrice !== null ? `${formatMoney(leadPrice)}/mo` : '—'}</span>
          </p>
          <a
            href={GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[13px] font-semibold text-theme-dark hover:underline dark:text-neutral-200"
          >
            <Stars count={Math.round(GOOGLE_REVIEW_STATS.rating)} className="h-3.5 w-3.5" />
            {GOOGLE_REVIEW_STATS.rating.toFixed(1)} on Google
            <span className="sr-only"> (out of 5; opens Google reviews in a new tab)</span>
          </a>
        </div>

        <div className="mt-2">
          <ConfiguratorZipBox inputRef={zipRef} compact submitLabel="Get My Pricing" disabled={loading && products.length === 0} busy={loading} />
          {failed && (
            <p role="alert" className="mt-2 text-sm text-theme-dark dark:text-neutral-200">
              We couldn&apos;t load prices for this location.{' '}
              <button type="button" onClick={retry} className={LINK}>
                Try again
              </button>{' '}
              or call{' '}
              <a href={telHref(CONTACT_NUMBER)} className={LINK}>
                {CONTACT_NUMBER}
              </a>
              .
            </p>
          )}
          {empty && (
            <p role="status" className="mt-2 text-sm text-theme-dark dark:text-neutral-200">
              {ORDER_LABEL[paymentType]} isn&apos;t available at this location yet. Call{' '}
              <a href={telHref(CONTACT_NUMBER)} className={LINK}>
                {CONTACT_NUMBER}
              </a>
              .
            </p>
          )}
        </div>

        <h2 id="rto-configurator-title" className="mt-4 text-lg font-bold leading-snug text-theme-dark sm:text-xl dark:text-white">
          {selected?.title ?? `${ORDER_LABEL[paymentType]} Shipping Container`}
        </h2>

        <div className="mt-3 space-y-3">
          {groups.map((group) => {
            const isTerm = group.key === termGroup.key
            return (
              <ConfiguratorOptionGroup
                key={group.key}
                name={`rto-${group.key}`}
                legend={group.label}
                options={
                  isTerm
                    ? group.options.map((option) => {
                        const product = byTerm.get(option.value)
                        return { ...option, detail: product ? formatMoney(product.price) : '—' }
                      })
                    : group.options
                }
                value={selection?.[group.key] ?? null}
                available={available[group.key] ?? new Set()}
                onChange={(value) => pick(group.key, value)}
                disabled={loading}
                look={optionStyle}
                className={isTerm ? 'grid-cols-4 gap-2 sm:gap-3' : group.options.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}
              />
            )
          })}
        </div>

        <div className="mt-5 bg-neutral-100 px-3 py-3 sm:px-4 dark:bg-neutral-800/60">
          <div className="flex items-center justify-between gap-3 border-b border-neutral-400 pb-2 text-[13px] text-theme-dark dark:border-neutral-600 dark:text-neutral-300">
            <span>Sales Tax</span>
            <span className="italic">Calculated at Checkout</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2.5">
            <span className="text-base font-bold text-theme-dark dark:text-white">Total</span>
            {needsZip && ready && (
              <button
                type="button"
                onClick={() => zipRef.current?.focus()}
                className="order-3 w-full text-center text-sm font-semibold text-theme-primary underline underline-offset-2 sm:order-0 sm:w-auto dark:text-red-400"
              >
                Please enter zip/postal code first
              </button>
            )}
            <span aria-live="polite" className="text-base font-bold text-theme-dark dark:text-white">
              {total !== null ? formatMoney(total) : '—'}
              {total !== null && <span className="sr-only"> per month</span>}
            </span>
          </div>
          <div className="mt-2.5 flex gap-3 sm:gap-8">
            <label htmlFor="rto-quantity" className="sr-only">
              Quantity
            </label>
            <input
              id="rto-quantity"
              type="number"
              inputMode="numeric"
              min={1}
              max={maxQuantity}
              step={1}
              value={quantity}
              disabled={!ready}
              onChange={(e) => setQty(Number(e.target.value))}
              className="h-10 w-16 shrink-0 rounded-md border border-neutral-200 bg-white px-3 text-sm text-theme-dark disabled:opacity-60 dark:border-neutral-600 dark:bg-neutral-900 dark:text-white"
            />
            <button
              type="button"
              onClick={addToCart}
              disabled={!ready || needsZip || adding}
              className="h-10 flex-1 rounded-[2px] bg-theme-primary px-3 text-sm font-semibold text-white transition-colors hover:bg-theme-primary-dark
                         focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary
                         disabled:cursor-not-allowed disabled:bg-theme-primary/30 dark:disabled:bg-neutral-700 dark:disabled:text-neutral-400"
            >
              {adding ? 'Adding…' : 'Add to Cart'}
            </button>
          </div>
        </div>

        <p className="mt-2.5 text-center text-sm text-theme-dark dark:text-neutral-200">
          Want A Better Price? Call{' '}
          <a href={telHref(CONTACT_NUMBER)} className="underline underline-offset-2 hover:text-theme-primary">
            {CONTACT_NUMBER}
          </a>
        </p>
      </div>
    </div>
  )
}
