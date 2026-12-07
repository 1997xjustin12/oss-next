import Image from "next/image";
import { GoogleReviewsBadge } from "@/components/shared/GoogleReviewsBadge";
import { CallButton } from "./CallButton";
import type { GbpImage } from "@/types/gbp";

type Props = { logo: GbpImage; phone: string; telHref: string; showCallButton: boolean };

/**
 * The minimal header (`header.style: 'minimal'`, the client's brief, point
 * 1): the logo on the left, the Google rating (not a link) and the call
 * button on the right. No menu, no search, and the logo is not a link, so
 * there is nothing to leave the page by.
 */
export function LandingHeader({ logo, phone, telHref, showCallButton }: Props) {
  return (
    <header className="border-b border-neutral-200 bg-[var(--gbp-header-bg,#ffffff)] px-[5%] py-3">
      <div className="flex items-center justify-between gap-3">
        <Image src={logo.src} alt="On-Site Storage Solutions" width={logo.width} height={logo.height} preload sizes="180px" className="h-9 w-auto sm:h-12" />
        <div className="flex items-center gap-4">
          <GoogleReviewsBadge showRating size="sm" linked={false} className="hidden sm:flex" />
          {showCallButton && <CallButton phone={phone} telHref={telHref} label="" className="px-3 py-2 text-sm sm:px-5 sm:py-2.5 sm:text-base" />}
        </div>
      </div>
    </header>
  );
}
