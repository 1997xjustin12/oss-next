import Link from "next/link";
import { withTrailingSlash } from "@/lib/trailingSlash";

/**
 * A minimal footer: no navigation, only what an ad landing page must carry
 * (the company, and the privacy policy that ad platforms ask for). The bottom
 * padding keeps it clear of the phone's sticky call bar.
 */
export function LandingFooter() {
  return (
    <footer className="bg-neutral-900 px-[5%] pt-6 pb-20 text-center text-sm text-neutral-300 md:pb-6">
      <p>&copy; On-Site Storage Solutions &middot; PO Box 1051, Wildomar, CA 92595</p>
      <p className="mt-1">
        <Link href={withTrailingSlash("/privacy-policy")} className="underline underline-offset-2 hover:text-white">
          Privacy Policy
        </Link>
      </p>
    </footer>
  );
}
