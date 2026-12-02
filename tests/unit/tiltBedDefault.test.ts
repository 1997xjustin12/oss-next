// Tilt bed is the default delivery method on every page (2026-12-02): shown
// whenever the backend prices it, even when flat bed is cheaper; the cheapest
// priced method only when tilt bed has no published rate. Figures are the
// backend's for the Newark depot that day.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { defaultDeliveryOption, displayedDeliveryOption } from '@/lib/delivery'
import { defaultQuotedMethod } from '@/lib/shippingQuote'
import type { DeliveryRateOption, DeliveryRates } from '@/types/delivery'
import type { ShippingOption, ShippingQuote } from '@/types/order'

const opt = (key: string, rate: number | null, extra: Partial<DeliveryRateOption> = {}): DeliveryRateOption => ({
  key,
  label: key,
  rate,
  rate_formatted: '',
  available: rate !== null,
  call_for_rate: rate === null,
  rate_per_mile: null,
  min_rate: null,
  plan_rate: null,
  ...extra,
})
const rates = (options: DeliveryRateOption[]) => ({ options }) as DeliveryRates

describe('product page, quote page, cart estimate (defaultDeliveryOption)', () => {
  it('shows tilt bed even when flat bed is cheaper', () => {
    const shown = defaultDeliveryOption(rates([opt('tilt_bed', 900), opt('flat_bed', 800), opt('pickup', 0)]))
    assert.equal(shown?.key, 'tilt_bed')
    assert.equal(shown?.rate, 900)
  })

  it('falls back to the cheapest priced method when tilt bed is withheld ("call for a quote")', () => {
    const shown = defaultDeliveryOption(rates([opt('tilt_bed', null), opt('flat_bed', 800), opt('pickup', 0)]))
    assert.equal(shown?.key, 'flat_bed')
  })

  it('never offers pickup as the delivery', () => {
    assert.equal(defaultDeliveryOption(rates([opt('tilt_bed', null), opt('pickup', 0)])), null)
  })

  it('a rental or rent-to-own line leads with tilt bed’s plan rate too', () => {
    const shown = displayedDeliveryOption(
      rates([opt('flat_bed', null, { plan_rate: 800 }), opt('tilt_bed', null, { plan_rate: 900 })]),
    )
    assert.equal(shown?.key, 'tilt_bed')
    assert.equal(shown?.rate, 900)
  })
})

const ship = (id: string, cost: number, available = true): ShippingOption =>
  ({ id, label: id, cost, available, trucks: 1 }) as unknown as ShippingOption
const quote = (options: ShippingOption[]) => ({ options }) as unknown as ShippingQuote

describe('cart and checkout (defaultQuotedMethod)', () => {
  it('pre-select tilt bed even when flat bed is cheaper', () => {
    assert.equal(defaultQuotedMethod(quote([ship('tilt_bed', 1120), ship('flat_bed', 800), ship('pickup', 0)]))?.id, 'tilt_bed')
  })

  it('pre-select the cheapest that delivers when tilt bed is not offered', () => {
    const q = quote([ship('tilt_bed', 1120, false), ship('flat_bed', 800), ship('pickup', 0), ship('additional', 0)])
    assert.equal(defaultQuotedMethod(q)?.id, 'flat_bed')
  })

  it('nothing to pre-select when nothing delivers', () => {
    assert.equal(defaultQuotedMethod(quote([ship('pickup', 0), ship('additional', 0)])), null)
  })
})
