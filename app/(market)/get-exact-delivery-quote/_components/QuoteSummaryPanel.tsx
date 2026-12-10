'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Container, Lock } from 'lucide-react'
import { useCart } from '@/hooks/useCart'
import { useCartDelivery } from '@/hooks/useCartDelivery'
import { isOrderableLine } from '@/lib/cart'
import { CALL_FOR_RATES } from '@/lib/delivery'
import { withTrailingSlash } from '@/lib/trailingSlash'
import { ROUTES } from '@/config/routes'
import { cents } from '@/lib/orderAmounts'
import { formatMoney } from '@/lib/formatters'
import type { DeliveryQuoteContext } from '@/types/deliveryQuote'
import { DeliveryZipEditor } from './DeliveryZipEditor'
import { QuoteProceedButton } from './QuoteProceedButton'

/**
 * The card brands and wallets accepted, shown under the action.
 *
 * Empty until the artwork lands. The row renders nothing while it is, rather
 * than eight broken images — drop the files into `public/images/payment/` and
 * list them here to turn it on. Expected by the 2026-09-29 design: Discover,
 * Visa, Mastercard, American Express, Diners Club, US Wire Transfer, Apple Pay,
 * Google Pay.
 */
const PAYMENT_METHODS: { src: string; alt: string }[] = []

/**
 * What the visitor is being quoted on, beside the form.
 *
 * Two sources, in priority order. When there is a cart, the cart is the answer:
 * someone who came here from checkout is asking about everything in it, and a
 * summary showing one container of several would understate the order they are
 * about to be quoted for. When the cart is empty — arriving from a product
 * page's Save Quote, or from an ad — the server-resolved `quote` describes the
 * single container in the URL instead.
 *
 * That split is why this is a Client Component: the cart lives in localStorage,
 * which no server render can see. The page around it stays server-rendered, so
 * the copy that matters for search is still in the HTML.
 *
 * The cart hydrates from storage in an effect, so the first paint has no items
 * and falls through to the server's version. That is the same branch an empty
 * cart takes, which is what makes the flash harmless rather than wrong.
 *
 * Sticky from `lg` up: the reason someone tolerates a contact form is the
 * number beside it, and scrolling it away removes the reason.
 */

