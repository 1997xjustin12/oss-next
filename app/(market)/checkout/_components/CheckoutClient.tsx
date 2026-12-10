'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { HoverPrefetchLink as Link } from '@/components/shared/HoverPrefetchLink';
import { PlpLink } from '@/components/shared/PlpLink';
import Image from 'next/image';
import {
  Info,
  Package,
  Minus,
  Plus,
  Trash2,
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertCircle,
  ShoppingCart,
  Loader2,
  PhoneCall,
} from 'lucide-react';
import { SITE } from '@/config/site';
import { useZipPlace } from '@/hooks/useZipPlace';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { usePriceRefresh } from '@/hooks/usePriceRefresh';
import { cartItemsToLineItems, isOrderableLine } from '@/lib/cart';
import { getGuestLead, streetLineFromAddress } from '@/lib/guestCapture';
import { CALL_FOR_RATES, deliveryDisplay } from '@/lib/delivery';
import { countryForZip } from '@/lib/deliveryQuestion';
import { readVisitorZip } from '@/lib/visitorZip';
import { ROUTES } from '@/config/routes'
import { formatMoney } from '@/lib/formatters';
import {
  DEFAULT_SHIPPING_METHOD,
  availableShippingOptions,
  callForQuoteOptions,
  callForQuoteReason,
  completeZip,
  deliveryPriceLabel,
  isDeliveryBilledLater,
} from '@/lib/shippingQuote';
// import { BraintreeDropIn } from './BraintreeDropIn';   // card form — see note at the Payment section
import { getRecaptchaToken, preloadRecaptcha } from '@/lib/recaptchaClient';
// import type { BraintreeDropInHandle } from './BraintreeDropIn';
import type { CartItem } from '@/types/cart';
import { toAlpha2 } from '@/lib/country';
import type { GetOrderTotalPayload, OrderTotal, PlaceOrderRequest, PlaceOrderResponse } from '@/types/order';

// Fallback only, used until /api/orders/get-total responds (or if it fails) —
// the real tax rate is computed server-side off the shipping address and can
// differ meaningfully from this flat estimate (confirmed live: 10.5% for a
// 90210/US test, not 8.875%).
const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
// How long checkout waits for a total before treating the check as failed.
// Neither the route nor its backend call has a limit of its own.
const QUOTE_TIMEOUT_MS = 20_000;

/* ── Helpers ── */
function itemMeta(item: CartItem): string {
  return [item.size, item.condition, item.orderType].filter(Boolean).join(' · ');
}

/* ── Address form ── */
interface AddressForm {
  firstName: string;
  lastName: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  email: string;
}

/**
 * A profile's country as one of the checkout select's options, or undefined.
 *
 * The select offers exactly "United States (US)" and "Canada (CA)", while the
 * account profile stores whatever was typed — "US", "United States", "CA". A
 * value that matches neither is left alone rather than guessed at.
 */
function toCountryOption(value: string | undefined): string | undefined {
  const v = (value ?? '').trim().toLowerCase();
  if (['us', 'usa', 'united states', 'united states (us)', 'united states of america'].includes(v)) {
    return 'United States (US)';
  }
  if (['ca', 'can', 'canada', 'canada (ca)'].includes(v)) return 'Canada (CA)';
  return undefined;
}

/** Whether two ZIP/postal codes are the same place: "30303" matches "30303-1234". */
function sameZip(a: string | undefined, b: string | undefined): boolean {
  const norm = (zip: string | undefined) => {
    const z = (zip ?? '').trim().toUpperCase().replace(/\s+/g, '');
    return /^\d{5}/.test(z) ? z.slice(0, 5) : z;
  };
  return !!norm(a) && norm(a) === norm(b);
}

const emptyAddress: AddressForm = {
  firstName: '',
  lastName: '',
  company: '',
  address1: '',
  address2: '',
  country: 'United States (US)',
  city: '',
  state: '',
  zip: '',
  phone: '',
  email: '',
};

// Commented out with the card form on 2026-10-12 — it described the payer on
// a Braintree transaction this page no longer creates.
//
// function addressToBraintree(form: AddressForm) {
//   return {
//     firstName: form.firstName,
//     lastName: form.lastName,
//     streetAddress: form.address1,
//     extendedAddress: form.address2,
//     locality: form.city,
//     region: form.state,
//     postalCode: form.zip,
//     countryCodeAlpha2: toAlpha2(form.country),
//   };
// }

// Maps the on-page address form to the backend's flat billing_*/shipping_*
// field names (same contract as CreateCartPayload) — address1/address2 fold
// into one line since the backend has no separate field for either.
function addressToBackendFields(form: AddressForm) {
  return {
    address: [form.address1, form.address2].filter(Boolean).join(', '),
    city: form.city,
    country: form.country,
    email: form.email,
    firstName: form.firstName,
    lastName: form.lastName,
    phone: form.phone,
    province: form.state,
    zipCode: form.zip,
  };
}

/* ── Primitives ── */
function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="mb-1.5 block text-[11.5px] font-bold uppercase tracking-[.04em] text-theme-dark-2 dark:text-neutral-400">
      {children}{' '}
      {required && <span className="text-theme-primary dark:text-red-400">*</span>}
    </label>
  );
}

const inputCls =
  'w-full rounded-md border border-theme-border bg-theme-bg px-3 py-2.5 text-sm text-theme-dark outline-none transition-colors placeholder:text-theme-muted hover:border-theme-primary/40 focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/10 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:hover:border-red-700 dark:focus:border-red-500 dark:focus:ring-red-500/15';

function TextInput({
  value,
  onChange,
  onBlur,
  placeholder,
  type = 'text',
}: {
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      placeholder={placeholder}
      className={inputCls}
    />
  );
}

