import Image from "next/image";
import type { ReactNode } from "react";
import { GET_POLICY_PAGES, GET_POLICY_PATH } from "@/config/routes";
import { MINIMAL_FOOTER_TEXT } from "@/lib/data/gbpTemplate";
import { telHrefFor } from "@/lib/gbp";
import type { GbpPage, GbpTemplate } from "@/types/gbp";

type Props = {
  contact: GbpPage["contact"];
  telHref: string;
  options: GbpTemplate["footer"];
  /** The page's own home (`/get/`), which the logo links to. */
  homeHref: string;
};

const LINE = "flex items-center gap-2.5 break-words text-sm text-[#8a8a8a] sm:text-[15px]";

/**
 * The policy pages under /get (config/routes.ts), so a visitor stays in the
 * Landing header and footer: the main footer's four links, at their /get addresses.
 *
 * Plain <a>, not <Link>, on purpose: get.onsitestorage.com is a Cloudflare
 * worker in front of /get that serves /get/privacy-policy/ as /privacy-policy/
 * and rewrites these hrefs in the HTML. A <Link> navigates client-side with
 * the href from its props, which the worker can't see, and would land on
 * get.onsitestorage.com/get/…; a plain link loads through the worker.
 */
const POLICY_LINKS = [
  { href: GET_POLICY_PATH("privacy"), label: GET_POLICY_PAGES.privacy.label },
  { href: GET_POLICY_PATH("terms"), label: GET_POLICY_PAGES.terms.label },
  { href: `${GET_POLICY_PATH("terms")}#refund-policy`, label: "Refunds And Returns" },
  { href: GET_POLICY_PATH("shipping"), label: GET_POLICY_PAGES.shipping.label },
];

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" className="shrink-0 fill-[var(--gbp-brand,#C60C29)]" aria-hidden="true">
      {children}
    </svg>
  );
}


/**
 * The minimal footer (`footer.style: 'minimal'`) for the ad landing pages, in
 * the look of the main site footer: the brand column (logo, text, phone, email,
 * address, hours) and the Policy column. Text, phone, email and address are the
 * template's own (editable in the admin), each falling back to the page's when
 * empty; the show switches apply. The only links to other pages are the logo
 * (the page's own home) and the /get policy pages, never the main site. Two columns from `sm` up, stacked on phones; the bottom padding keeps
 * it clear of the phone's call bar.
 */
export function LandingFooter({ contact, telHref, options, homeHref }: Props) {
  // The footer's own details (Admin → GBP → template → Footer); empty keeps the page's.
  const phone = options.phone?.trim() || contact.phone;
  const email = options.email?.trim() || contact.email;
  const address = options.address?.trim() || contact.addressLine;
  const text = options.text ?? MINIMAL_FOOTER_TEXT;
  return (
    <footer className={`bg-theme-footer px-[5%] pt-10 ${options.callBar ? "pb-24 md:pb-10" : "pb-10"}`}>
      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          {/* Unoptimized, as in the main footer: the file is already the right size. */}
          <a href={homeHref} aria-label="On-Site Storage Solutions, home" className="inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <Image src="/images/logo/oss-logo-290.webp" alt="On-Site Storage Solutions" width={145} height={40} unoptimized />
          </a>
          {text.trim() && <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#8a8a8a] sm:text-[15px]">{text}</p>}
          <address className="mt-5 flex flex-col gap-3 not-italic">
            <a href={options.phone?.trim() ? telHrefFor(phone) : telHref} className={`${LINE} w-fit transition-colors hover:text-white`}>
              <Icon>
                <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1v3.5a1 1 0 01-1 1A17 17 0 013 5a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z" />
              </Icon>
              {phone}
            </a>
            {options.showEmail && email && (
              <a href={`mailto:${email}`} className={`${LINE} w-fit transition-colors hover:text-white`}>
                <Icon>
                  <path d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                </Icon>
                {email}
              </a>
            )}
            {options.showAddress && address && (
              <span className={LINE}>
                <Icon>
                  <path d="M12 2a7 7 0 00-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z" />
                </Icon>
                {address}
              </span>
            )}
            {options.showHours && contact.hours && (
              <span className={LINE}>
                <Icon>
                  <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 10.41V7h-2v6.41l4.29 4.3 1.42-1.42L13 12.41z" />
                </Icon>
                Store Hours: {contact.hours}
              </span>
            )}
          </address>
        </div>

        <nav aria-label="Policies">
          <h2 className="text-sm font-bold uppercase tracking-[.06em] text-[#ccc] sm:text-[15px]">Policy</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {POLICY_LINKS.map(({ href, label }) => (
              <li key={label}>
                <a href={href} className="text-sm text-[#8a8a8a] transition-colors hover:text-white sm:text-[15px]">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