export function QuoteSummaryPanel({ quote }: { quote: DeliveryQuoteContext }) {
  const { cart } = useCart()
  const fromCart = cart.items.length > 0
  // A cart is priced whole, as the cart and checkout price it; the URL's one
  // container used to stand in for it, which a mixed cart has none of.
  const cartDelivery = useCartDelivery(cart.items, quote.zip ?? '')
  const pending = fromCart ? cartDelivery.delivery?.kind !== 'price' : quote.deliveryPending
  const rowLabel = (fromCart ? cartDelivery.delivery?.rowLabel : quote.deliveryRowLabel) ?? 'Estimated Delivery'
  const charge = !fromCart
    ? quote.deliveryCharge
    : !quote.zip
      ? null
      : cartDelivery.loading
        ? 'Calculating…'
        : cartDelivery.refusal
          ? cartDelivery.refusal
          : cartDelivery.delivery?.kind === 'price'
            ? formatMoney(cartDelivery.delivery.amount)
            : cartDelivery.delivery
              ? CALL_FOR_RATES
              : 'Calculated at checkout'

  const lines = fromCart
    ? cart.items.map((item) => ({
        key: item.id,
        title: item.name,
        image: item.image ?? null,
        quantity: item.quantity,
        value: formatMoney(item.price * item.quantity),
        // No catalogue product: the backend refuses the whole cart over it.
        unavailable: !isOrderableLine(item),
      }))
    : [
        {
          key: 'url',
          title: quote.productTitle,
          image: quote.productImage,
          quantity: quote.quantity,
          value: quote.subtotal ?? '',
          unavailable: false,
        },
      ]

  // The backend's amounts; the cart's own sum only stands in until they arrive.
  const { amounts } = cartDelivery
  const subtotal = fromCart ? formatMoney(amounts?.subTotal ?? cart.totalPrice) : quote.subtotal
  const salesTax = fromCart ? (amounts && amounts.tax > 0 ? formatMoney(amounts.tax) : null) : quote.salesTax
  const total = !fromCart
    ? quote.deliveryPending
      ? null
      : quote.total
    : amounts && !cartDelivery.monthly && cartDelivery.delivery?.kind === 'price'
      ? formatMoney(cents(amounts.total + cartDelivery.delivery.amount))
      : null

  return (
    <aside className="lg:sticky lg:top-6 lg:self-start">
      <div className="rounded-lg border border-theme-border bg-theme-bg p-5 shadow-sm sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="text-base font-bold text-theme-primary sm:text-lg">Your Quote Summary</h2>

        <ul className="mt-4 space-y-4">
          {lines.map((line) => (
            <li key={line.key} className="flex items-start gap-4">
              <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-md bg-theme-subtle dark:bg-neutral-800">
                {line.image ? (
                  <Image
                    src={line.image}
                    alt={line.title}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <Container
                    className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 text-theme-muted"
                    aria-hidden
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-snug text-theme-dark dark:text-white">
                  {line.title}
                </p>
                {line.quantity > 1 && (
                  <p className="mt-0.5 text-xs text-theme-muted">Qty {line.quantity}</p>
                )}
                {line.unavailable && (
                  <p className="mt-0.5 text-xs font-semibold text-theme-primary dark:text-red-400">
                    No longer available —{' '}
                    <Link href={withTrailingSlash(ROUTES.CART)} className="underline underline-offset-2">
                      remove it from your cart
                    </Link>
                  </p>
                )}
              </div>

              {line.value && (
                <p className="shrink-0 text-sm font-semibold tabular-nums text-theme-dark dark:text-white">
                  {line.value}
                </p>
              )}
            </li>
          ))}
        </ul>

        <div className="mt-5 border-t border-theme-border pt-4 dark:border-neutral-800">
          {subtotal && (
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span className="font-semibold text-theme-mid dark:text-neutral-300">
                Subtotal
                {fromCart && (
                  <span className="ml-1 font-normal text-theme-muted">
                    ({cart.totalItems} item{cart.totalItems === 1 ? '' : 's'})
                  </span>
                )}
              </span>
              <span className="font-semibold tabular-nums text-theme-dark dark:text-white">
                {subtotal}
              </span>
            </div>
          )}

          {/* Edit sits with the destination it edits, not with the price above
              it — the ZIP is the only part of this panel a visitor can change
              from here, and putting the control anywhere else invites them to
              click it expecting to change the container. */}
          <div className="mt-1 flex justify-end">
            <DeliveryZipEditor handle={quote.handle} zip={quote.zip} quantity={quote.quantity} />
          </div>

          <div className="mt-2 flex items-start justify-between gap-4 text-sm">
            <span className="shrink-0 font-semibold text-theme-mid dark:text-neutral-300">
              Delivery to{' '}
              <span className="text-theme-primary" aria-hidden>
                *
              </span>
              <span className="sr-only">(required)</span>
            </span>
            <span className="text-right font-semibold text-[#0F6FBF] dark:text-sky-400">
              {quote.deliveryLabel ?? 'Not set yet'}
            </span>
          </div>

          {/* Shown while the destination is unset, not only after a rejected
              submit: the ZIP is set in the dialog above rather than in the form,
              so nothing else tells the visitor why they cannot continue. */}
          {!quote.zip && (
            <p className="mt-1.5 text-right text-xs font-medium text-theme-primary dark:text-red-300">
              Required before you can continue to the next step.
            </p>
          )}

          <div className="mt-4 flex items-start justify-between gap-4 border-t border-theme-border pt-4 text-sm dark:border-neutral-800">
            <span className="shrink-0 font-semibold text-theme-mid dark:text-neutral-300">
              {rowLabel}
            </span>
            <span
              className={
                pending
                  ? 'text-right text-xs leading-relaxed text-theme-muted'
                  : 'text-right font-semibold tabular-nums text-theme-dark dark:text-white'
              }
            >
              {charge ?? 'Add a ZIP code to see this'}
            </span>
          </div>

          {/* Left out rather than shown as $0.00 when the backend quotes no tax
              for the destination — see DeliveryQuoteContext.salesTax. */}
          {salesTax && (
            <div className="mt-4 flex items-start justify-between gap-4 border-t border-theme-border pt-4 text-sm dark:border-neutral-800">
              <span className="shrink-0 font-semibold text-theme-mid dark:text-neutral-300">
                Sales Tax
              </span>
              <span className="text-right font-semibold tabular-nums text-theme-dark dark:text-white">
                {salesTax}
              </span>
            </div>
          )}

          {/* Only with a delivery price in it, and never for monthly lines. */}
          {total && (
            <div className="mt-4 flex items-end justify-between gap-4 border-t border-theme-border pt-4 dark:border-neutral-800">
              <span className="text-lg font-bold text-theme-dark dark:text-white">Total</span>
              <span className="text-2xl font-bold leading-none tabular-nums tracking-tight text-theme-primary">
                {total}
              </span>
            </div>
          )}
        </div>

        {/* The only way forward on this page — the form's own submit button was
            removed when this arrived, so the action sits beside the total it
            commits to. */}
        <QuoteProceedButton />

        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-theme-muted">
          <Lock className="h-3 w-3" aria-hidden />
          Your information is secure and will never be shared.
        </p>

        {PAYMENT_METHODS.length > 0 && (
          <ul className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {PAYMENT_METHODS.map((method) => (
              <li key={method.src}>
                <Image src={method.src} alt={method.alt} width={38} height={24} className="h-6 w-auto" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}
