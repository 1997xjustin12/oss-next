"use client";

import { HERO_FORM_ID } from "./landingPhone";

/**
 * "Get Free Quote" on a container card: smooth-scrolls back up to the hero's
 * form and puts the cursor in its first field (client brief, point 5).
 */
export function ScrollToQuoteButton({ label = "Get Free Quote", container }: { label?: string; container: string }) {
  function onClick() {
    const target = document.getElementById(HERO_FORM_ID);
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    target.querySelector<HTMLInputElement>("input[name='First Name']")?.focus({ preventScroll: true });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${container}`}
      className="w-full rounded-md bg-theme-primary px-5 py-3 text-base font-bold text-white transition-colors hover:bg-theme-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-primary"
    >
      {label}
    </button>
  );
}
