import Image from "next/image";
import type { ReactNode } from "react";
import { MINIMAL_FOOTER_TEXT } from "@/lib/data/gbpTemplate";
import type { GbpPage, GbpTemplate } from "@/types/gbp";

type Props = {
  contact: GbpPage["contact"];
  telHref: string;
  options: GbpTemplate["footer"];
};

const LINE = "flex items-center gap-2.5 text-sm text-[#8a8a8a] sm:text-[15px]";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" className="shrink-0 fill-[var(--gbp-brand,#C60C29)]" aria-hidden="true">
      {children}
    </svg>
  );
}

/**
 * The minimal footer (`footer.style: 'minimal'`) for the ad landing pages, in
 * the look of the main site footer's brand column: logo, text, phone, email, address and
 * hours. Text, phone, email and address are the template's own (editable in
 * the admin), each falling back to the page's when empty; the show switches apply.
 * No link to another page, so a visitor from an ad stays on it; phone and
 * email still call and write. The bottom padding keeps it clear of the
 * phone's call bar.
 */
/** `tel:` for a number as typed: 10 digits are a North American number. */
function telFor(phone: string): string {
  const digits = phone.replace(/D/g, "");
  return `tel:${digits.length === 10 ? `+1${digits}` : `+${digits}`}`;
}

export function LandingFooter({ contact, telHref, options }: Props) {
  // The footer's own details (Admin → GBP → template → Footer); empty keeps the page's.
  const phone = options.phone?.trim() || contact.phone;
  const email = options.email?.trim() || contact.email;
  const address = options.address?.trim() || contact.addressLine;
  const text = options.text ?? MINIMAL_FOOTER_TEXT;
  return (
    <footer className={`bg-theme-footer px-[5%] pt-10 ${options.callBar ? "pb-24 md:pb-10" : "pb-10"}`}>
      {/* Unoptimized, as in the main footer: the file is already the right size. */}
      <Image src="/images/logo/oss-logo-290.webp" alt="On-Site Storage Solutions" width={145} height={40} unoptimized />
      {text.trim() && <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#8a8a8a] sm:text-[15px]">{text}</p>}
      <address className="mt-5 flex flex-col gap-3 not-italic">
        <a href={options.phone?.trim() ? telFor(phone) : telHref} className={`${LINE} w-fit transition-colors hover:text-white`}>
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
    </footer>
  );
}
