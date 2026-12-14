'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CircleArrowRight, Loader2, LocateFixed, MapPin } from 'lucide-react'
import { useZipLookup } from '@/hooks/useGeoapify'
import type { GeoapifyResult } from '@/hooks/useGeoapify'
import { ROUTES } from '@/config/routes'
import { withTrailingSlash } from '@/lib/trailingSlash'

/**
 * The depot finder: a ZIP, its suggestions, and the listing for whichever one
 * is chosen.
 *
 * Built on `useZipLookup` (hooks/useGeoapify.ts), like every ZIP box: it
 * starts from the visitor's saved or detected location, suggests only for what
 * they type, resolves a submit without a pick, and handles "use my current
 * location". What is particular to this box is only where a pick leads: the
 * listing for that ZIP and depot.
 *
 * Shared since the refurbished and cargo-worthy pages, where it stands in for
 * WordPress's store-locator shortcode; on the for-sale and rental pages, for
 * their "instant pricing" ZIP boxes (`ptype`, `submitLabel`). `tone` decides
 * "Use my current location": white on a dark or photo band, red on white.
 */
type Props = {
  /** Which listing a pick opens: buy (the default) or rental. */
  ptype?: 'buy' | 'rental'
  /** `onDark` (the default) for a dark or photo band; `onLight` for a white section. */
  tone?: 'onDark' | 'onLight'
  /** A worded submit button, as some WordPress boxes have ("Get Instant Local Pricing"). Without it, the icon alone. */
  submitLabel?: string
  placeholder?: string
  /** The box's width and placement; replaces the default `w-full max-w-md` (the rental steps' wider, centred box). */
  className?: string
}

