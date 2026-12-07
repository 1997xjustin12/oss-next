import Image from "next/image";
import { GoogleReviewsBadge } from "@/components/shared/GoogleReviewsBadge";
import { CallButton } from "./CallButton";
import type { LandingPhone } from "./landingPhone";

/**
 * The minimal header (client brief, point 1): the logo on the left, the
 * Google rating and the call button on the right. No menu, no search, and the
 * logo is not a link, so there is nothing to leave the page by.
 */
export function LandingHeader({ phone }: { phone: LandingPhone }) {
  return (
    <header className="border-b border-neutral-200 bg-white px-[5%] py-3">
      <div className="flex items-center justify-between gap-3">
        <Image
          src="/images/logo/oss-logo.webp"
          alt="On-Site Storage Solutions"
          width={500}
          height={138}
          preload
          className="h-9 w-auto sm:h-12"
        />
        <div className="flex items-center gap-4">
          <GoogleReviewsBadge showRating size="sm" linked={false} className="hidden sm:flex" />
          <CallButton phone={phone} label="" className="px-3 py-2 text-sm sm:px-5 sm:py-2.5 sm:text-base" />
        </div>
      </div>
    </header>
  );
}
