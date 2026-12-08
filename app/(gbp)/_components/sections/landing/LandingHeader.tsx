import Image from "next/image";
import { GoogleReviewsBadge } from "@/components/shared/GoogleReviewsBadge";
import { CallButton } from "./CallButton";
import type { GbpImage } from "@/types/gbp";

type Props = {
  logo: GbpImage;
  phone: string;
  telHref: string;
  showCallButton: boolean;
  /** The page's own home (`/get/`), which the logo links to. */
  homeHref: string;
};

/**
 * The minimal header (`header.style: 'minimal'`, the client's brief, point
 * 1): the logo on the left, the Google rating (not a link) and the call
 * button on the right. No menu and no search. The logo links to the page's
 * own home (`/get/`, which get.onsitestorage.com serves as `/`), never to the
 * main site. A plain <a>, so the subdomain worker can rewrite it.
 */
export function LandingHeader({ logo, phone, telHref, showCallButton, homeHref }: Props) {
  return (
    <header className="border-b border-neutral-200 bg-[var(--gbp-header-bg,#ffffff)] px-[5%] py-3">
      <div className="flex items-center justify-between gap-3">
        <a href={homeHref} aria-label="On-Site Storage Solutions, home" className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gbp-brand,#C60C29)]">
          <Image src={logo.src} alt="On-Site Storage Solutions" width={logo.width} height={logo.height} preload sizes="180px" className="h-9 w-auto sm:h-12" />
        </a>
        <div className="flex items-center gap-4">
          <GoogleReviewsBadge showRating size="sm" linked={false} className="hidden sm:flex" />
          {showCallButton && <CallButton phone={phone} telHref={telHref} label="" className="px-3 py-2 text-sm sm:px-5 sm:py-2.5 sm:text-base" />}
        </div>
      </div>
    </header>
  );
}
