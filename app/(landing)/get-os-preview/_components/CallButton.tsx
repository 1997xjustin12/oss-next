import { Phone } from "lucide-react";
import type { LandingPhone } from "./landingPhone";

type Props = {
  phone: LandingPhone;
  /** Words before the number. */
  label?: string;
  className?: string;
};

/** A call button that always shows the number it dials (client brief, point 4). */
export function CallButton({ phone, label = "Call Now:", className = "" }: Props) {
  return (
    <a
      href={`tel:${phone.tel}`}
      className={`inline-flex items-center justify-center gap-2 rounded-md bg-theme-primary px-5 py-3 text-base font-bold text-white shadow-md transition-colors hover:bg-theme-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary sm:text-lg ${className}`}
    >
      <Phone aria-hidden className="h-5 w-5 shrink-0" />
      <span>
        {label} <span className="whitespace-nowrap">{phone.display}</span>
      </span>
    </a>
  );
}