export function LocationSearch({ ptype = 'buy', tone = 'onDark', submitLabel, placeholder = 'Enter your Zip/Postal Code', className = 'w-full max-w-md' }: Props = {}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  // Prefill from the saved / detected location, typed-only suggestions,
  // "use my current location": all in the shared hook.
  const {
    value: zip,
    setValue: setZip,
    showResult,
    edited,
    results,
    loading,
    error,
    clear,
    selectResult,
    resolveValue,
    locateMe,
    locating,
  } = useZipLookup({ type: 'postcode', countries: 'us,ca', debounceMs: 300, limit: 5 })

  // Ids from useId, so two boxes on one page (the rental and for-sale pages
  // have one in a band and one beside the steps) never share one.
  const inputId = useId()
  const listboxId = useId()
  const noticeId = useId()
  const showDropdown = open && (results.length > 0 || loading || !!error)

  /**
   * One suggestion means there is nothing to choose, so choose it — but only
   * as the suggestions *arrive* for what the visitor typed, with the list open,
   * and once per place.
   *
   * Runs on `results` alone, never on `open`. With `open` as a trigger, a
   * single suggestion that landed after the visitor clicked away sat waiting,
   * and the next click into the box — meant to edit the text — chose it and
   * left the page. Focusing the box must only open the list.
   */
  const autoSelected = useRef<string | null>(null)
  useEffect(() => {
    if (!edited || !open || results.length !== 1) return
    if (autoSelected.current === results[0].placeId) return
    autoSelected.current = results[0].placeId
    handleSelect(results[0])
    // handleSelect is stable enough for this purpose and re-creating the effect
    // on every render would re-fire the navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results])

  function goToListing(postcode: string, depot: string) {
    const params = new URLSearchParams({ zipcode: postcode, location: depot, ptype })
    router.push(withTrailingSlash(`${ROUTES.PLP}?${params}`))
  }

  function handleSelect(result: GeoapifyResult) {
    // False when the cart holds a container from another depot: the conflict
    // prompt is already showing, and navigating would carry the visitor off to
    // a listing for a location change that has not happened.
    if (!selectResult(result, () => handleSelect(result))) return

    setNotice(null)
    showResult(result)
    setOpen(false)
    goToListing(result.postcode || zip.trim(), result.nearestLocation ?? result.formatted)
  }

  /** Submitted without picking a suggestion: what was typed, or the prefilled location. */
  async function handleSubmit() {
    if (!zip.trim() || busy) return

    setOpen(false)
    setNotice(null)
    setBusy(true)
    try {
      const match = await resolveValue()
      if (match) {
        handleSelect(match)
        return
      }
      setNotice('We could not find that ZIP or postal code. Please check it and try again.')
    } finally {
      setBusy(false)
    }
  }

  async function handleUseMyLocation() {
    if (busy || locating) return
    setNotice(null)
    const outcome = await locateMe()
    if (outcome.result) {
      handleSelect(outcome.result)
      return
    }
    setNotice(
      outcome.reason === 'unknown'
        ? 'We do not have your location yet. Please enter your ZIP or postal code.'
        : 'We could not find that ZIP or postal code. Please check it and try again.',
    )
  }

  return (
    <div className={className}>
      <form
        role="search"
        aria-label="Find shipping containers near a location"
        onSubmit={(e) => {
          e.preventDefault()
          void handleSubmit()
        }}
        className={`relative flex w-full items-stretch rounded-md bg-white dark:bg-neutral-100 ${tone === 'onLight' ? 'border border-neutral-300 shadow-sm dark:border-transparent' : 'shadow-lg'}`}
      >
        {/*
          A label, not a placeholder standing in for one. Placeholder text
          disappears the moment someone types, which leaves anyone who looks
          away mid-entry — and every screen reader — with an unlabelled box.
        */}
        <label htmlFor={inputId} className="sr-only">
          ZIP or postal code
        </label>

        <input
          id={inputId}
          name="location"
          value={zip}
          onChange={(e) => {
            setZip(e.target.value)
            setOpen(true)
            setNotice(null)
          }}
          onFocus={() => setOpen(true)}
          // Delayed: a click on a suggestion lands after blur, and closing the
          // list immediately would remove the thing being clicked.
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false)
              clear()
            }
          }}
          type="text"
          inputMode="numeric"
          maxLength={10}
          autoComplete="postal-code"
          placeholder={placeholder}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-describedby={notice ? noticeId : undefined}
          className="min-w-0 flex-1 rounded-l-md bg-transparent px-4 py-3.5 text-sm text-theme-dark
                     placeholder:text-theme-muted focus:outline-none sm:text-base"
        />

        <button
          type="submit"
          disabled={busy || locating}
          // The icon is the whole control, so the name has to come from
          // somewhere a pointer user never sees.
          aria-label={submitLabel ? undefined : 'Search this location'}
          className="flex shrink-0 items-center justify-center rounded-r-md bg-theme-primary px-4 text-white
                     transition-colors hover:bg-theme-primary-dark disabled:cursor-not-allowed disabled:opacity-80
                     focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
        >
          {busy || locating ? (
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
          ) : (
            <CircleArrowRight className="h-6 w-6" aria-hidden />
          )}
          {submitLabel && <span className="ml-2 hidden text-sm font-bold sm:inline">{submitLabel}</span>}
          {submitLabel && <span className="sr-only sm:hidden">{submitLabel}</span>}
        </button>

        {showDropdown && (
          <ul
            id={listboxId}
            role="listbox"
            className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-theme-border
                       bg-white text-left shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
          >
            {loading && results.length === 0 && (
              <li className="px-3 py-2.5 text-sm text-theme-muted dark:text-neutral-400">Searching…</li>
            )}
            {error && !loading && (
              <li className="px-3 py-2.5 text-sm text-theme-primary dark:text-red-400">{error}</li>
            )}
            {results.map((r) => (
              <li key={r.placeId} role="option" aria-selected={false}>
                {/*
                  `onMouseDown`, not `onClick`: blur fires first on a click and
                  would close the list before the click landed.
                */}
                <button
                  type="button"
                  onMouseDown={() => handleSelect(r)}
                  className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left text-sm transition-colors
                             hover:bg-theme-subtle dark:hover:bg-neutral-800"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-theme-primary dark:text-red-400" aria-hidden />
                  <span>
                    <span className="font-semibold text-theme-dark dark:text-gray-100">{r.formatted}</span>
                    <span className="block text-[11px] text-theme-muted dark:text-neutral-400">{r.country}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>

      {/*
        `role="alert"` so a screen reader hears the failure without having to
        go looking for it — the input that caused it keeps focus.
      */}
      {notice && (
        <p
          id={noticeId}
          role="alert"
          className="mt-2 rounded-md bg-black/50 px-3 py-2 text-xs font-semibold text-white backdrop-blur-[2px] sm:text-sm"
        >
          {notice}
        </p>
      )}

      {/*
        Centred under the input, as in the design. The hero's own content is
        left-aligned; this sits inside that left-aligned block, so centring it
        here is a property of the component rather than of the hero.
      */}
      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={() => void handleUseMyLocation()}
          disabled={busy || locating}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors
                      disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-sm ${
                        tone === 'onLight'
                          ? 'border-theme-primary text-theme-primary hover:bg-theme-primary/5 focus-visible:outline-theme-primary dark:border-red-400 dark:text-red-400 dark:hover:bg-red-400/10'
                          : 'border-white/70 text-white backdrop-blur-[2px] hover:border-white hover:bg-white/10 focus-visible:outline-white'
                      }`}
        >
          <LocateFixed className="h-4 w-4 shrink-0" aria-hidden />
          Use my current location
        </button>
      </div>
    </div>
  )
}
