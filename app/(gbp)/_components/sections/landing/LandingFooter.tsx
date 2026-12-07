import Link from "next/link";
import { withTrailingSlash } from "@/lib/trailingSlash";

/**
 * The minimal footer (`footer.style: 'minimal'`): no navigation, only what an
 * ad landing page must carry (the company, the address, and the privacy policy
 * ad platforms ask for). The bottom padding keeps it clear of the phone's call
 * bar.
 */
export function LandingFooter({ addressLine, showAddress }: { addressLine: string; showAddress: boolean }) {
  return (
    <footer className="bg-neutral-900 px-[5%] pt-6 pb-20 text-center text-sm text-neutral-300 md:pb-6">
      <p>
        &copy; On-Site Storage Solutions
        {showAddress && addressLine ? <> &middot; {addressLine}</> : null}
      </p>
      <p className="mt-1">
        <Link href={withTrailingSlash("/privacy-policy")} className="underline underline-offset-2 hover:text-white">
          Privacy Policy
        </Link>
      </p>
    </footer>
  );
}
