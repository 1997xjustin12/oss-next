import { Phone } from "lucide-react";

/**
 * The call bar fixed to the bottom of a phone's screen (the template's
 * `footer.callBar`). Hidden from `md` up, where the header's call button stays
 * in view. The minimal footer leaves room for it.
 */
export function StickyCallBar({ phone, telHref }: { phone: string; telHref: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-black/10 bg-theme-primary pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.2)] md:hidden">
      <a
        href={telHref}
        className="flex items-center justify-center gap-2 py-3.5 text-lg font-bold text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
      >
        <Phone aria-hidden className="h-5 w-5" />
        Call Now: {phone}
      </a>
    </div>
  );
}
