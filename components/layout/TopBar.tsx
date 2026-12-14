import { HoverPrefetchLink as Link } from "@/components/shared/HoverPrefetchLink";
import { ROUTES } from "@/config/routes";
import { RTO_TOP_BAR } from "@/lib/data/rentToOwnTopBar";
import { getRentalTopBar } from "@/services/rentalPage.service";
import type { RentalTopBarProps } from "@/types/rentalPage";

/**
 * The bar above the site header. Most pages get the black one (stock notes and
 * My Account); the rent-to-own and rental pages have their own yellow
 * announcement bars (2026 redesign: docs/reference/rent-to-own-financing-page.md
 * §4.1, docs/reference/shipping-container-rental-page.md §4.1).
 *
 * The layout renders it once for every page and the page cannot reach above
 * <main>, so every bar is here and CSS picks one (the `body:has(...)` classes
 * below): a page that renders <TopBarMarker bar="rto" /> gets the rent-to-own
 * bar, and so on. Not the address (usePathname): on a dynamic route that waits
 * for the request, so the black bar would show first and the yellow one swap
 * in. This way every bar is in the prebuilt HTML, with no request, no swap and
 * no layout shift.
 *
 * The rental bar's words and colours come from Admin → Rental Page
 * (getRentalTopBar: cached, its own tag, so editing the rest of that page
 * doesn't refresh every page on the site).
 */
export async function TopBar() {
  const rental = await getRentalTopBar();
  return (
    <>
      <div className="[body:has([data-top-bar])_&]:hidden">
        <DefaultTopBar />
      </div>
      <div className="hidden [body:has([data-top-bar=rto])_&]:block">
        <AnnouncementBar text={RTO_TOP_BAR.text} background="#F4BE3C" textColor="#1A1A1A" />
      </div>
      <div className="hidden [body:has([data-top-bar=rental])_&]:block">
        <AnnouncementBar {...rental} />
      </div>
    </>
  );
}

/**
 * Rendered anywhere in a page, it gives that page its own bar (the page and its
 * admin preview). `none` hides every bar: the rental preview draws its draft
 * bar itself.
 */
export function TopBarMarker({ bar }: { bar: "rto" | "rental" | "none" }) {
  return <span data-top-bar={bar} hidden />;
}

/** The rent-to-own page's marker (kept for its callers). */
export function RtoTopBarMarker() {
  return <TopBarMarker bar="rto" />;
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
 * A coloured bar, the offer centred, My Account at the right. On a phone the
 * offer stays (it is the point of the bar), left-aligned and allowed to wrap.
 *
 * My Account takes the text colour, not white as in the designs: white on the
 * yellow is about 1.7:1, under the 4.5:1 the site keeps for Lighthouse
 * accessibility 100.
 */
export function AnnouncementBar({ text, background, textColor }: RentalTopBarProps) {
  return (
    <div style={{ backgroundColor: background, color: textColor }} className="px-[5%] py-2 flex items-center justify-between gap-3 sm:grid sm:grid-cols-[1fr_auto_1fr]">
      <span aria-hidden className="hidden sm:block" />
      <p className="text-[12px] font-bold leading-snug sm:text-center sm:text-[15px]">{text}</p>
      <div className="flex shrink-0 justify-end">
        <Link href={ROUTES.ACCOUNT.ROOT} className="text-[12px] font-medium text-current underline-offset-2 transition-colors hover:underline sm:text-sm">
          {MY_ACCOUNT}
        </Link>
      </div>
    </div>
  );
}
