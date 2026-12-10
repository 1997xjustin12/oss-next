import { HoverPrefetchLink as Link } from "@/components/shared/HoverPrefetchLink";
import { ROUTES } from "@/config/routes";
import { RTO_TOP_BAR } from "@/lib/data/rentToOwnTopBar";

/**
 * The bar above the site header. Most pages get the black one (stock notes and
 * My Account); the rent-to-own page has its own yellow announcement bar (2026
 * redesign, docs/reference/rent-to-own-financing-page.md §4.1).
 *
 * The layout renders it once for every page and the page cannot reach above
 * <main>, so both bars are here and CSS picks one (the `body:has(...)` classes
 * below): a page that renders <RtoTopBarMarker /> gets the yellow bar. Not the address
 * (usePathname): on a dynamic route that waits for the request, so the black
 * bar would show first and the yellow one swap in. This way both are in the
 * prebuilt HTML, with no request, no swap and no layout shift.
 */
export function TopBar() {
  return (
    <>
      <div className="[body:has([data-top-bar=rto])_&]:hidden">
        <DefaultTopBar />
      </div>
      <div className="hidden [body:has([data-top-bar=rto])_&]:block">
        <RentToOwnBar />
      </div>
    </>
  );
}

/** Rendered anywhere in a page, it gives that page the yellow rent-to-own bar (the page and its admin preview). */
export function RtoTopBarMarker() {
  return <span data-top-bar="rto" hidden />;
}

const MY_ACCOUNT = "My Account";

/** The black bar every other page has. */
function DefaultTopBar() {
  return (
    <div className="bg-black px-[5%] py-1.75 flex justify-between items-center gap-2">
      <div className="hidden sm:flex gap-5 flex-wrap">
        <span className="text-white/90 text-[12.5px] font-medium flex items-center gap-[5px]">
          <div className="h-1.5 w-1.5 rounded-full bg-green-500" /> 20ft and 40ft In Stock
        </span>
        <span className="text-white/90 text-[12.5px] font-medium flex items-center gap-[5px]">
          <div className="h-1.5 w-1.5 rounded-full bg-green-500" /> Reefer Containers Available
        </span>
        <span className="text-white/90 text-[12.5px] font-medium flex items-center gap-[5px]">
          <div className="h-1.5 w-1.5 rounded-full bg-green-500" /> Same-day Quotes
        </span>
      </div>
      <div className="flex items-center gap-4">
        <Link href={ROUTES.ACCOUNT.ROOT} className="text-white text-xs transition-colors hover:text-white/80">{MY_ACCOUNT}</Link>
      </div>
    </div>
  );
}

/**
 * Yellow, the offer centred, My Account at the right. On a phone the offer
 * stays (it is the point of the bar), left-aligned and allowed to wrap.
 *
 * My Account is dark, not white as in the design: white on this yellow is
 * about 1.7:1, under the 4.5:1 the site keeps for Lighthouse accessibility 100.
 */
function RentToOwnBar() {
  return (
    <div className="bg-[#F4BE3C] px-[5%] py-2 flex items-center justify-between gap-3 sm:grid sm:grid-cols-[1fr_auto_1fr]">
      <span aria-hidden className="hidden sm:block" />
      <p className="text-[12px] font-bold leading-snug text-[#1A1A1A] sm:text-center sm:text-[15px]">{RTO_TOP_BAR.text}</p>
      <div className="flex shrink-0 justify-end">
        <Link href={ROUTES.ACCOUNT.ROOT} className="text-[12px] font-medium text-[#1A1A1A] underline-offset-2 transition-colors hover:underline sm:text-sm">
          {MY_ACCOUNT}
        </Link>
      </div>
    </div>
  );
}
