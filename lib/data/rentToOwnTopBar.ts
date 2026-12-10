/**
 * The yellow announcement bar above the site header on this page only
 * (components/layout/TopBar.tsx), in place of the site's black one. 2026
 * redesign, docs/reference/rent-to-own-financing-page.md §4.1.
 *
 * Its own file, not rentToOwnContent.ts: the top bar is on every page, so
 * whatever it imports ships with every page.
 */
export const RTO_TOP_BAR = {
  text: 'No Credit Check! Everyone Qualifies. + 33% Early Payoff Discount',
} as const
