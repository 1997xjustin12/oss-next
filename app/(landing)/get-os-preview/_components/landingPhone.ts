/** A call button's number: shown, and dialled. */
export type LandingPhone = { display: string; tel: string };

/**
 * The number every call button shows and dials comes from the `/get` GBP
 * record (the old get-os page's number, lib/data/gbpPages.ts), so an admin
 * change there reaches this page. This is only the fallback if that record
 * can't be read.
 */
export const FALLBACK_LANDING_PHONE: LandingPhone = { display: "(888) 667-4834", tel: "+18886674834" };

/** The quote form the "Get Free Quote" buttons scroll back up to. */
export const HERO_FORM_ID = "hero-quote";
