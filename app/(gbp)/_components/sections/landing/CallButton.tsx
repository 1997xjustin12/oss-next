import { Phone } from "lucide-react";

type Props = {
  /** As shown, e.g. `(888) 667-4834`. */
  phone: string;
  telHref: string;
  /** Words before the number. */
  label?: string;
  className?: string;
};

/** A call button that always shows the number it dials (the client's brief, point 4). */
export function CallButton({ phone, telHref, label = "Call Now:", className = "" }: Props) {
  return (
    <a
      href={telHref}
      className={`inline-flex items-center justify-center gap-2 rounded-md bg-theme-primary px-5 py-3 text-base font-bold text-white shadow-md transition-colors hover:bg-theme-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary sm:text-lg ${className}`}
    >
      <Phone aria-hidden className="h-5 w-5 shrink-0" />
      <span>
        {label} <span className="whitespace-nowrap">{phone}</span>
      </span>
    </a>
  );
}
