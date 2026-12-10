"use client";

import { usePathname } from "next/navigation";
import { HoverPrefetchLink as Link } from "@/components/shared/HoverPrefetchLink";
import { ROUTES } from "@/config/routes";
import { RTO_TOP_BAR } from "@/lib/data/rentToOwnTopBar";

/**
 * The bar above the site header. Most pages get the black one (stock notes and
 * My Account); the rent-to-own page has its own yellow announcement bar (2026
 * redesign, docs/reference/rent-to-own-financing-page.md §4.1).
 *
 * A Client Component only to read the address: the layout renders it once for
 * every page, and the page cannot reach above <main> to replace it. Both bars
 * are plain markup, so this costs no request and no layout shift.
 */
export function TopBar() {
  const pathname = usePathname();
  const path = pathname.replace(/(.)\/+$/, "$1");
  // The admin preview (ADMIN_ROUTES.RTO_PAGE_PREVIEW, spelled out so config/admin
  // stays out of every page's JavaScript) shows the page with its bar.
  const rto = path === ROUTES.RENT_TO_OWN || path === "/admin-preview/rent-to-own";
  return rto ? <RentToOwnBar /> : <DefaultBar />;
}

const MY_ACCOUNT = "My Account";

function DefaultBar() {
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