function SelectInput({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}

function AddressFields({
  data,
  onChange,
}: {
  data: AddressForm;
  onChange: (field: keyof AddressForm, value: string) => void;
}) {
  // City, State and Country follow the ZIP as it is typed, through the free
  // zippopotam lookup — see hooks/useZipPlace. This replaced a lookup on blur,
  // which never ran when the ZIP arrived prefilled (nothing focuses a field to
  // blur it) and so left the two fields beside it empty next to a filled one.
  const { place } = useZipPlace(data.zip, data.country);
  const appliedZip = useRef('');

  useEffect(() => {
    if (!place) return;
    const key = `${place.countryCode}:${place.latitude},${place.longitude}`;
    if (appliedZip.current === key) return;
    // The first resolved ZIP only fills blanks — it may be describing an
    // address that arrived prefilled, whose own city and state are better than
    // the ZIP's first place. A ZIP the visitor then edits overwrites both,
    // because a city left over from the previous ZIP is simply wrong.
    const first = appliedZip.current === '';
    appliedZip.current = key;

    if (place.city && !(first && data.city)) onChange('city', place.city);
    if (place.state && !(first && data.state)) onChange('state', place.state);
    if (place.countryCode === 'CA' && data.country !== 'Canada (CA)') {
      onChange('country', 'Canada (CA)');
    } else if (place.countryCode === 'US' && data.country !== 'United States (US)') {
      onChange('country', 'United States (US)');
    }
    // `data` and `onChange` are deliberately out of the dependencies: this must
    // run when a ZIP resolves, not on every keystroke in the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place]);


  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label required>First Name</Label>
          <TextInput value={data.firstName} onChange={(v) => onChange('firstName', v)} placeholder="First Name" />
        </div>
        <div>
          <Label required>Last Name</Label>
          <TextInput value={data.lastName} onChange={(v) => onChange('lastName', v)} placeholder="Last Name" />
        </div>
      </div>

      <div>
        <Label>Company Name (Optional)</Label>
        <TextInput value={data.company} onChange={(v) => onChange('company', v)} placeholder="Company Name" />
      </div>

      <div>
        <Label required>Address 1</Label>
        {/* Typed, not suggested. The address autocomplete that lived here
            until 2026-09-22 was the only metered lookup firing on keystrokes;
            the ZIP below still fills City, State and Country for free. */}
        <TextInput value={data.address1} onChange={(v) => onChange('address1', v)} placeholder="Street address" />
      </div>

      <div>
        <Label>Address 2</Label>
        <TextInput value={data.address2} onChange={(v) => onChange('address2', v)} placeholder="Apt, suite, unit, etc." />
      </div>

      <div>
        <Label required>Country / Region</Label>
        <SelectInput
          value={data.country}
          onChange={(v) => onChange('country', v)}
          options={['United States (US)', 'Canada (CA)']}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label required>City</Label>
          <TextInput value={data.city} onChange={(v) => onChange('city', v)} placeholder="City" />
        </div>
        <div>
          <Label required>State / Province</Label>
          <TextInput value={data.state} onChange={(v) => onChange('state', v)} placeholder="State" />
        </div>
        <div>
          <Label required>Postcode / ZIP</Label>
          <TextInput value={data.zip} onChange={(v) => onChange('zip', v)} placeholder="ZIP" />
        </div>
      </div>

      <div>
        <Label required>Phone</Label>
        <TextInput type="tel" value={data.phone} onChange={(v) => onChange('phone', v)} placeholder="Phone" />
      </div>

      <div>
        <Label required>Email Address</Label>
        <TextInput type="email" value={data.email} onChange={(v) => onChange('email', v)} placeholder="Email Address" />
      </div>
    </div>
  );
}

/* ── Empty cart state ── */
function EmptyCart() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-theme-subtle dark:bg-neutral-800">
        <ShoppingCart className="h-9 w-9 text-theme-muted dark:text-neutral-500" />
      </div>
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
        Your Cart Is Empty
      </h1>
      <p className="mt-2 max-w-sm text-sm text-theme-muted dark:text-neutral-400">
        You haven&apos;t added any containers or accessories yet. Browse our inventory to get started.
      </p>
      <PlpLink
        href={ROUTES.PLP}
        className="mt-8 inline-flex items-center gap-2 rounded-md bg-theme-primary px-6 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition-colors hover:bg-theme-primary-dark"
      >
        Browse Containers
      </PlpLink>
      <a
        href="tel:8889779085"
        className="mt-3 text-sm font-semibold text-theme-primary underline underline-offset-2 hover:decoration-2 dark:text-red-400"
      >
        Or call us at (888) 977-9085
      </a>
    </div>
  );
}

/* ── Order confirmation state ── */
// Guests have no order history to go to — it needs an account — so they are
// offered the listing instead of a link that would only ask them to sign in.
function OrderComplete({
  orderNumber,
  email,
  signedIn,
}: {
  orderNumber?: string;
  email?: string;
  signedIn: boolean;
}) {
  const actionCls =
    'mt-8 inline-flex items-center gap-2 rounded-md bg-theme-primary px-6 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition-colors hover:bg-theme-primary-dark';
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-theme-success-light dark:bg-green-950/40">
        <CheckCircle2 className="h-9 w-9 text-theme-success dark:text-green-400" />
      </div>
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
        Order placed!
      </h1>
      {orderNumber && (
        <p className="mt-2 text-base font-bold text-theme-dark dark:text-neutral-100">Order #{orderNumber}</p>
      )}
      <p className="mt-2 max-w-sm text-sm text-theme-muted dark:text-neutral-400">
        We&apos;ve received your order. Our team will contact you to arrange payment and delivery.
        We&apos;ve sent a confirmation email with your order details
        {email ? (
          <>
            {' '}to <strong className="font-semibold text-theme-dark dark:text-neutral-200">{email}</strong>
          </>
        ) : null}
        .
      </p>
      {signedIn ? (
        <Link href={ROUTES.ACCOUNT.ORDERS} className={actionCls}>
          View Order History
        </Link>
      ) : (
        <PlpLink href={ROUTES.PLP} className={actionCls}>
          Continue Shopping
        </PlpLink>
      )}
      <a
        href="tel:8889779085"
        className="mt-3 text-sm font-semibold text-theme-primary underline underline-offset-2 hover:decoration-2 dark:text-red-400"
      >
        Questions? Call us at (888) 977-9085
      </a>
    </div>
  );
}

/**
 * Shown when the card was charged, the order could not be recorded, and the
 * charge could not be voided either (/api/checkout/place-order voids it in every
 * other case, and the customer simply sees an error and can try again). The
 * customer's money has moved, so this deliberately offers no way to retry — a
 * second attempt would charge them again. The Braintree transaction id is
 * surfaced because it is the one reference support can trace the payment by,
 * and it is the value orders carry as `payment_details`.
 */
// Left defined, unused: the screen it renders is unreachable while payment
// happens off-site. Deleting it would make restoring the card form a rewrite.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function PaymentTakenNoOrder({ transactionId, detail }: { transactionId?: string; detail?: string }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/40">
        <AlertCircle className="h-9 w-9 text-amber-600 dark:text-amber-400" />
      </div>
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
        Payment received — your order needs attention
      </h1>
      <p className="mt-2 max-w-md text-sm text-theme-muted dark:text-neutral-400">
        Your card was charged successfully, but we couldn&apos;t finish recording the order on our
        side. <strong>Please don&apos;t try again</strong> — that would charge you a second time.
        Call us with the reference below and we&apos;ll complete it for you right away.
      </p>

      {transactionId && (
        <div className="mt-6 rounded-md border border-theme-border bg-theme-subtle px-5 py-3 dark:border-neutral-700 dark:bg-neutral-800/50">
          <p className="text-[11px] font-bold uppercase tracking-wider text-theme-muted dark:text-neutral-500">
            Payment reference
          </p>
          <p className="mt-0.5 font-mono text-base font-bold text-theme-dark dark:text-neutral-100">
            {transactionId}
          </p>
        </div>
      )}

      <a
        href="tel:8889779085"
        className="mt-8 inline-flex items-center gap-2 rounded-md bg-theme-primary px-6 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition-colors hover:bg-theme-primary-dark"
      >
        Call (888) 977-9085
      </a>
      <p className="mt-3 text-xs text-theme-muted dark:text-neutral-400">
        Monday to Friday, 6 am to 5 pm PST
      </p>

      {detail && (
        <p className="mt-6 max-w-md text-xs text-theme-muted dark:text-neutral-500">{detail}</p>
      )}
    </div>
  );
}

/* ── Main Client Component ── */
export function CheckoutClient() {
  const { cart, removeItem, updateQty, clearCart } = useCart();
  const { items, totalPrice: clientSubtotal } = cart;
  const priceRefresh = usePriceRefresh();
  const hasContainer = items.some((item) => item.isContainer);
  const { token: authToken, user: authUser } = useAuth();
  // Signed in: priced as this customer (the backend counts Bearer calls per
  // customer — see lib/backendAuth.ts). Read through a ref so the token's
  // ten-minute rotation does not itself trigger a re-price.
  const authTokenRef = useRef(authToken);
  useEffect(() => {
    authTokenRef.current = authToken;
  }, [authToken]);
  // const dropinRef = useRef<BraintreeDropInHandle>(null);

  const [shipping, setShipping] = useState<AddressForm>(emptyAddress);
  const [billing, setBilling] = useState<AddressForm>(emptyAddress);
  const [sameBilling, setSameBilling] = useState(true);
  const [notes, setNotes] = useState('');
  const [doorDirection, setDoorDirection] = useState<'CAB' | 'REAR' | null>(null);
  const [confirmDelivery, setConfirmDelivery] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showIntlNote, setShowIntlNote] = useState(false);
  const [attempted, setAttempted] = useState(false);
  // const [paymentReady, setPaymentReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Set once the order exists and the browser is leaving for the payment page.
  const [redirecting, setRedirecting] = useState(false);

  // Load the script while the form is being filled, not at submit: v3 scores
  // on observed behaviour, and checkout is a long form — there is plenty to
  // observe. The token itself is still minted at submit.
  useEffect(() => {
    if (RECAPTCHA_SITE_KEY) preloadRecaptcha(RECAPTCHA_SITE_KEY);
  }, []);
  const [orderComplete, setOrderComplete] = useState(false);
  // What the confirmation screen shows; kept apart from the cart, which is
  // cleared the moment the order is recorded.
  const [confirmation, setConfirmation] = useState<{
    orderNumber?: string;
    email: string;
    signedIn: boolean;
  } | null>(null);
  // Was set only where a charge succeeded but the order failed to record.
  // Unreachable since payment moved off this site: nothing here can take
  // money, so that window no longer exists. Commented out with the card form.
  //
  // const [paymentTaken, setPaymentTaken] = useState<{
  //   transactionId?: string;
  //   detail?: string;
  // } | null>(null);
  // The latest answer from /api/orders/get-total, stamped with exactly what it
  // was asked about. A refusal for one ZIP must never block another — that is
  // how changing the ZIP left "we cannot deliver" standing (seen 2026-09-15).
  const [quoteResult, setQuoteResult] = useState<{
    /** Cart + ZIP + country: what delivery availability depends on. */
    addressKey: string;
    /** addressKey + delivery method: what the total depends on. */
    key: string;
    total: OrderTotal | null;
    /** Why delivery can't be offered for addressKey, when that is the answer. */
    refusal: string | null;
  } | null>(null);
  // The delivery method the customer picked, or null while they have not —
  // in which case tilt bed (else the cheapest quotable one) is pre-selected
  // below, matching what the product page and cart showed them.
  const [shippingMethod, setShippingMethod] = useState<string | null>(null);

  /**
   * Start the shipping form from what the guest has already told us.
   *
   * A guest reaching checkout has usually given their name, email and phone to
   * the quote flow and a ZIP to the delivery check. Asking for all of it again
   * on the longest form on the site is the kind of friction that loses an order
   * that was otherwise finished.
   *
   * Blanks only. `prev.x || …` never overwrites something typed — the effect can
   * re-run, and a prefill that clobbers a correction is worse than no prefill.
   *
   * Nothing is written for a signed-in shopper — their account profile is used
   * instead, by the effect below — and nothing happens at all when there is no
   * stored guest lead.
   *
   * The street line is filled only when the stored address is a real street,
   * as the quote form's "Complete Delivery Address" usually is. Often what we
   * hold is a delivery ZIP or a "City, ST 00000" label instead — dropping that
   * into address1 would look filled while being wrong, and the visitor would
   * have to clear it before typing. See streetLineFromAddress.
   */
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || authToken) return;
    const lead = getGuestLead();
    const { postcode } = readVisitorZip();
    if (!lead && !postcode) return;
    prefilled.current = true;

    const [first = '', ...rest] = (lead?.fullName ?? '').trim().split(/\s+/);
    // The delivery-quote form asks for the address in these same fields, so
    // when someone came through it there is nothing left to guess at. Older
    // leads — and the product page's place picker — carry only the one-line
    // address, where `streetLineFromAddress` keeps a real street and discards a
    // ZIP or a "City, ST 00000" label rather than filling the field with
    // something that looks right and is not.
    const leadZip = (lead?.zip ?? '').trim();
    // The newest ZIP, the one the product page and cart priced: every ZIP box
    // and the quote form save it. The saved street, city and state only apply
    // when they belong to it, or checkout would mix two places.
    const leadApplies = !postcode || !leadZip || sameZip(leadZip, postcode);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShipping((prev) => ({
      ...prev,
      firstName: prev.firstName || first,
      lastName: prev.lastName || rest.join(' '),
      email: prev.email || lead?.email || '',
      phone: prev.phone || lead?.phone || '',
      address1:
        prev.address1 || (leadApplies ? lead?.address1 || streetLineFromAddress(lead?.address ?? '') : ''),
      address2: prev.address2 || (leadApplies ? lead?.address2 || '' : ''),
      city: prev.city || (leadApplies ? lead?.city || '' : ''),
      state: prev.state || (leadApplies ? lead?.state || '' : ''),
      country: !leadApplies
        ? countryForZip(postcode) === 'CA' ? 'Canada (CA)' : 'United States (US)'
        : lead?.country === 'CA' ? 'Canada (CA)' : lead?.country === 'US' ? 'United States (US)' : prev.country,
      zip: prev.zip || postcode || leadZip,
    }));

    // City, state and country are no longer fetched here: AddressFields watches
    // the ZIP and fills them itself, whether it was typed or prefilled. Doing it
    // in both places meant two lookups for one ZIP and two answers racing to
    // write the same fields.
  }, [authToken]);

  /**
   * Start the form from a signed-in customer's account profile.
   *
   * Signed-in customers used to reach checkout with every field empty, despite
   * the account holding their name, email, phone and addresses (decision
   * 2026-09-14). Same rule as the guest prefill above: blanks only, so it never
   * overwrites anything typed, and everything stays editable.
   *
   * Unlike the guest prefill this does fill the street line: the profile holds
   * a real street address, not just a ZIP or a city label.
   *
   * Country is filled only while the select still shows its default, since a
   * select is never blank.
   */
  const accountPrefilled = useRef(false);
  useEffect(() => {
    // Waits for the cart: it is restored from storage by the provider's effect,
    // which runs after this component's, so on the first pass it is always
    // empty and a container in it would go unseen.
    if (accountPrefilled.current || !authToken || !authUser || items.length === 0) return;
    accountPrefilled.current = true;

    const profile = authUser.profile ?? {};
    const visitorZip = readVisitorZip().postcode;
    // A container was priced for the visitor's stored ZIP, and the ZIP widgets
    // refuse to change it while a container is in the cart — so that ZIP is
    // where the order is going (decided 2026-09-15). The profile's street, city
    // and state only apply when they are for that same ZIP: mixing them with
    // another ZIP is how checkout read "Beverly Hills, CA 30303", and starting
    // from the profile's own ZIP is how it opened on "we cannot deliver".
    const profileAddressApplies =
      !hasContainer || !visitorZip || sameZip(profile.shippingZip, visitorZip);
    const shippingZip = hasContainer && visitorZip ? visitorZip : profile.shippingZip || visitorZip;
    const fromAccount = (prev: AddressForm) => ({
      firstName: prev.firstName || authUser.firstName || '',
      lastName: prev.lastName || authUser.lastName || '',
      email: prev.email || authUser.email || '',
      phone: prev.phone || profile.phone || '',
    });

    setShipping((prev) => ({
      ...prev,
      ...fromAccount(prev),
      address1: prev.address1 || (profileAddressApplies ? profile.shippingAddress || '' : ''),
      city: prev.city || (profileAddressApplies ? profile.shippingCity || '' : ''),
      state: prev.state || (profileAddressApplies ? profile.shippingState || '' : ''),
      zip: prev.zip || shippingZip || '',
      country:
        prev.country === emptyAddress.country && profileAddressApplies
          ? (toCountryOption(profile.shippingCountry) ?? prev.country)
          : prev.country,
    }));
    setBilling((prev) => ({
      ...prev,
      ...fromAccount(prev),
      address1: prev.address1 || profile.billingAddress || '',
      city: prev.city || profile.billingCity || '',
      state: prev.state || profile.billingState || '',
      zip: prev.zip || profile.billingZip || '',
      country:
        prev.country === emptyAddress.country
          ? (toCountryOption(profile.billingCountry) ?? prev.country)
          : prev.country,
    }));

    // City and state from the ZIP are AddressFields' job now — see the same note
    // on the guest prefill above.
  }, [authToken, authUser, items.length, hasContainer]);

  const updateShipping = (field: keyof AddressForm, value: string) =>
    setShipping((p) => ({ ...p, [field]: value }));
  const updateBilling = (field: keyof AddressForm, value: string) =>
    setBilling((p) => ({ ...p, [field]: value }));

  // What a quote is for. The backend is sent an ISO code: it geocodes the
  // country, and "Canada (CA)" finds no route at all.
  const shippingZip = shipping.zip.trim();
  const shippingCountryCode = toAlpha2(shipping.country) ?? shipping.country;
  // Priced only once complete: each request with a ZIP can cost the backend a
  // paid Google lookup, and every pause while typing one used to send another.
  const pricedZip = completeZip(shippingZip, shippingCountryCode);
  /**
   * The rest of the delivery address, in the backend's own field names.
   *
   * Sent so the total is priced against the address the order will carry
   * rather than its ZIP alone — the backend geocodes from city and state, and
   * needs the address to work a sales tax rate out from.
   *
   * Memoised on the four values so it can be an effect dependency: rebuilt
   * every render, it would re-quote on every keystroke anywhere on the page.
   */
  const pricedAddress = useMemo(
    () => ({
      shipping_address_1: shipping.address1.trim() || undefined,
      shipping_address_2: shipping.address2.trim() || undefined,
      shipping_city: shipping.city.trim() || undefined,
      shipping_state: shipping.state.trim() || undefined,
    }),
    [shipping.address1, shipping.address2, shipping.city, shipping.state],
  );
  const itemsKey = items.map((item) => `${item.id}:${item.quantity}`).join(',');
  // Everything the quote was asked for, so editing any part of the address
  // marks the answer on screen as being for the previous one.
  const addressKey = [
    itemsKey,
    pricedZip,
    shippingCountryCode,
    pricedAddress.shipping_address_1 ?? '',
    pricedAddress.shipping_address_2 ?? '',
    pricedAddress.shipping_city ?? '',
    pricedAddress.shipping_state ?? '',
  ].join('|');
  // The method only changes the total when the backend charges delivery at
  // checkout. While delivery is billed after the order, one reply already
  // prices every method, so switching reads that reply instead of asking again.
  const addressQuote = quoteResult?.addressKey === addressKey ? quoteResult.total?.shipping : undefined;
  const methodPriced = hasContainer && addressQuote?.charge_mode === 'charge_at_checkout';
  // Nothing chosen yet: the method the product page and cart showed. The default
  // stands in before the first quote arrives, where it changes no total anyway.
  const addressDelivery = deliveryDisplay(addressQuote);
  const activeMethod =
    shippingMethod ?? (addressDelivery?.kind === 'price' ? addressDelivery.method : DEFAULT_SHIPPING_METHOD);
  const requestMethod = hasContainer ? (methodPriced ? activeMethod : DEFAULT_SHIPPING_METHOD) : undefined;
  const quoteKey = `${addressKey}|${requestMethod ?? ''}`;

  // Real totals from /api/orders/get-total — debounced so rapid qty/zip
  // edits don't fire a call per keystroke. Every answer, including a failure,
  // is recorded against the key it was asked for, and a request overtaken by a
  // newer one is cancelled, so an old ZIP's answer can't land on a new ZIP.
  useEffect(() => {
    // Nothing to price once the cart is empty — this page redirects to the
    // empty-cart view before a stale quote could be rendered again.
    // A cart with a line that can't be priced is not asked about at all —
    // see `unpriceable` below, which stands in for the answer.
    if (items.length === 0 || !items.every(isOrderableLine)) return;
    const lineItems = cartItemsToLineItems(items);

    const controller = new AbortController();
    // A request that never answers must still end in an answer, or the button
    // waits on it forever. Cancelled this way it counts as a failed check.
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, QUOTE_TIMEOUT_MS);
    const handle = setTimeout(async () => {
      const result = { addressKey, key: quoteKey, total: null as OrderTotal | null, refusal: null as string | null };
      // Only a container cart with a ZIP has delivery to check.
      const couldNotCheck = hasContainer && pricedZip
        ? 'We couldn’t check delivery to this address. Please check the ZIP code and country.'
        : null;
      try {
        const payload: GetOrderTotalPayload = {
          items: lineItems,
          shipping_zip_code: pricedZip || undefined,
          shipping_country: shippingCountryCode || undefined,
          shipping_method: requestMethod,
          ...pricedAddress,
        };
        const res = await fetch('/api/orders/get-total', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(authTokenRef.current ? { Authorization: `Bearer ${authTokenRef.current}` } : {}),
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data) result.total = data as OrderTotal;
        else if (data?.code === 'undeliverable') result.refusal = data.error;
        // "No address yet" is a form not filled in, not worth a notice.
        else if (data?.code !== 'no_address') result.refusal = couldNotCheck;
      } catch {
        if (controller.signal.aborted && !timedOut) return;
        result.refusal = couldNotCheck;
      }
      clearTimeout(timeout);
      setQuoteResult(result);
    }, 600);

    return () => {
      clearTimeout(handle);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [items, hasContainer, pricedZip, shippingCountryCode, pricedAddress, requestMethod, addressKey, quoteKey, priceRefresh]);

  // The last total received, for display while a newer one is on its way. It
  // is never charged from: Place Order waits for the current address below.
  const liveTotal = quoteResult?.total ?? null;
  // A line without its catalogue product (see isOrderableLine) can't be priced
  // or ordered, so no total is asked for — and "waiting for
  // one" left the button on "Checking delivery…" for good (2026-12-10). It is
  // a refusal instead. CartContext rebuilds such lines from the catalogue on
  // load, so this normally clears itself a moment later.
  const unpriceable = items.length > 0 && !items.every(isOrderableLine);
  const quoteChecking = !unpriceable && quoteResult?.key !== quoteKey;
  const quoteForAddress = quoteResult?.addressKey === addressKey;

  const subtotal = liveTotal?.sub_total ?? clientSubtotal;
  // Never a guess: a fixed 8.875% used to stand in here until the answer came.
  const tax = liveTotal?.total_tax ?? null;
  const shippingCost = liveTotal?.total_shipping ?? 0;
  const total = liveTotal?.total_price ?? null;

  // Delivery for container carts, from the backend's quote for THIS address
  // only. In `estimate_only` mode (live today) the price is shown but billed
  // after the order, and is not part of `total` — which is what is charged.
  const quote = quoteForAddress ? liveTotal?.shipping : undefined;
  const deliveryRefusal = unpriceable
    ? 'An item in your cart is no longer available. Please remove it to continue.'
    : quoteForAddress ? (quoteResult?.refusal ?? null) : null;
  const delivery = hasContainer ? deliveryDisplay(quote) : null;
  const quotedMethod = delivery?.kind === 'price' ? delivery.method : null;
  const deliveryOptions = hasContainer && quote && !quote.accessories_only ? availableShippingOptions(quote) : [];
  // Only what the customer picked or the pages quoted, never "whatever is left":
  // with every delivery withheld, what was left was pickup, so a delivery order
  // quietly became a collection reading "Free" (fixed 2026-12-03).
  const deliveryOption =
    deliveryOptions.find((option) => option.id === activeMethod) ??
    deliveryOptions.find((option) => option.id === quotedMethod) ??
    null;
  // Methods the backend can run but will not price online. Listed under the
  // selectable ones with a number to ring, rather than dropped — see
  // callForQuoteOptions.
  const callForQuote = hasContainer && quote && !quote.accessories_only ? callForQuoteOptions(quote) : [];
  const deliveryBilledLater = isDeliveryBilledLater(quote);
  const deliveryBlocked = !!deliveryRefusal || (hasContainer && quote ? !quote.can_deliver : false);
  const deliveryNotice =
    deliveryRefusal ??
    (hasContainer && quote && !quote.can_deliver
      ? quote.restriction || 'We can’t deliver to this address.'
      : hasContainer && quote?.need_to_call
        ? quote.restriction || 'Delivery to this address needs a quick call to arrange.'
        : null);

  const shipToReady = shipping.city && shipping.state && shipping.zip;

  const requiredShippingFilled =
    shipping.firstName &&
    shipping.lastName &&
    shipping.address1 &&
    shipping.city &&
    shipping.state &&
    shipping.zip &&
    shipping.phone &&
    shipping.email;

  const requiredBillingFilled =
    sameBilling ||
    (billing.firstName &&
      billing.lastName &&
      billing.address1 &&
      billing.city &&
      billing.state &&
      billing.zip &&
      billing.phone &&
      billing.email);

  // v3 has nothing for the customer to do, so there is no "have they
  // ticked it" state to gate on. The token is fetched at submit and the
  // server decides.

  const detailsComplete =
    !!requiredShippingFilled &&
    !!requiredBillingFilled &&
    doorDirection !== null &&
    confirmDelivery &&
    agreeTerms &&
    items.length > 0;

  async function handlePlaceOrder() {
    setAttempted(true);
    setSubmitError(null);
    if (!detailsComplete) return;
    // Stopped before the card form is touched. The button is disabled while the
    // current address is being checked; when delivery is refused, the notice
    // by the button says why — worked out from the current quote rather than
    // stored, so it clears itself once the address is corrected.
    if (quoteChecking || deliveryBlocked) return;
    // Delivery is priced only from a complete ZIP, so an order can't go ahead
    // on a half-typed one.
    if (hasContainer && !pricedZip) {
      setSubmitError('Please enter a complete ZIP or postal code so we can price delivery.');
      return;
    }
    // Only an amount the backend worked out can be agreed to.
    if (total === null) {
      setSubmitError('We could not calculate your order total. Please refresh the page and try again.');
      return;
    }
    // No card gate: nothing is collected here. Payment happens on the
    // backend's page, which this redirects to once the order exists.

    setSubmitting(true);
    try {
      /**
       * Fetched here rather than held in state: a v3 token lasts about
       * two minutes, and checkout is a long form. One taken when the
       * page loaded would have expired for most people by the time they
       * press the button.
       */
      const recaptchaToken = RECAPTCHA_SITE_KEY
        ? await getRecaptchaToken(RECAPTCHA_SITE_KEY, 'checkout')
        : null;
      // Billing follows the "same as shipping" toggle, matching what the
      // customer actually agreed to on the page.
      const billingForm = sameBilling ? shipping : billing;

      const shipTo = addressToBackendFields(shipping);
      const billTo = addressToBackendFields(billingForm);
      // Door direction has no field of its own on the order, and neither was
      // sent before — it leads the notes so the delivery team sees both.
      const orderNotes = [doorDirection ? `Door direction: ${doorDirection}` : '', notes.trim()]
        .filter(Boolean)
        .join('\n');

      // One request. The server re-prices the cart and records the order as
      // pending, then returns the backend's payment link — nothing about
      // payment is decided here, and no card details pass through this page.
      const request: PlaceOrderRequest = {
        recaptchaToken,
        items: cartItemsToLineItems(items),
        shipping_zip_code: pricedZip,
        shipping_country: shippingCountryCode,
        shipping_method: deliveryOption?.id,
        // The server re-prices before charging; give it the address the page
        // was quoted for, not a ZIP it would price something else from.
        ...pricedAddress,
        // Only what the page showed: the server refuses to record a higher one.
        expectedAmount: total.toFixed(2),
        // No `payer` block: it existed to describe the Braintree transaction
        // this page no longer creates. The same names and addresses are in
        // `order` below, which is what the backend records.
        order: {
          cart_id: cart.cartId,
          billing_address: billTo.address,
          billing_city: billTo.city,
          billing_country: billTo.country,
          billing_email: billTo.email,
          billing_first_name: billTo.firstName,
          billing_last_name: billTo.lastName,
          billing_phone: billTo.phone,
          billing_province: billTo.province,
          billing_zip_code: billTo.zipCode,
          shipping_address: shipTo.address,
          shipping_city: shipTo.city,
          shipping_country: shipTo.country,
          shipping_email: shipTo.email,
          shipping_first_name: shipTo.firstName,
          shipping_last_name: shipTo.lastName,
          shipping_phone: shipTo.phone,
          shipping_province: shipTo.province,
          shipping_zip_code: shipTo.zipCode,
          notes: orderNotes || undefined,
        },
      };

      /**
       * No answer, or one we cannot read, is not the same as a refusal: the
       * request may have reached the backend and created the order before the
       * connection dropped or timed out. Saying "try again" there invites a
       * duplicate order, so the customer is told to check first instead. The
       * cart is kept either way — nothing confirmed the order exists.
       */
      const unconfirmed =
        `We couldn't confirm whether your order went through. Please check your email for an order ` +
        `confirmation before trying again, or call us at ${SITE.telephoneDisplay}.`;

      let result: PlaceOrderResponse | null;
      try {
        const res = await fetch('/api/checkout/place-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            // Signed in: the order is attached to the account. A guest sends no
            // token, which the backend records as a guest order.
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify(request),
        });
        result = (await res.json().catch(() => null)) as PlaceOrderResponse | null;
      } catch {
        throw new Error(unconfirmed);
      }

      if (!result) throw new Error(unconfirmed);

      if (!result.ok) {
        // A definite refusal: the order was not created, so retrying is safe
        // and the cart stays as it is. The message is the backend's own reason
        // when it gave one — see customerMessage in the route.
        throw new Error(result.error || 'We could not place your order. Please try again.');
      }

      if (result.paymentUrl) {
        /**
         * Cleared on the way to the payment page.
         *
         * The order exists by this point, so the cart has done its job and
         * keeping it is what lets a second attempt become a second order.
         *
         * Cleared *before* `assign` rather than after: the navigation ends
         * this page, so anything queued behind it may never run. This is the
         * last moment we control.
         *
         * The cost is the abandoned-payment case — someone who leaves the
         * payment page comes back to an empty cart. Their order is `unpaid`
         * rather than lost, so it is recoverable, but recovering it is not
         * something this storefront offers yet. See the note in the route
         * handler about the missing return route.
         *
         * `submitting` deliberately stays true: the button keeps spinning
         * through the navigation instead of flicking back to "Place Order"
         * and inviting a second click while the browser is leaving.
         *
         * `assign` rather than setting `location.href`: same navigation, but
         * it is a call rather than a write to a global, which is what
         * react-hooks/immutability objects to.
         */
        clearCart();
        setRedirecting(true);
        window.location.assign(result.paymentUrl);
        return;
      }

      // Recorded, and no link to follow: the usual case while the payment page
      // is off on this domain (Admin → Checkout, lib/paymentRedirect.ts), when
      // the team takes payment instead; or the backend sent none, which the
      // server has logged loudly. The order is real either way, so confirm it.
      //
      // This branch DOES clear the cart, unlike the redirect above. Nobody is
      // being sent anywhere to pay: the confirmation screen is the end of the
      // journey, and leaving a full cart behind a "your order is placed"
      // message is how the same order gets placed twice.
      clearCart();
      setConfirmation({ orderNumber: result.orderNumber, email: shipping.email, signedIn: !!authToken });
      setOrderComplete(true);
      setSubmitting(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not complete checkout. Please try again.');
      setSubmitting(false);
    }
  }

  // The charged-but-not-recorded screen went with the card form — see the
  // commented state above. PaymentTakenNoOrder is left defined for the same
  // reason: restoring on-site payment should be a revert, not a rewrite.
  //
  // if (paymentTaken) { ... <PaymentTakenNoOrder /> ... }

  if (orderComplete) {
    return (
      <div className="min-h-screen bg-theme-subtle dark:bg-neutral-950">
        <OrderComplete
          orderNumber={confirmation?.orderNumber}
          email={confirmation?.email}
          signedIn={confirmation?.signedIn ?? false}
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-theme-subtle dark:bg-neutral-950">
        <EmptyCart />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-theme-subtle px-4 py-8 dark:bg-neutral-950 sm:px-6 lg:px-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mx-auto mb-6 max-w-7xl text-sm">
        <Link href={ROUTES.HOME} className="font-semibold text-theme-primary underline underline-offset-2 hover:decoration-2 dark:text-red-400">
          Home
        </Link>
        <span className="mx-2 text-theme-muted dark:text-neutral-600">/</span>
        <span className="text-theme-muted dark:text-neutral-400">Checkout</span>
      </nav>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 lg:grid-cols-2">

        {/* ══ LEFT COLUMN ══ */}
        <div className="flex flex-col gap-8">

          {/* Shipping Address */}
          <section
            aria-labelledby="shipping-heading"
            className="rounded-lg border border-theme-border bg-theme-bg p-6 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <h2
              id="shipping-heading"
              className="mb-5 text-2xl font-extrabold tracking-tight text-theme-primary dark:text-red-400"
            >
              Shipping Address
            </h2>
            <p className="mb-4 text-[11px] font-bold uppercase tracking-wider text-theme-muted dark:text-neutral-500">
              Shipping details
            </p>
            <AddressFields data={shipping} onChange={updateShipping} />

            <div className="mt-4">
              <Label>Order Notes (Optional)</Label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Please specify any site or delivery limitation (e.g. space, ground condition, etc.)"
                rows={3}
                className={`${inputCls} resize-none`}
              />
            </div>
          </section>

          {/* Billing Address */}
          <section
            aria-labelledby="billing-heading"
            className="rounded-lg border border-theme-border bg-theme-bg p-6 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <h2
              id="billing-heading"
              className="mb-5 text-2xl font-extrabold tracking-tight text-theme-primary dark:text-red-400"
            >
              Billing Address
            </h2>

            <div className="mb-5 space-y-2">
              {[
                { label: 'Same As Shipping Address', value: true },
                { label: 'Use Different Billing Address', value: false },
              ].map(({ label, value }) => (
                <label
                  key={label}
                  className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-theme-dark dark:text-neutral-200"
                >
                  <input
                    type="radio"
                    name="billingMode"
                    checked={sameBilling === value}
                    onChange={() => setSameBilling(value)}
                    className="h-4 w-4 accent-theme-primary"
                  />
                  {label}
                </label>
              ))}
            </div>

            {!sameBilling && <AddressFields data={billing} onChange={updateBilling} />}
          </section>
        </div>

        {/* ══ RIGHT COLUMN ══ */}
        <div className="flex flex-col gap-8">

          {/* Order Summary */}
          <section
            aria-labelledby="order-heading"
            className="rounded-lg border border-theme-border bg-theme-bg p-6 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <h2
              id="order-heading"
              className="mb-5 text-2xl font-extrabold tracking-tight text-theme-primary dark:text-red-400"
            >
              Order Summary
            </h2>

            {/* Column headers */}
            <div className="mb-2 grid grid-cols-[1fr_auto_auto] gap-3 border-b border-theme-border pb-2 text-[11px] font-bold uppercase tracking-wider text-theme-muted dark:border-neutral-700 dark:text-neutral-500">
              <span>Products</span>
              <span>QTY</span>
              <span className="text-right">Subtotal</span>
            </div>

            {items.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-[1fr_auto_auto] items-start gap-3 border-b border-theme-border/60 py-4 last:border-b-0 dark:border-neutral-800"
              >
                {/* Product info */}
                <div className="flex gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-theme-subtle dark:bg-neutral-800">
                    {item.image ? (
                      <Image src={item.image} alt={item.name} width={56} height={56} className="h-full w-full rounded-md object-cover" />
                    ) : (
                      <Package className="h-6 w-6 text-theme-muted dark:text-neutral-500" />
                    )}
                  </div>
                  <div>
                    <p className="line-clamp-2 text-sm font-semibold text-theme-primary dark:text-red-400">
                      {item.name}
                    </p>
                    {itemMeta(item) && (
                      <p className="mt-0.5 text-xs text-theme-muted dark:text-neutral-400">{itemMeta(item)}</p>
                    )}
                    {/* The line `unpriceable` is about: a product the catalogue
                        no longer has, so it can't be priced or ordered. */}
                    {!isOrderableLine(item) && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-theme-primary dark:text-red-400">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        No longer available — please remove it.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-theme-muted transition-colors hover:text-theme-primary dark:text-neutral-500 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                </div>

                {/* Qty stepper */}
                <div className="flex items-center gap-1.5 pt-1">
                  {/* Stops at one. Going lower used to delete the line, which
                      from a stepper reads as a miscount rather than a deletion
                      — Remove, below, is the way out. */}
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                    aria-label={`Decrease quantity of ${item.name}`}
                    className="flex h-6 w-6 items-center justify-center rounded border border-theme-border text-theme-mid transition-colors enabled:hover:border-theme-primary enabled:hover:text-theme-primary disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-300 dark:enabled:hover:border-red-500 dark:enabled:hover:text-red-400"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center text-sm font-semibold text-theme-dark dark:text-neutral-200">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    aria-label={`Increase quantity of ${item.name}`}
                    className="flex h-6 w-6 items-center justify-center rounded border border-theme-border text-theme-mid transition-colors hover:border-theme-primary hover:text-theme-primary dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-red-500 dark:hover:text-red-400"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                {/* Line total */}
                <p className="pt-1 text-right text-sm font-bold text-theme-dark dark:text-neutral-100">
                  {formatMoney(item.price * item.quantity)}
                </p>
              </div>
            ))}

            {/* Delivery method — container carts, once the backend has quoted the ZIP */}
            {(deliveryOptions.length > 0 || callForQuote.length > 0) && (
              <fieldset className="mt-4 border-t border-theme-border pt-4 dark:border-neutral-700">
                <legend className="float-left mb-1 w-full text-[11px] font-bold uppercase tracking-wider text-theme-muted dark:text-neutral-500">
                  Delivery Method
                </legend>
                {quote?.depot && quote.distance_miles != null && (
                  <p className="clear-left mb-2 text-xs text-theme-muted dark:text-neutral-400">
                    From our {quote.depot.title} depot · {quote.distance_miles} mi
                  </p>
                )}
                <div className="clear-left space-y-2">
                  {deliveryOptions.map((option) => {
                    const selected = deliveryOption?.id === option.id;
                    return (
                      <label
                        key={option.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition-colors ${
                          selected
                            ? 'border-theme-primary bg-theme-primary-light/40 dark:border-red-500 dark:bg-red-950/20'
                            : 'border-theme-border hover:border-theme-primary/40 dark:border-neutral-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="deliveryMethod"
                          checked={selected}
                          onChange={() => setShippingMethod(option.id)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-theme-primary"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex justify-between gap-3 text-sm font-semibold text-theme-dark dark:text-neutral-200">
                            <span>{option.plain_label}</span>
                            <span className="shrink-0">{deliveryPriceLabel(option)}</span>
                          </span>
                          {/* Every method's description is shown, not just the
                              chosen one's: it is what tells a customer which
                              method their site can take before they pick. */}
                          {option.tooltip && (
                            <span className="mt-1 block text-xs text-theme-muted dark:text-neutral-400">
                              {option.tooltip}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}

                  {/* Methods we run but will not price online. Deliberately not
                      radios: nothing here can be selected, because the amount
                      has not been quoted and so cannot be charged. They are
                      listed anyway — an order of three containers otherwise
                      showed Pickup as the only way to get one, which is not
                      true and reads as though we stopped delivering. */}
                  {callForQuote.map((option) => (
                    <div
                      key={option.id}
                      className="rounded-md border border-dashed border-theme-border p-3 dark:border-neutral-700"
                    >
                      <div className="flex justify-between gap-3 text-sm font-semibold text-theme-dark dark:text-neutral-200">
                        <span>{option.plain_label}</span>
                        <span className="shrink-0 text-theme-muted">Call for rate</span>
                      </div>
                      <p className="mt-1 text-xs text-theme-muted dark:text-neutral-400">
                        {callForQuoteReason(option)}
                        {option.tooltip ? ` ${option.tooltip}` : ''}
                      </p>
                      <a
                        href={`tel:${SITE.telephone}`}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-theme-primary px-3 py-1.5 text-xs font-bold text-theme-primary transition-colors hover:bg-theme-primary hover:text-white"
                      >
                        <PhoneCall className="h-3.5 w-3.5" aria-hidden />
                        Call {SITE.telephoneDisplay}
                      </a>
                    </div>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Totals */}
            <div className="mt-4 space-y-2 border-t border-theme-border pt-4 text-sm dark:border-neutral-700">
              <div className="flex justify-between">
                <span className="font-semibold text-theme-mid dark:text-neutral-400">Subtotal</span>
                <span className="font-bold text-theme-dark dark:text-neutral-100">{formatMoney(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-theme-mid dark:text-neutral-400">Ship To</span>
                <span className="font-bold text-theme-success dark:text-green-400">
                  {shipToReady
                    ? `${shipping.city}, ${shipping.state} ${shipping.zip}`
                    : 'Enter address below'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-theme-mid dark:text-neutral-400">Sales Tax</span>
                <span className="font-bold text-theme-dark dark:text-neutral-100">{tax !== null ? formatMoney(tax) : quoteChecking ? 'Calculating…' : '—'}</span>
              </div>
              {shippingCost > 0 && (
                <div className="flex justify-between">
                  <span className="font-semibold text-theme-mid dark:text-neutral-400">Shipping</span>
                  <span className="font-bold text-theme-dark dark:text-neutral-100">{formatMoney(shippingCost)}</span>
                </div>
              )}
              {shippingCost <= 0 && deliveryBilledLater && !deliveryBlocked && (deliveryOption || delivery) && (
                <div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-theme-mid dark:text-neutral-400">
                      {delivery && quote?.is_rental ? delivery.rowLabel : 'Est. Delivery'}
                    </span>
                    <span className="font-bold text-theme-dark dark:text-neutral-100">
                      {deliveryOption ? (
                        deliveryPriceLabel(deliveryOption)
                      ) : delivery?.kind === 'price' ? (
                        formatMoney(delivery.amount)
                      ) : (
                        <a href={`tel:${SITE.telephone}`} className="text-theme-primary underline">
                          {CALL_FOR_RATES}
                        </a>
                      )}
                    </span>
                  </div>
                  {(deliveryOption ? deliveryOption.cost > 0 : delivery?.kind === 'price') && (
                    <p className="mt-0.5 text-xs text-theme-muted dark:text-neutral-500">
                      Billed after your order — not included in the total charged today.
                    </p>
                  )}
                </div>
              )}
              <div className="flex justify-between border-t border-theme-border pt-3 dark:border-neutral-700">
                <span className="text-base font-extrabold text-theme-dark dark:text-neutral-100">Total</span>
                <span className="text-lg font-extrabold text-theme-dark dark:text-neutral-100">
                  {total !== null ? formatMoney(total) : quoteChecking ? 'Calculating…' : '—'}
                </span>
              </div>
              {/* Tax and total come from the backend, which prices only an
                  address with a ZIP: say so rather than leave bare dashes. */}
              {total === null && !quoteChecking && !pricedZip && !deliveryRefusal && (
                <p className="text-xs text-theme-muted dark:text-neutral-500">
                  Enter your ZIP code to see sales tax and your total.
                </p>
              )}
            </div>

            {deliveryNotice && (
              <div
                role="alert"
                className="mt-4 flex gap-2 rounded-md bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p>
                  {deliveryNotice} Call us at{' '}
                  <a href="tel:8889779085" className="underline">
                    (888) 977-9085
                  </a>
                  .
                </p>
              </div>
            )}

            <p className="mt-4 text-sm text-theme-mid dark:text-neutral-400">
              Want faster service?{' '}
              <a href="tel:8889779085" className="font-bold text-theme-primary underline underline-offset-2 hover:decoration-2 dark:text-red-400">
                Give us a ring!
              </a>{' '}
              Don&apos;t forget to ask about specials in your area to see if you can save even more.
            </p>

            <button
              type="button"
              onClick={() => setShowIntlNote((s) => !s)}
              className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-theme-mid transition-colors hover:text-theme-primary dark:text-neutral-300 dark:hover:text-red-400"
            >
              Shipping Internationally? <Info className="h-3.5 w-3.5" />
            </button>
            {showIntlNote && (
              <p className="mt-2 rounded-md bg-theme-subtle p-3 text-xs text-theme-mid dark:bg-neutral-800 dark:text-neutral-400">
                International delivery is available on a case-by-case basis. Call us at{' '}
                <a href="tel:8889779085" className="font-semibold text-theme-primary dark:text-red-400">
                  (888) 977-9085
                </a>{' '}
                for a custom quote.
              </p>
            )}

            {/* Place Order lives at the end of the Payment section below, not
                here — it depends on the card form, delivery confirmation and
                terms checkbox, all of which render after this summary. */}

            <div className="mt-6 border-t border-theme-border pt-5 text-center dark:border-neutral-700">
              <p className="text-lg font-extrabold tracking-tight text-theme-dark dark:text-neutral-100">
                Question About Your Order?
              </p>
              <a
                href="tel:18889779085"
                className="mt-1 block text-sm font-bold text-theme-primary underline underline-offset-2 hover:decoration-2 dark:text-red-400"
              >
                Call us at 1-888-977-9085
              </a>
              <p className="text-xs text-theme-muted dark:text-neutral-400">
                Monday to Friday 6 am to 5 pm PST
              </p>
            </div>
          </section>

          {/* Delivery Requirement + Payment */}
          <section
            aria-labelledby="delivery-heading"
            className="overflow-hidden rounded-lg border border-theme-border bg-theme-bg dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="p-6">
              <h2
                id="delivery-heading"
                className="mb-5 text-2xl font-extrabold tracking-tight text-theme-primary dark:text-red-400"
              >
                Delivery Requirement
              </h2>

              <div className="mb-5">
                <Label required>Door Direction</Label>
                <div className="mt-2 space-y-2">
                  {(['CAB', 'REAR'] as const).map((dir) => (
                    <label
                      key={dir}
                      className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-theme-dark dark:text-neutral-200"
                    >
                      <input
                        type="radio"
                        name="doorDirection"
                        checked={doorDirection === dir}
                        onChange={() => setDoorDirection(dir)}
                        className="h-4 w-4 accent-theme-primary"
                      />
                      {dir}
                      <span
                        title={
                          dir === 'CAB'
                            ? 'Door faces the direction the truck cab is facing'
                            : 'Door faces the direction opposite the truck cab'
                        }
                      >
                        <Info className="h-3.5 w-3.5 text-theme-muted dark:text-neutral-500" />
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-theme-mid dark:text-neutral-300">
                  <input
                    type="checkbox"
                    checked={confirmDelivery}
                    onChange={(e) => setConfirmDelivery(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-theme-primary"
                  />
                  <span>
                    I confirm that I have read the{' '}
                    <Link href="/shipping-policy" target="_blank" rel="noopener noreferrer" className="font-bold text-theme-primary underline underline-offset-2 hover:decoration-2 dark:text-red-400">
                      Delivery Requirement
                    </Link>{' '}
                    and that the delivery site is suitable for delivery of the container(s)/equipment{' '}
                    <span className="text-theme-primary dark:text-red-400">*</span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 text-sm text-theme-mid dark:text-neutral-300">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-theme-primary"
                  />
                  <span>
                    I have read and agree to the website{' '}
                    <Link href="/terms-and-conditions" target="_blank" rel="noopener noreferrer" className="font-bold text-theme-primary underline underline-offset-2 hover:decoration-2 dark:text-red-400">
                      terms and conditions
                    </Link>{' '}
                    and{' '}
                    <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-bold text-theme-primary underline underline-offset-2 hover:decoration-2 dark:text-red-400">
                      privacy policy
                    </Link>{' '}
                    <span className="text-theme-primary dark:text-red-400">*</span>
                  </span>
                </label>
              </div>
            </div>

            {/* Payment header bar */}
            <div className="bg-theme-dark px-6 py-3 dark:bg-black">
              <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-white">
                <Lock className="h-4 w-4" /> Payment
              </p>
            </div>

            {/*
              Card form commented out on 2026-10-12, not deleted.

              Payment moved to a page the backend owns: Place Order records a
              pending order and the browser is redirected to the link that
              comes back. Nothing is collected here any more, so an empty card
              form would only be something to fill in twice.

              Restoring it means uncommenting this, the import, the ref and
              the `paymentReady` state above, and the nonce/payer half of
              `handlePlaceOrder` — all four are commented rather than removed
              so that is one revert rather than a rebuild.

              <div className="p-6">
                <BraintreeDropIn ref={dropinRef} onStatusChange={(s) => setPaymentReady(s === 'ready')} />
              </div>
            */}

            {/*
              Nothing rendered for reCAPTCHA: v3 is invisible and shows
              its own floating badge. The token is fetched in
              handlePlaceOrder.
            */}

            {/* Privacy note */}
            <div className="flex items-start gap-2.5 bg-theme-subtle p-6 dark:bg-neutral-800/50">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-theme-muted dark:text-neutral-500" />
              <p className="text-xs text-theme-muted dark:text-neutral-400">
                Your personal data will be used to process your order, support your experience
                throughout this website, and for other purposes described in our{' '}
                <Link href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-semibold text-theme-primary underline underline-offset-2 hover:decoration-2 dark:text-red-400">
                  privacy policy
                </Link>
                .
              </p>
            </div>

            {/* Submit — last element on the page, after every prerequisite it
                validates (delivery confirmation, terms). The error
                blocks travel with it so failures surface next to the action. */}
            <div className="p-6">
              {attempted && !detailsComplete && !orderComplete && (
                <div className="mb-4 flex items-center gap-2 rounded-md bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  Please complete all required fields above.
                </div>
              )}

              {attempted && detailsComplete && deliveryBlocked && deliveryNotice && !quoteChecking && (
                <div
                  role="alert"
                  className="mb-4 flex items-center gap-2 rounded-md bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {deliveryNotice}
                </div>
              )}

              {submitError && (
                <div className="mb-4 flex items-center gap-2 rounded-md border border-theme-primary/30 bg-theme-primary-light p-3 text-xs font-semibold text-theme-primary dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {submitError}
                </div>
              )}

              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={orderComplete || submitting || quoteChecking}
                className={`w-full rounded-md py-3.5 text-base font-extrabold uppercase tracking-wide text-white transition-all disabled:cursor-not-allowed ${
                  orderComplete
                    ? 'cursor-default bg-theme-success-dark'
                    : 'bg-theme-primary hover:-translate-y-0.5 hover:bg-theme-primary-dark hover:shadow-lg hover:shadow-theme-primary/25 disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-none'
                }`}
              >
                {orderComplete ? (
                  <span className="flex items-center justify-center gap-2">
                    <CheckCircle2 className="h-5 w-5" /> Order Placed — Confirmation Sent!
                  </span>
                ) : redirecting ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin" /> Redirecting to Secure Payment…
                  </span>
                ) : submitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin" /> Placing Order…
                  </span>
                ) : quoteChecking ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin" /> {hasContainer ? 'Checking delivery…' : 'Updating total…'}
                  </span>
                ) : (
                  'Place Order'
                )}
              </button>

              {!orderComplete && (
                <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-xs text-theme-muted dark:text-neutral-400">
                  <Lock className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {/* True whether or not this domain goes on to the payment page
                        (Admin → Checkout): the page is prerendered, so it cannot ask. */}
                    Placing your order doesn&apos;t charge your card. We&apos;ll email your order confirmation
                    with the next steps for payment.
                  </span>
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
