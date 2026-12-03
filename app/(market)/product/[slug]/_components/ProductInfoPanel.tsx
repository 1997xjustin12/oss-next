"use client";

import { useState, useMemo, useCallback, useRef } from "react";
import { containerLeadImage } from "@/lib/containerLeadImage";
import { usePdpMedia } from "@/context/PdpMediaContext";
import {
} from "lucide-react";
import type { ProductHit } from "@/types/product";
import { useAddContainerToCart } from "@/hooks/useAddContainerToCart";
import {
  getCustomFieldValue,
  isGenericDisplayHit,
  isInStockHit,
  lowestPrice,
} from "@/lib/pricing";
import { normaliseRating } from "@/lib/ratings";
import { GOOGLE_REVIEW_STATS, GOOGLE_REVIEWS_URL } from "@/config/reviews";
import { GuestLeadModal } from "@/components/cart/GuestLeadModal";
import type { QuoteLine } from "@/components/cart/GuestLeadModal";
import { getGuestLead, setGuestLead } from "@/lib/guestCapture";
import { saveQuote } from "@/lib/savedQuotes";
import type { GuestLead } from "@/lib/guestCapture";
import { Stars } from "@/components/product/Stars";
import { DeliveryZipCheck } from "./DeliveryZipCheck";
import { ZipGateModal } from "./ZipGateModal";
import { MobileAddToCartBar } from "./MobileAddToCartBar";
import type { LocationChangeStrategy } from "./DeliveryZipCheck";
import { CONTACT_NUMBER } from "@/lib/helpers";
import { HoverPrefetchLink as Link } from "@/components/shared/HoverPrefetchLink";
import { formatMoney } from "@/lib/formatters";
import { useDeliveryRates } from "@/hooks/useDeliveryRates";
import { useStoredZip } from "@/hooks/useStoredZip";
import { notifyVisitorZipChange } from "@/lib/visitorZip";
import { CALL_FOR_RATES, deliveryRowLabel, displayedDeliveryOption } from "@/lib/delivery";

// ─── option layer types ───────────────────────────────────────────────────────

type PriceTab = "buy" | "rent" | "rto";

type Selection = {
  tab: PriceTab;
  sizeIdx: number;
  condIdx: number;
  gradeIdx: number;
  rentTerm: string;
  rtoTerm: string;
};

type OptionEntry = {
  key: string;
  label: string;
  sublabel?: string;
  /**
   * Already formatted for display, including any "/mo" — rendered beside the
   * label in the size row. Absent when no variant backs this option, so the
   * column stays empty rather than showing a price that isn't real.
   */
  price?: string;
  active: boolean;
  available: boolean;
  onSelect: () => void;
};

type OptionsGroup = {
  id: string;
  title: string;
  layout: "grid-4" | "grid-3" | "grid-2" | "flex";
  /** Explanatory text for the group. Renders an info icon when set. */
  info?: string;
  options: OptionEntry[];
};

/**
 * The info icon beside a group title, carrying its explanation.
 *
 * A native `title` gives the hover tooltip for free, and `aria-label` plus
 * `tabIndex` make the same text reachable by keyboard and screen reader —
 * an icon whose meaning only appears on mouse hover is invisible to everyone
 * else. Swap in a styled popover later if the design calls for one; the text
 * already lives on the group object either way.
 */
function InfoHint({ text }: { text: string }) {
  return (
    <span
      tabIndex={0}
      // role="img": an aria-label is not allowed on a plain span.
      role="img"
      title={text}
      aria-label={text}
      className="inline-flex shrink-0 cursor-help align-middle text-theme-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary/40 rounded-full"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6.4165 6.12504H6.49984C6.77598 6.12504 6.99984 6.3489 6.99984 6.62504V8.54171C6.99984 8.81785 7.2237 9.04171 7.49984 9.04171H7.58317M6.99984 4.95837H7.00568"
          stroke="#222222"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M7.8102 11.5958C8.41372 11.4894 8.99038 11.2651 9.50724 10.9359C10.0241 10.6066 10.471 10.1787 10.8225 9.67673C11.1741 9.17473 11.4232 8.6084 11.5559 8.01009C11.6885 7.41178 11.702 6.79321 11.5956 6.18968C11.4892 5.58616 11.2649 5.0095 10.9357 4.49264C10.6064 3.97578 10.1785 3.52884 9.67653 3.17733C9.17452 2.82582 8.6082 2.57663 8.00989 2.44399C7.41158 2.31135 6.793 2.29785 6.18948 2.40427C5.58595 2.51069 5.0093 2.73494 4.49244 3.06421C3.97558 3.39349 3.52863 3.82135 3.17713 4.32335C2.82562 4.82536 2.57643 5.39168 2.44379 5.98999C2.31115 6.5883 2.29765 7.20688 2.40407 7.8104C2.51049 8.41393 2.73473 8.99058 3.06401 9.50744C3.39329 10.0243 3.82114 10.4712 4.32315 10.8228C4.82515 11.1743 5.39148 11.4234 5.98979 11.5561C6.5881 11.6887 7.20667 11.7022 7.8102 11.5958L7.8102 11.5958Z"
          stroke="#7E869E"
          strokeOpacity="0.25"
        />
      </svg>
    </span>
  );
}

// ─── CTA icons ────────────────────────────────────────────────────────────────
//
// Inline rather than from lucide-react because these are the design's own
// drawings. All three are decorative: each sits next to its button's text
// label, so `aria-hidden` keeps a screen reader from announcing them twice.
//
// Note the camelCase attributes. `stroke-width`, `stroke-linecap` and
// `stroke-linejoin` are invalid DOM properties that React warns about at
// runtime while TypeScript stays silent — the same trap the other SVGs in this
// file hit.

function CartIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 4H5.62563C6.193 4 6.47669 4 6.70214 4.12433C6.79511 4.17561 6.87933 4.24136 6.95162 4.31912C7.12692 4.50769 7.19573 4.7829 7.33333 5.33333L7.51493 6.05972C7.616 6.46402 7.66654 6.66617 7.74455 6.83576C8.01534 7.42449 8.5546 7.84553 9.19144 7.96546C9.37488 8 9.58326 8 10 8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M18 17H7.55091C7.40471 17 7.33162 17 7.27616 16.9938C6.68857 16.928 6.28605 16.3695 6.40945 15.7913C6.42109 15.7367 6.44421 15.6674 6.49044 15.5287C6.54177 15.3747 6.56743 15.2977 6.59579 15.2298C6.88607 14.5342 7.54277 14.0608 8.29448 14.0054C8.3679 14 8.44906 14 8.61137 14H14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5279 14H10.9743C9.75838 14 9.15042 14 8.68147 13.7246C8.48343 13.6083 8.30689 13.4588 8.15961 13.2825C7.81087 12.8652 7.71092 12.2655 7.51103 11.0662C7.30849 9.85093 7.20722 9.2433 7.44763 8.79324C7.54799 8.60536 7.68722 8.44101 7.85604 8.31113C8.26045 8 8.87646 8 10.1085 8H16.7639C18.2143 8 18.9395 8 19.2326 8.47427C19.5257 8.94854 19.2014 9.59717 18.5528 10.8944L18.1056 11.7889C17.5677 12.8647 17.2987 13.4026 16.8154 13.7013C16.3321 14 15.7307 14 14.5279 14Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="17" cy="20" r="1" fill="currentColor" />
      <circle cx="9" cy="20" r="1" fill="currentColor" />
    </svg>
  );
}

function QuoteIcon() {
  return (
    <svg
      width="13"
      height="16"
      viewBox="0 0 13 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1 4.6C1 3.33988 1 2.70982 1.24524 2.22852C1.46095 1.80516 1.80516 1.46095 2.22852 1.24524C2.70982 1 3.33988 1 4.6 1H7.9C9.16015 1 9.79015 1 10.2715 1.24524C10.6949 1.46095 11.0391 1.80516 11.2548 2.22852C11.5 2.70982 11.5 3.33988 11.5 4.6V14.5L6.25 11.5L1 14.5V4.6Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg
      width="12"
      height="14"
      viewBox="0 0 12 14"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M10.1336 9.44073L11.6542 11.5077C11.9487 11.908 11.863 12.4713 11.4626 12.7658C9.29838 14.358 6.29269 14.1165 4.41043 12.1991L4.3007 12.0874C2.88088 10.6411 1.67382 9.00034 0.715752 7.21436L0.641711 7.07634C-0.628409 4.70865 0.0357438 1.76733 2.20001 0.175136C2.60032 -0.119363 3.16358 -0.033586 3.45807 0.366725L4.97872 2.43373C5.30599 2.87859 5.21067 3.50454 4.7658 3.83182L3.32341 4.89295C3.05461 5.0907 2.94251 5.43826 3.04511 5.7558C3.63821 7.59142 4.81068 9.18515 6.38654 10.2978C6.65914 10.4903 7.02431 10.4867 7.29311 10.289L8.7355 9.22782C9.18037 8.90054 9.80632 8.99587 10.1336 9.44073Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * The solid handset beside the "Found it Cheaper?" number.
 *
 * Filled with `currentColor` rather than the design's #279ED4 literal: it sits
 * inside a link already set to that colour, so it follows if the link ever
 * changes instead of drifting to a hardcoded blue. Decorative — the number it
 * sits beside already says what the link does.
 */
function HandsetIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="18"
      viewBox="0 0 16 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M2.34873 0.755771L3.06468 0.206591C3.50289 -0.129547 4.13063 -0.0468012 4.46677 0.391411L6.7095 3.31518C7.04564 3.75339 6.96289 4.38113 6.52468 4.71727L4.4995 6.27071C4.16246 6.52925 4.02867 6.97445 4.16735 7.37595C4.96907 9.69696 6.50196 11.6953 8.53594 13.0711C8.88779 13.3091 9.35245 13.2953 9.68949 13.0367L11.7147 11.4833C12.1529 11.1471 12.7806 11.2299 13.1168 11.6681L15.3595 14.5919C15.6956 15.0301 15.6129 15.6578 15.1747 15.994L14.4587 16.5431C12.0895 18.3604 8.74461 18.1591 6.6105 16.0708L5.4955 14.9797C3.93782 13.4554 2.60469 11.7174 1.53612 9.81796L0.771221 8.45831C-0.692779 5.85594 -0.0204366 2.57309 2.34873 0.755771Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Digits only — `tel:` should not carry the display formatting. */
const CONTACT_TEL = `tel:${CONTACT_NUMBER.replace(/[^\d+]/g, "")}`;

/**
 * Upper bound on the quantity stepper.
 *
 * Not a stock limit — the cart has none — just a guard so holding the "+" key
 * can't run the subtotal into nonsense. Anyone genuinely buying more than this
 * is talking to sales, not clicking a stepper.
 */
const MAX_QUANTITY = 99;

// ─── static option definitions ────────────────────────────────────────────────

const sizes = [
  {
    name: "20' Standard",
    sizeKey: "20",
    highCube: false,
    desc: "160 sq ft · Most popular",
  },
  {
    name: "40' Standard",
    sizeKey: "40",
    highCube: false,
    desc: "320 sq ft · Double the space",
  },
  {
    name: "40' High Cube",
    sizeKey: "40",
    highCube: true,
    desc: "344 sq ft · Extra 1ft height",
  },
];

const conditions = [
  { name: "Used", desc: "Inspected & weather-tight · Best value" },
  { name: "New", desc: "One-trip · Like new condition" },
];

const grades = [
  { name: "AS IS", gradeKey: "AS IS", desc: "No certification · Sold as-is" },
  {
    name: "Wind & Water Tight",
    gradeKey: "Wind",
    desc: "Weather-sealed · Structurally sound",
  },
  {
    name: "Cargo Worthy",
    gradeKey: "Cargo",
    desc: "IICL certified · Ship-ready",
  },
  { name: "IICL", gradeKey: "IICL", desc: "Premium grade · Highest standard" },
];

/**
 * Selection type — how the container is picked at the depot.
 *
 * One entry on purpose. The catalogue's `selectionoptions` field does carry
 * "Exclusive Pool (EP)" and "You Pick (UP)", but between them they cover 10 of
 * 10,528 products, so offering all three showed one live button beside two
 * permanently disabled ones. This states the fulfilment method instead of
 * pretending it is a choice.
 *
 * Nothing reads the field any more, so a product that is genuinely EP or UP
 * will still display "First Off the Stack". If those ever become real
 * inventory, this needs to read `selectionoptions` again — and note that 9,981
 * of its values begin with a zero-width space (U+200B) and the same option is
 * spelled both "First off the Stack" and "First of the Stack", so match on the
 * bracketed code rather than the name.
 */
const RENT_TERMS = [
  { value: "12", label: "12 Months" },
  { value: "6", label: "6 Months" },
  { value: "3", label: "3 Months" },
];

const RTO_TERMS = [
  { value: "48", label: "48 Months" },
  { value: "36", label: "36 Months" },
  { value: "24", label: "24 Months" },
  { value: "12", label: "12 Months" },
];

// ─── index helpers ────────────────────────────────────────────────────────────

function sizeToIndex(size: string, height?: string): number {
  const s = size.toLowerCase();
  const h = (height ?? "").toLowerCase();
  if (
    s.includes("40") &&
    (h.includes("high") ||
      h.includes("hc") ||
      s.includes("high") ||
      s.includes("hc"))
  )
    return 2;
  if (s.includes("40")) return 1;
  return 0;
}

// Condition is its own field — never infer it from grade
function conditionToIndex(condition: string): number {
  const c = (condition ?? "").toLowerCase();
  return c.includes("new") || c.includes("one") || c.includes("trip") ? 1 : 0;
}

function gradeToGradeIndex(grade: string): number {
  const g = grade.toLowerCase();
  if (g.includes("iicl")) return 3;
  if (g.includes("cargo")) return 2;
  if (g.includes("wind") || g.includes("wwt") || g.includes("water")) return 1;
  return 0;
}

// ─── match predicates ─────────────────────────────────────────────────────────

function matchesSize(p: ProductHit, i: number): boolean {
  const entry = sizes[i];
  if (!entry) return false;
  const h = getCustomFieldValue(p, "height").toLowerCase();
  const isHC = h.includes("high") || h.includes("hc");
  const num = getCustomFieldValue(p, "length_width").match(/\d+/)?.[0] ?? "";
  return num === entry.sizeKey && isHC === entry.highCube;
}

function matchesCondition(p: ProductHit, i: number): boolean {
  const cond = conditions[i]?.name;
  const pc = getCustomFieldValue(p, "condition").toLowerCase();
  if (cond === "New")
    return pc.includes("new") || pc.includes("one") || pc.includes("trip");
  return !pc.includes("new") && !pc.includes("trip");
}

function matchesGrade(p: ProductHit, i: number): boolean {
  const entry = grades[i];
  if (!entry) return false;
  const pg = getCustomFieldValue(p, "grade").toLowerCase();
  const gk = entry.gradeKey.toLowerCase();
  if (gk === "as is")
    return pg.includes("as is") || pg.includes("as-is") || pg === "";
  if (gk === "wind")
    return pg.includes("wind") || pg.includes("wwt") || pg.includes("water");
  if (gk === "cargo") return pg.includes("cargo");
  if (gk === "iicl") return pg.includes("iicl");
  return false;
}

// custom_fields stores payment_term as a stringified list literal, e.g.
// "['12']" — pull out the first number rather than an exact string match.
function termMatch(v: ProductHit, termValue: string): boolean {
  return getCustomFieldValue(v, "payment_term").match(/\d+/)?.[0] === termValue;
}

function findBestMatch(
  pool: ProductHit[],
  sizeIdx: number,
  condIdx: number,
  gradeIdx: number,
): ProductHit | undefined {
  return (
    pool.find(
      (p) =>
        matchesSize(p, sizeIdx) &&
        matchesCondition(p, condIdx) &&
        matchesGrade(p, gradeIdx),
    ) ??
    pool.find((p) => matchesSize(p, sizeIdx) && matchesCondition(p, condIdx)) ??
    pool.find((p) => matchesSize(p, sizeIdx)) ??
    pool[0]
  );
}

// Prevents downstream dimensions from being left on a now-unavailable option
// when an upstream dimension changes (e.g. size → condition becomes invalid,
// or condition → grade becomes invalid). Runs before setSelection so the first
// click always lands in a consistent state.
function clampSelection(next: Selection, pool: ProductHit[]): Selection {
  // sizeIdx is the upstream dimension here — only the two downstream of it
  // get clamped, so it never gets reassigned.
  const { sizeIdx } = next;
  let { condIdx, gradeIdx } = next;

  const condValid = pool.some(
    (p) => matchesSize(p, sizeIdx) && matchesCondition(p, condIdx),
  );
  if (!condValid) {
    condIdx = conditions.findIndex((_, i) =>
      pool.some((p) => matchesSize(p, sizeIdx) && matchesCondition(p, i)),
    );
    if (condIdx === -1) condIdx = 0;
  }

  const gradeValid = pool.some(
    (p) =>
      matchesSize(p, sizeIdx) &&
      matchesCondition(p, condIdx) &&
      matchesGrade(p, gradeIdx),
  );
  if (!gradeValid) {
    gradeIdx = grades.findIndex((_, i) =>
      pool.some(
        (p) =>
          matchesSize(p, sizeIdx) &&
          matchesCondition(p, condIdx) &&
          matchesGrade(p, i),
      ),
    );
    if (gradeIdx === -1) gradeIdx = 0;
  }

  return { ...next, condIdx, gradeIdx };
}

// ─── option button ────────────────────────────────────────────────────────────

function OptionBtn({
  entry,
  className = "",
  group,
}: {
  entry: OptionEntry;
  className?: string;
  group?: string;
}) {
  return (
    <button
      type="button"
      disabled={!entry.available}
      onClick={entry.onSelect}
      // The selected option is a filled dark key and the rest are light
      // resting keys, so which one is chosen reads from across the page rather
      // than from a border colour. No lift on hover: these sit in tight rows of
      // three and four, and a translating neighbour makes the row feel loose.
      className={`rounded border px-2 py-1.5 transition-colors sm:rounded-[5px] sm:px-3.5 sm:py-2 ${className} ${
        !entry.available
          ? "cursor-not-allowed border-theme-border bg-theme-bg opacity-35"
          : entry.active
            ? // Phone: outlined red. Desktop: the Figma key — a flat #474747
              // face whose bevel is six inset shadows, two lighting the side
              // walls, one the top edge and one the bottom. The border goes
              // transparent because the spec carries its own 1px ring in that
              // stack; leaving one would double it.
              "border-theme-primary bg-theme-bg text-theme-primary sm:border-transparent sm:bg-[#474747] sm:text-white sm:shadow-[0_0_0_1px_rgba(71,71,71,0.10),inset_-2px_0_0_0_rgba(255,255,255,0.20),inset_2px_0_0_0_rgba(255,255,255,0.20),inset_0_4px_0_-1px_rgba(255,255,255,0.20),inset_0_-2px_0_1px_rgba(0,0,0,0.20),inset_0_0_0_0.5px_rgba(0,0,0,0.15)]"
            : "border-[#DEDEDE] bg-[#F5F5F5] text-[#3A3A3A] hover:bg-[#EBEBEB] sm:border-[#E4E4E4] sm:bg-linear-to-b sm:from-[#FDFDFD] sm:to-[#F1F1F1] sm:text-[#4A4A4A] sm:hover:from-[#F6F6F6] sm:hover:to-[#E9E9E9] dark:border-neutral-700 dark:bg-neutral-800 dark:text-gray-100"
      }`}
    >
      {/* Stacked on a phone, where the options sit in a wrapping row and a
          side-by-side label and price would not fit; side by side from sm up,
          which is how the desktop size row reads. */}
      {/* Stacked everywhere on a phone, where the options sit in a wrapping
          row. On desktop only the size row goes side by side: the grade row is
          four across, and putting a note beside the label there squeezed
          "Wind & Water Tight" onto three lines. */}
      <div
        className={`flex flex-col gap-0.5 ${
          group === "size"
            ? "sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            : "sm:items-center"
        }`}
      >
        <span
          className={`text-[12px] font-bold leading-tight sm:text-[13px] ${
            group === "size" ? "" : "sm:w-full sm:text-center"
          }`}
        >
          {entry.label}
        </span>
        {/* Red on the outlined phone key and gold on the filled desktop one,
            so the figure carries on whichever the selected button is; on the
            light keys it stays grey, where neither would have contrast. */}
        {entry.price && (
          <span
            className={`whitespace-nowrap text-[10px] font-semibold leading-tight sm:text-[13px] sm:font-bold ${
              entry.active && entry.available
                ? "text-theme-primary sm:text-[#F5A623]"
                : "text-[#666666] dark:text-gray-400"
            }`}
          >
            {entry.price}
          </span>
        )}
      </div>
    </button>
  );
}

// ─── component ────────────────────────────────────────────────────────────────

type Props = {
  product: ProductHit;
  categoryLabel: string;
  relatedProducts: ProductHit[];
  onVariantChange?: (product: ProductHit) => void;
  /** Passed straight to the ZIP field — see LocationChangeStrategy. */
  locationChange?: LocationChangeStrategy;
};

export function ProductInfoPanel({
  product,
  relatedProducts,
  onVariantChange,
  locationChange,
}: Props) {
  // A location conflict is shown by the global prompt — see CartLocationConflictHost.
  const { addContainerToCart } = useAddContainerToCart();

  // The currently matched product — starts as the page product, updates on every option change
  const [activeProduct, setActiveProduct] = useState<ProductHit>(product);
  // Admin → Container Media, for the mobile bar's picture.
  const pdpMedia = usePdpMedia();

  const [selection, setSelection] = useState<Selection>(() => ({
    tab:
      getCustomFieldValue(product, "payment_type") === "rental"
        ? "rent"
        : (getCustomFieldValue(product, "payment_type") as PriceTab) || "buy",
    sizeIdx: sizeToIndex(
      getCustomFieldValue(product, "length_width"),
      getCustomFieldValue(product, "height"),
    ),
    condIdx: conditionToIndex(getCustomFieldValue(product, "condition")),
    gradeIdx: gradeToGradeIndex(getCustomFieldValue(product, "grade")),
    rentTerm: RENT_TERMS[0].value,
    rtoTerm: RTO_TERMS[0].value,
  }));

  const [added, setAdded] = useState(false);
  /**
   * The real Add To Cart button, watched by the sticky mobile bar so it only
   * appears once this has scrolled away.
   */
  const addToCartRef = useRef<HTMLButtonElement>(null);

  /**
   * How many units the CTA will add.
   *
   * Deliberately not reset when the variant changes: someone who has decided
   * they want three of something is still asking for three after switching to
   * the high-cube version, and silently dropping back to one is the kind of
   * change nobody notices until the wrong order arrives.
   */
  const [quantity, setQuantity] = useState(1);

  /**
   * Destination for the delivery quote.
   *
   * Falls back to the ZIP the visitor has already given elsewhere on the site,
   * so someone arriving from the listing page gets a rate without re-entering
   * it. Derived rather than seeded into state, which keeps the stored value and
   * the picked one from racing on first paint.
   */
  const storedZip = useStoredZip();
  const [pickedZip, setPickedZip] = useState<string | null>(null);
  const zipcode = pickedZip ?? storedZip.postcode;

  /**
   * Ask for a ZIP on arrival when nothing else has supplied one.
   *
   * useStoredZip resolves the URL parameter and storage on mount, so this can
   * only be judged once it has settled — `resolved` distinguishes "no ZIP" from
   * "not looked yet", which are the same empty string otherwise and would flash
   * the modal at every visitor for a frame.
   *
   * Dismissal is remembered for the page view only. Someone who closes it can
   * still use the ZIP field in the panel, and refusing once should not mean the
   * site never offers again on a later visit.
   */
  const [zipAsked, setZipAsked] = useState(false);
  /**
   * The ZIP prompt opened on purpose rather than on arrival.
   *
   * Separate from `zipAsked`, which only records that the automatic prompt has
   * had its turn. Someone who dismissed it on arrival and later presses Add to
   * cart on a reference listing still needs to be asked — that press is the
   * request.
   */
  const [zipGateRequested, setZipGateRequested] = useState(false);

  /** Open only while a signed-out visitor is being asked for their details. */
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  /** Set once a quote has been filed this session, so the modal can say so. */

  // When the shell swaps to a different product, reset both states. Done while
  // rendering rather than in an effect, so the panel never paints one frame of
  // the old product's selection against the new product.
  const [syncedProductId, setSyncedProductId] = useState(product.objectID);
  if (syncedProductId !== product.objectID) {
    setSyncedProductId(product.objectID);
    setActiveProduct(product);
    setSelection((prev) => ({
      ...prev,
      tab:
        getCustomFieldValue(product, "payment_type") === "rental"
          ? "rent"
          : (getCustomFieldValue(product, "payment_type") as PriceTab) || "buy",
      sizeIdx: sizeToIndex(
        getCustomFieldValue(product, "length_width"),
        getCustomFieldValue(product, "height"),
      ),
      condIdx: conditionToIndex(getCustomFieldValue(product, "condition")),
      gradeIdx: gradeToGradeIndex(getCustomFieldValue(product, "grade")),
    }));
  }

  // ── derived pools ───────────────────────────────────────────────────────────

  const rentVariants = useMemo(
    () =>
      relatedProducts.filter(
        (p) => getCustomFieldValue(p, "payment_type") === "rental",
      ),
    [relatedProducts],
  );
  const rtoVariants = useMemo(
    () =>
      relatedProducts.filter(
        (p) => getCustomFieldValue(p, "payment_type") === "rto",
      ),
    [relatedProducts],
  );
  /** Cheapest monthly figure at this depot — the "as low as" on each payment key. */
  const rentFrom = useMemo(
    () => lowestPrice(rentVariants, { paymentType: "rental" }),
    [rentVariants],
  );
  const rtoFrom = useMemo(
    () => lowestPrice(rtoVariants, { paymentType: "rto" }),
    [rtoVariants],
  );
  const candidates = useMemo(() => {
    const type = selection.tab === "rent" ? "rental" : selection.tab;
    return relatedProducts.filter(
      (p) => getCustomFieldValue(p, "payment_type") === type,
    );
  }, [selection.tab, relatedProducts]);

  /**
   * The products the option prices are read from: on Rent and Rent-to-Own,
   * only the selected term's, so a button's "/mo" and "Save $…" compare like
   * with like (all terms mixed, the cheaper 48-month figure leaked into a
   * 12-month selection). All of them if that term has none.
   */
  const priced = useMemo(() => {
    if (selection.tab !== "rent" && selection.tab !== "rto") return candidates;
    const term = selection.tab === "rent" ? selection.rentTerm : selection.rtoTerm;
    const ofTerm = candidates.filter((p) => termMatch(p, term));
    return ofTerm.length ? ofTerm : candidates;
  }, [candidates, selection.tab, selection.rentTerm, selection.rtoTerm]);

  // ── cascading availability ──────────────────────────────────────────────────

  const availableSizes = useMemo(
    () => sizes.map((_, i) => candidates.some((p) => matchesSize(p, i))),
    [candidates],
  );

  /**
   * The price to show on each size button.
   *
   * Prefers the variant matching the condition and grade already selected, so
   * the figure is what switching to that size would actually cost. When the
   * current combination doesn't exist in that size, it falls back to the
   * cheapest variant of the size rather than showing nothing — the button is
   * still selectable, and an empty price next to an enabled control reads as a
   * bug.
   *
   * Rental and rent-to-own prices are monthly, so they carry "/mo". A bare
   * figure here would be the same ambiguity that makes a $232 40-footer look
   * like a purchase price.
   */
  const sizePrices = useMemo(
    () =>
      sizes.map((_, i) => {
        const ofSize = priced.filter((p) => matchesSize(p, i));
        if (ofSize.length === 0) return undefined;

        const exact = ofSize.find(
          (p) =>
            matchesCondition(p, selection.condIdx) &&
            matchesGrade(p, selection.gradeIdx),
        );
        const chosen =
          exact ??
          ofSize.reduce((cheapest, p) =>
            p.sale_price < cheapest.sale_price ? p : cheapest,
          );

        const amount = formatMoney(chosen.sale_price);
        if (!amount) return undefined;

        const monthly = selection.tab === "rent" || selection.tab === "rto";
        return `${amount}${monthly ? "/mo" : ""}`;
      }),
    [priced, selection.condIdx, selection.gradeIdx, selection.tab],
  );

  const availableConditions = useMemo(
    () =>
      conditions.map((_, i) =>
        candidates.some(
          (p) => matchesSize(p, selection.sizeIdx) && matchesCondition(p, i),
        ),
      ),
    [candidates, selection.sizeIdx],
  );

  const availableGrades = useMemo(
    () =>
      grades.map((_, i) =>
        candidates.some(
          (p) =>
            matchesSize(p, selection.sizeIdx) &&
            matchesCondition(p, selection.condIdx) &&
            matchesGrade(p, i),
        ),
      ),
    [candidates, selection.sizeIdx, selection.condIdx],
  );

  /**
   * What each condition and grade would cost, against the rest of the current
   * selection.
   *
   * Same shape as `sizePrices`: hold the other axes still, find the cheapest
   * variant that matches this option, and read its price. `undefined` when the
   * depot stocks no such combination — the button is disabled in that case
   * anyway, and inventing a figure for it would be worse than showing none.
   */
  const conditionPrices = useMemo(
    () =>
      conditions.map((_, i) => {
        const matching = priced.filter(
          (p) => matchesSize(p, selection.sizeIdx) && matchesCondition(p, i),
        );
        if (matching.length === 0) return undefined;
        return matching.reduce((cheapest, p) =>
          p.sale_price < cheapest.sale_price ? p : cheapest,
        ).sale_price;
      }),
    [priced, selection.sizeIdx],
  );

  const gradePrices = useMemo(
    () =>
      grades.map((_, i) => {
        const matching = priced.filter(
          (p) =>
            matchesSize(p, selection.sizeIdx) &&
            matchesCondition(p, selection.condIdx) &&
            matchesGrade(p, i),
        );
        if (matching.length === 0) return undefined;
        return matching.reduce((cheapest, p) =>
          p.sale_price < cheapest.sale_price ? p : cheapest,
        ).sale_price;
      }),
    [priced, selection.sizeIdx, selection.condIdx],
  );

  /**
   * That price expressed as its effect on the current one — "Add $200",
   * "Save $100", "Included".
   *
   * A shopper comparing four grades wants to know what switching costs, not
   * four absolute figures they have to subtract from each other.
   */
  const priceDelta = useCallback(
    (price: number | undefined): string | undefined => {
      if (price === undefined) return undefined;
      const diff = Math.round(price - activeProduct.sale_price);
      if (diff === 0) return "Included";
      return diff > 0
        ? `Add ${formatMoney(diff)}`
        : `Save ${formatMoney(Math.abs(diff))}`;
    },
    [activeProduct.sale_price],
  );

  const rentTermOptions = useMemo(
    () =>
      RENT_TERMS.map((term) => ({
        ...term,
        available: rentVariants.some((v) => termMatch(v, term.value)),
        // The price this term would cost for the current size, condition and grade.
        variant: findBestMatch(
          rentVariants.filter((v) => termMatch(v, term.value)),
          selection.sizeIdx,
          selection.condIdx,
          selection.gradeIdx,
        ),
      })),
    [rentVariants, selection.sizeIdx, selection.condIdx, selection.gradeIdx],
  );

  const rtoTermOptions = useMemo(
    () =>
      RTO_TERMS.map((term) => ({
        ...term,
        available: rtoVariants.some((v) => termMatch(v, term.value)),
        // The price this term would cost for the current size, condition and grade.
        variant: findBestMatch(
          rtoVariants.filter((v) => termMatch(v, term.value)),
          selection.sizeIdx,
          selection.condIdx,
          selection.gradeIdx,
        ),
      })),
    [rtoVariants, selection.sizeIdx, selection.condIdx, selection.gradeIdx],
  );

  // ── unified handler ─────────────────────────────────────────────────────────

  const handleSelect = useCallback(
    (patch: Partial<Selection>) => {
      const type = ({ ...selection, ...patch } as Selection).tab;
      const poolType = type === "rent" ? "rental" : type;
      const pool = relatedProducts.filter(
        (p) => getCustomFieldValue(p, "payment_type") === poolType,
      );

      // Clamp before setting state — keeps downstream dimensions valid on the first click
      const next = clampSelection({ ...selection, ...patch }, pool);
      setSelection(next);

      let match: ProductHit | undefined;

      if (next.tab === "rent" || next.tab === "rto") {
        // The chosen term first, then the same size → condition → grade match
        // as Buy. Grade was once left out here, so Used WWT on these tabs
        // landed on whichever used product came first (often IICL).
        const term = next.tab === "rent" ? next.rentTerm : next.rtoTerm;
        const ofTerm = pool.filter((v) => termMatch(v, term));
        match =
          findBestMatch(ofTerm, next.sizeIdx, next.condIdx, next.gradeIdx) ??
          pool[0];
      } else {
        match = findBestMatch(pool, next.sizeIdx, next.condIdx, next.gradeIdx);
      }

      if (match) {
        setActiveProduct(match);
        onVariantChange?.(match);
      }
    },
    [selection, relatedProducts, onVariantChange],
  );

  // ── product options object ──────────────────────────────────────────────────
  // Regenerates on every selection change. Each group describes one row of UI:
  // which buttons to render, which are active, which are disabled, and the callback.

  const productOptions = useMemo((): OptionsGroup[] => {
    const groups: OptionsGroup[] = [];

    groups.push({
      id: "size",
      title: "Size",
      layout: "grid-3",
      info: "External length, plus interior height. High Cube adds roughly one foot of headroom over Standard.",
      options: sizes.map((s, i) => ({
        key: s.name,
        label: s.name,
        sublabel: s.desc,
        price: sizePrices[i],
        active: selection.sizeIdx === i,
        available: availableSizes[i],
        onSelect: () => handleSelect({ sizeIdx: i }),
      })),
    });

    if (selection.tab === "buy" || selection.tab === "rto") {
      groups.push({
        id: "condition",
        title: "Condition",
        layout: "grid-3",
        info: "New containers are one-trip — a single voyage from the factory. Used containers are inspected and weather-tight.",
        options: conditions.map((c, i) => ({
          key: c.name,
          label: c.name,
          sublabel: c.desc,
          price: priceDelta(conditionPrices[i]),
          active: selection.condIdx === i,
          available: availableConditions[i],
          onSelect: () => handleSelect({ condIdx: i }),
        })),
      });

      groups.push({
        id: "grade",
        title: "Grade",
        layout: "grid-4",
        info: "Certification level, from AS IS (no certification) up to IICL (the highest standard).",
        options: grades.map((g, i) => ({
          key: g.name,
          label: g.name,
          sublabel: g.desc,
          price: priceDelta(gradePrices[i]),
          active: selection.gradeIdx === i,
          available: availableGrades[i],
          onSelect: () => handleSelect({ gradeIdx: i }),
        })),
      });

      // groups.push({
      // groups.push({
      //   id: "selection_type",
      //   title: "Selection Type",
      //   layout: "grid-3",
      //   info: "How your container is picked at the depot — you get the next available unit matching the specification you chose above.",
      //   // Display only. Every container we sell is First Off the Stack, so this
      //   // states the fulfilment method rather than offering a choice: always
      //   // shown as selected, never disabled, and clicking it does nothing.
      //   // It is deliberately outside the size/condition/grade cascade — nothing
      //   // here narrows which variant is chosen.
      //   options: selectionTypes.map((t) => ({
      //     key: t.key,
      //     label: t.name,
      //     sublabel: t.desc,
      //     active: true,
      //     available: true,
      //     onSelect: () => {},
      //   })),
      // });
    }

    if (selection.tab === "rent") {
      groups.push({
        id: "rentTerm",
        title: "Select Payment Term",
        layout: "flex",
        info: "How long the rental agreement runs. Longer terms lower the monthly payment.",
        options: rentTermOptions.map((term) => ({
          key: term.value,
          label: term.label,
          sublabel: term.variant ? `${formatMoney(term.variant.sale_price)}/mo` : undefined,
          active: selection.rentTerm === term.value,
          available: term.available,
          onSelect: () => handleSelect({ rentTerm: term.value }),
        })),
      });
    }

    if (selection.tab === "rto") {
      groups.push({
        id: "rtoTerm",
        title: "Select Payment Term",
        layout: "flex",
        info: "How long the rent-to-own agreement runs. Longer terms lower the monthly payment but raise the total paid.",
        options: rtoTermOptions.map((term) => ({
          key: term.value,
          label: term.label,
          sublabel: term.variant ? `${formatMoney(term.variant.sale_price)}/mo` : undefined,
          active: selection.rtoTerm === term.value,
          available: term.available,
          onSelect: () => handleSelect({ rtoTerm: term.value }),
        })),
      });
    }

    return groups;
  }, [
    selection,
    availableSizes,
    sizePrices,
    conditionPrices,
    gradePrices,
    priceDelta,
    availableConditions,
    availableGrades,
    rentTermOptions,
    rtoTermOptions,
    handleSelect,
  ]);

  // ── price display ───────────────────────────────────────────────────────────

  const priceDisplay = useMemo(
    () => ({
      price: formatMoney(activeProduct.sale_price),
      suffix: selection.tab === "buy" ? "" : "/mo",
      note: {
        buy: "Additional delivery fee based on your location - Sales tax may apply",
        rent: "Delivery & pickup included · Flexible terms",
        rto: "Own it at end of term · No credit check required",
      }[selection.tab],
    }),
    [activeProduct.sale_price, selection.tab],
  );

  const { value: rating, count: reviewCount } = normaliseRating(
    product.ratings,
  );

  // Generic Product Page / "Various North America" listings are template
  // pages with no real depot behind them — not meant to be purchasable.
  // Hide Add to Cart in favor of the Quote/Call CTAs below, which stay
  // visible either way.
  const isGenericDisplay = isGenericDisplayHit(activeProduct);
  const inStock = isInStockHit(activeProduct);

  /**
   * Ask only when nothing has supplied a ZIP — no ?zipcode= in the URL and
   * nothing in storage. A visitor who already told us where they are is not
   * asked again, on any listing.
   */
  const zipGateOpen =
    zipGateRequested || (storedZip.resolved && !zipcode && !zipAsked);

  /**
   * Delivery quote for the current selection. Keyed on the active product's
   * handle, so changing size, condition or grade re-prices delivery too — a
   * different variant can sit at a different depot.
   *
   * Skipped for generic display listings: they have no real depot, so the
   * lookup can only ever come back empty.
   */
  const {
    rates: deliveryRates,
    loading: deliveryLoading,
    error: deliveryError,
  } = useDeliveryRates({
    slug:
      typeof activeProduct.handle === "string"
        ? activeProduct.handle
        : undefined,
    zipcode,
    quantity,
    enabled: !isGenericDisplay,
  });

  const deliveryOption = deliveryRates
    ? displayedDeliveryOption(deliveryRates)
    : null;
  const deliveryMiles = deliveryRates?.distance_miles ?? null;
  /**
   * The distance to show, and where it ships from.
   *
   * WordPress answers `distance_miles: 0` for every ZIP checked (2026-09-16)
   * while still returning real rates, and "0 mi" printed above a $450 delivery
   * reads as broken rather than close by. Anything that rounds to zero is
   * treated as no distance at all, and the row names the depot instead.
   */
  const deliveryMilesRounded = deliveryMiles !== null ? Math.round(deliveryMiles) : 0;
  const depotName = deliveryRates?.depot.stores[0] ?? "";

  /**
   * Delivery for the whole order, as the backend priced it for this quantity.
   *
   * Not one container's rate times the quantity: the backend works out trucks
   * from the total length, so two 20ft containers ride one truck. Multiplying
   * showed $900 where the backend, and so the cart, said $450 (2026-12-02).
   */
  const deliveryTotal = deliveryOption?.rate ?? 0;

  /**
   * The part of delivery that belongs in a quote's total — purchases only.
   *
   * Rent and rent-to-own quote a *monthly* payment, and delivery is a one-time
   * charge: folding it in would render "$967.84/mo" and overstate every month
   * after the first. Rent also already includes delivery and pickup in the
   * monthly figure (see priceDisplay.note), so adding it there bills it twice.
   */
  const deliveryInQuote = selection.tab === "buy" ? deliveryTotal : 0;

  /**
   * Sales tax on the goods, for purchases.
   *
   * The visitor gives a ZIP to price delivery, and the reply that comes back
   * prices tax for the same destination — so the page already holds everything
   * needed to say what tax will be, and deferring it to checkout was leaving an
   * answer unread rather than not having one.
   *
   * Purchases only, on the same reasoning as delivery above: rent and
   * rent-to-own quote a *monthly* payment, while the rate upstream was worked
   * out against the container's full price. Applying it to a monthly figure
   * would put a number on screen that no invoice will match, so those tabs keep
   * saying where it gets worked out.
   *
   * Rounded to whole cents here for the same reason the subtotal is: so the
   * figure added into the total is the figure printed on the line.
   */
  const taxTotal =
    selection.tab === "buy" && deliveryRates?.tax_rate
      ? Math.round(activeProduct.sale_price * quantity * deliveryRates.tax_rate * 100) / 100
      : null;

  /**
   * Subtotal: unit price × quantity.
   *
   * Delivery is billed after the order (the backend runs `estimate_only`,
   * decided 2026-09-15), so it sits beside this figure rather than in it — the
   * way the cart and checkout show it, so all three agree on what is charged.
   *
   * Rounded in whole cents rather than multiplied straight: 232.14 × 3 is
   * 696.4200000000001 in binary floating point, and formatMoney would round it
   * to two decimals anyway — doing it here keeps the number that reaches the
   * cart and the number on screen identical.
   *
   * Keeps priceDisplay's suffix, so three rentals read as "$696.42/mo" rather
   * than looking like a one-off total.
   */
  const subtotal = useMemo(
    () => formatMoney(Math.round(activeProduct.sale_price * quantity * 100) / 100),
    [activeProduct.sale_price, quantity],
  );

  /**
   * A quote's "Estimated total": the subtotal, plus delivery and tax for a
   * purchase.
   *
   * A quote is the whole expected cost, and every place it is shown labels it
   * an estimate and lists delivery and tax as their own lines. Tax joined it on
   * 2026-09-23, when the backend began returning a rate — until then the total
   * was the only honest thing it could be, which was subtotal plus delivery.
   */
  const quoteTotal = useMemo(
    () =>
      formatMoney(
        Math.round(
          (activeProduct.sale_price * quantity + deliveryInQuote + (taxTotal ?? 0)) * 100,
        ) / 100,
      ),
    [activeProduct.sale_price, quantity, deliveryInQuote, taxTotal],
  );

  /**
   * The visible Add to cart action.
   *
   * No longer a lead gate, and no longer a detour. Asking a guest for their
   * details before they can put a container in the basket costs more sales than
   * the details are worth, and so does answering "add this to my cart" with a
   * form. Every listing now adds directly, reference listings included — the
   * note above the button already says pricing and stock vary by depot, which is
   * the honest caveat, and sales confirm the depot when they price delivery.
   *
   * The quote flow is entered from checkout instead, where a guest's details are
   * genuinely needed before an order can be progressed.
   */
  /**
   * Put the resolved ZIP in the URL.
   *
   * `readVisitorZip` gives `?zipcode=` precedence over storage, deliberately —
   * a link someone was sent should win over wherever that browser happens to
   * think it is. But it means a stale parameter shadows a ZIP the visitor has
   * just given us: arrive on `?zipcode=92590`, answer the prompt with 90210,
   * and every reader still resolves 92590. Worse, the label degrades to the
   * bare digits, because the stored label no longer contains the URL's code.
   *
   * This used to be handled by redirecting to the new URL. The flow swaps
   * content in place now, so the address bar is corrected without a navigation.
   * `replaceState` rather than `pushState`: correcting a parameter is not a
   * place in the history someone should have to press Back through. The
   * existing state object is carried over so ProductDetail's own handle-based
   * history entries survive.
   */
  function syncZipToUrl(postcode: string) {
    if (typeof window === "undefined" || !postcode) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("zipcode") === postcode) return;
    url.searchParams.set("zipcode", postcode);
    window.history.replaceState(window.history.state, "", url);
    // Announce again. `selectResult` already fired one when it wrote storage,
    // but that was before this line — and since `readVisitorZip` prefers the
    // URL, every reader resolved the *old* parameter and cached it. The signal
    // has to follow the last thing that changes the answer, not the first.
    notifyVisitorZipChange();
  }

  function handleAddToCartClick() {
    // A reference listing has no depot behind it, so `addSelectedToCart` bails
    // and the press does nothing at all — a dead button on the one control the
    // page is built around.
    //
    // What is actually missing is where the visitor is: with a ZIP the gate
    // resolves the nearest depot and swaps the page onto the real container
    // stocked there, which can then go in the cart. So the press asks for the
    // ZIP rather than failing silently.
    if (isGenericDisplay) {
      setZipGateRequested(true);
      return;
    }
    addSelectedToCart();
  }

  /**
   * Save Quote — always the modal, for everyone.
   *
   * It used to send a visitor we had never met to /get-exact-delivery-quote on
   * the reasoning that a full page has more room to ask properly. In practice
   * that made one button do two different things depending on invisible state:
   * the same click opened a dialog for someone who had been here before and
   * navigated away from the product for someone who had not. Pressing "save"
   * and losing the page you were saving is the wrong answer either way.
   *
   * The modal already handles both cases — step 1 collects details when we have
   * none and pre-fills them when we do, and step 2 is the quote. Nothing is lost
   * by never leaving.
   */
  function handleSaveQuoteClick() {
    setLeadModalOpen(true);
  }

  /**
   * The quote shown in the modal's second step.
   *
   * Built from the same values as the Summary card below, so the figure the
   * visitor is quoted and the figure on the page behind the modal cannot
   * disagree — which they would within a day if the modal formatted its own.
   */
  const quoteLines: QuoteLine[] = useMemo(() => {
    const lines: QuoteLine[] = [];

    const condition = [
      getCustomFieldValue(activeProduct, "condition"),
      getCustomFieldValue(activeProduct, "grade"),
    ]
      .filter(Boolean)
      .join(" · ");
    if (condition) lines.push({ label: "Condition", value: condition });

    lines.push({
      label: "Unit Price",
      value: `${priceDisplay.price}${priceDisplay.suffix ?? ""}`,
    });
    lines.push({ label: "Quantity", value: String(quantity) });

    // Mirrors the Summary row: a resolved route over $1,000 is withheld
    // upstream, and saying "Call for rate" is the honest version of that.
    if (deliveryMiles !== null) {
      lines.push({
        label: "Distance",
        value: `${Math.round(deliveryMiles).toLocaleString()} mi${
          deliveryRates?.depot.stores[0]
            ? ` from ${deliveryRates.depot.stores[0]}`
            : ""
        }`,
        muted: true,
      });
    }

    lines.push({
      // Names the method once it is known — "Tilt Bed Delivery" is the
      // difference between a number the customer can check and one they have
      // to take on trust.
      label: deliveryOption
        ? `${deliveryRowLabel(selection.tab)} · ${deliveryOption.label}`
        : deliveryRowLabel(selection.tab),
      value: isGenericDisplay
        ? "Varies by depot"
        : deliveryLoading
          ? // A lookup still in flight is not the same answer as one that came
            // back empty. Without this the quote says "Call for rate" for the
            // second or two before the rate lands — which is a different, and
            // often wrong, thing to tell someone.
            "Calculating…"
          : deliveryOption
            ? `${formatMoney(deliveryTotal)}${selection.tab === "buy" ? "" : " (one-time)"}`
            : zipcode
              ? CALL_FOR_RATES
              : "Enter a ZIP code for a rate",
      // The quote modal makes the phone line a call link.
      href: deliveryOption || deliveryLoading || isGenericDisplay || !zipcode ? undefined : CONTACT_TEL,
      muted: !deliveryOption,
      charge: true,
    });

    // A real figure once the destination is known, and the old deferral
    // otherwise — on a rental, before a ZIP, or if the backend quotes no rate.
    lines.push({
      label: "Sales Tax",
      value: deliveryLoading
        ? "Calculating…"
        : taxTotal !== null
          ? formatMoney(taxTotal)
          : "Calculated at checkout",
      muted: taxTotal === null,
      charge: true,
    });

    return lines;
  }, [
    activeProduct,
    isGenericDisplay,
    priceDisplay,
    quantity,
    deliveryOption,
    deliveryLoading,
    deliveryTotal,
    deliveryMiles,
    deliveryRates,
    taxTotal,
    zipcode,
    selection.tab,
  ]);

  /**
   * Stores the details and files the quote.
   *
   * Both happen here rather than on the quote view, because this is the moment
   * the visitor asked for one — and the figures saved are the ones they are
   * about to be shown, not whatever the page has drifted to by the time they
   * close it.
   *
   * Does not add to the cart: they have not asked to yet.
   */
  /**
   * Take the details and file the quote, from the modal's Get Quote button.
   *
   * One press, because step two announces that the quotation is on its way —
   * so the quote has to exist by the time it says so. These were split between
   * 2026-09-22 and 2026-09-23, when step two carried a Save Quote button of its
   * own; the client's flow put them back together.
   */
  function handleLeadSubmit(lead: Omit<GuestLead, "capturedAt">) {
    setGuestLead(lead);

    const stored = getGuestLead();
    saveQuote({
      productTitle: activeProduct.desc_title || activeProduct.title,
      handle: String(activeProduct.handle ?? ""),
      image: activeProduct.images?.[0]?.src,
      // The destination is part of what makes this quote this quote — see
      // saveQuote, which uses it to avoid stacking the same one twice.
      zip: zipcode || undefined,
      lines: quoteLines.map(({ label, value }) => ({ label, value })),
      total: quoteTotal,
      totalSuffix: priceDisplay.suffix || undefined,
      // setGuestLead has just written it, so this reads back the stamped
      // version rather than rebuilding the timestamp here.
      lead: stored ?? { ...lead, capturedAt: new Date().toISOString() },
    });
  }

  function addSelectedToCart() {
    const orderType =
      selection.tab === "rent"
        ? `Rental · ${selection.rentTerm} Months`
        : selection.tab === "rto"
          ? `Rent-to-Own · ${selection.rtoTerm} Months`
          : "Purchase";

    const wasAdded = addContainerToCart({
      id: activeProduct.objectID,
      name: activeProduct.title,
      price: activeProduct.sale_price,
      quantity,
      sku: activeProduct.variants?.[0]?.sku,
      size:
        sizes[selection.sizeIdx]?.name ??
        getCustomFieldValue(activeProduct, "length_width"),
      condition: getCustomFieldValue(activeProduct, "condition"),
      orderType,
      image: activeProduct.images?.[0]?.src,
      isContainer: true,
      location: getCustomFieldValue(activeProduct, "location"),
      rawHit: activeProduct,
    });
    if (!wasAdded) return; // blocked by a different-location container already in the cart

    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  // ── render ──────────────────────────────────────────────────────────────────

  // Phones wrap the options into as many rows as they need, beside a label
  // column; from sm up they return to the fixed grid the desktop design uses.
  const layoutClass: Record<OptionsGroup["layout"], string> = {
    "grid-4": "flex flex-wrap gap-2 sm:grid sm:grid-cols-4",
    "grid-3": "flex flex-wrap gap-2 sm:grid sm:grid-cols-3",
    "grid-2": "flex flex-wrap gap-2 sm:grid sm:grid-cols-2",
    flex: "flex flex-wrap gap-2",
  };

  return (
    <div className="w-full">
      {/* Category label */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[13px] font-bold uppercase text-theme-primary sm:text-[18px]">
          {product?.loc_title}
        </span>
        <span className="flex-1 h-px bg-theme-primary-light" />
      </div>

      {/* h2, not h1: the page's one H1 is above the gallery (ProductVariantShell), led
          by the focus keyphrase. Two H1s split what the page is about. */}
      <h2 className="mb-2 font-anton text-[26px] leading-[30px] line-clamp-4 sm:text-[45px] sm:leading-11.5">
        {product.title}
      </h2>

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <div className="text-[17px] font-extrabold sm:text-[22px]">
            {product?.size_title}
          </div>
          {/* Plain text, not underlined: it is not a link, and underlined it read as one. */}
          <div className="text-[12px] text-neutral-500 sm:text-[14px]">
            Other size available
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[15px] sm:text-[20px]">
        {/* No reviews of its own: the Google rating the reviews section below
            is built on, with its count opening the reviews on Google. */}
        {rating === 0 && (
          <>
            <span>{GOOGLE_REVIEW_STATS.rating}</span>
            <Stars count={Math.round(GOOGLE_REVIEW_STATS.rating)} />
            <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="text-[13px] underline underline-offset-2 sm:text-[15px]">
              ({GOOGLE_REVIEW_STATS.count} reviews)
            </a>
          </>
        )}
        {rating !== 0 && (
          <>
            <span>{rating.toFixed(1)}</span>
            <Stars count={Math.round(rating)} />
            {reviewCount > 0 && (
              <a href="#reviews" className="text-[13px] underline underline-offset-2 sm:text-[15px]">
                ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
              </a>
            )}
          </>
        )}
        </div>
      </div>

      <p className="mb-3 text-[12px] text-neutral-500 sm:text-[14px]">
        SKU: {product.variants?.[0]?.sku}
      </p>

      <div className="flex flex-col">
        {/* Wraps rather than compressing. The ZIP field shares this row with
            the price, and on a phone the two together left it 199px wide —
            narrower than its own placeholder. Below sm it takes its own line
            instead. */}
        <div className="flex flex-wrap gap-x-4 gap-y-3 sm:gap-[20px]">
          {/* Price display — driven by activeProduct */}
          <div className="flex flex-col gap-0">
            <div className="uppercase text-[12px]">Price Starts At</div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <p className="font-anton text-[38px] font-normal sm:text-[52px]">
                {priceDisplay.price}
              </p>
              {priceDisplay.suffix && (
                <span className="text-lg text-theme-muted">
                  {priceDisplay.suffix}
                </span>
              )}
            </div>
          </div>
          {/* Delivery ZIP. Full width on its own line below sm, then shares
              the row with a floor wide enough to hold the field. */}
          {/* Shares the row with the price, as the design has it, but only
              while it can hold its own field: below roughly 380px the two
              together squeezed it to 142px — narrower than its placeholder —
              so the min-width makes it wrap to its own line instead of
              compressing. */}
          <div className="@container min-w-[215px] flex-1 sm:w-auto sm:basis-64">
            <DeliveryZipCheck
              product={activeProduct}
              onZipChange={setPickedZip}
              locationChange={locationChange}
            />
          </div>
        </div>
        <p className="text-xs text-theme-muted">{priceDisplay.note}</p>

        <div className="flex gap-[5px]">
          <Link
            className="inline-flex items-center gap-1.5 text-[14px] text-[#1B6FA3] font-bold"
            prefetch={false}
            href={CONTACT_TEL}
          >
            Found it Cheaper?
            <HandsetIcon />
            {CONTACT_NUMBER}
          </Link>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="13"
            height="13"
            viewBox="0 0 13 13"
            fill="none"
            aria-hidden="true"
          >
            <g clipPath="url(#clip0_651_2828)">
              <path
                d="M4.95435 4.91487C5.04686 4.6298 5.21633 4.3761 5.44417 4.18139C5.67201 3.98667 5.94956 3.85871 6.24556 3.81175C6.54157 3.76479 6.84462 3.80055 7.12154 3.91518C7.39846 4.02981 7.63829 4.2189 7.81449 4.46134C7.9907 4.70378 8.09623 4.99014 8.11978 5.28892C8.14334 5.5877 8.08375 5.88726 7.94771 6.15432C7.81166 6.42137 7.60466 6.64543 7.34912 6.80204C7.09358 6.95865 6.79971 7.04154 6.5 7.04154V7.58346M6.5 11.375C3.80761 11.375 1.625 9.19239 1.625 6.5C1.625 3.80761 3.80761 1.625 6.5 1.625C9.19239 1.625 11.375 3.80761 11.375 6.5C11.375 9.19239 9.19239 11.375 6.5 11.375ZM6.52698 9.20833V9.2625L6.47302 9.26261V9.20833H6.52698Z"
                stroke="#279ED4"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            <defs>
              <clipPath id="clip0_651_2828">
                <rect width="13" height="13" fill="white" />
              </clipPath>
            </defs>
          </svg>
        </div>
      </div>

      {/* Availability */}
      {/* {inStock ? (
        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-2.5 mb-5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse shrink-0" />
          <span className="text-sm font-bold text-emerald-700">In Stock — Ready to Ship</span>
          <span className="text-xs text-emerald-600/80 ml-auto hidden sm:inline">Delivers in 1–5 business days</span>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 bg-theme-subtle border border-theme-border rounded-md px-4 py-2.5 mb-5">
          <span className="w-2.5 h-2.5 rounded-full bg-theme-muted shrink-0" />
          <span className="text-sm font-bold text-theme-dark-2">Out of Stock</span>
          <span className="text-xs text-theme-muted ml-auto hidden sm:inline">Call for availability</span>
        </div>
      )} */}

      {/* Price tabs.
          Three separated keys rather than one joined segmented control: the
          selected one is a raised, filled button and the other two read as
          resting alternatives, which is what makes the current choice obvious
          at a glance rather than only by fill colour.
          `pt-2.5` leaves room for the ribbon over Rent-To-Own, which sits
          proud of its button. */}
      <div className="grid grid-cols-3 gap-2 mt-2 pt-2.5">
        {(["buy", "rent", "rto"] as PriceTab[]).map((key) => {
          const active = selection.tab === key;
          const label =
            key === "buy"
              ? "Purchase"
              : key === "rent"
                ? "Rent"
                : "Rent-To-Own";
          // "Purchase" wraps in a third of a phone's width; the short form
          // does not, and is what the mobile design uses.
          const shortLabel = key === "buy" ? "Buy" : label;
          const monthlyFrom = key === "rent" ? rentFrom : rtoFrom;
          // A non-breaking space when this depot has no such listing, so the
          // three keys keep one height.
          const note =
            key === "buy"
              ? "Call For Best Pricing"
              : monthlyFrom !== null
                ? `as low as ${formatMoney(monthlyFrom)} a month`
                : " ";

          return (
            <div key={key} className="relative">
              {key === "rto" && (
                <span className="pointer-events-none absolute -top-2.5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-xs bg-[#1A7A34] px-2 py-[3px] text-[8px] font-bold uppercase leading-none tracking-[0.04em] text-white shadow-sm">
                  No Credit Check Required
                </span>
              )}

              <button
                type="button"
                onClick={() => handleSelect({ tab: key })}
                aria-pressed={active}
                className={`w-full rounded-md px-2 py-2.5 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary focus-visible:ring-offset-2 ${
                  active
                    ? // The inset white ring is the bevel highlight along the
                      // top edge; the shadow lifts it off the two resting keys.
                      "bg-linear-to-b from-[#D0293F] to-[#A50C22] text-white border border-[#8A0A1C] shadow-[0_2px_5px_rgba(0,0,0,0.28)] ring-1 ring-inset ring-white/20"
                    : "bg-linear-to-b from-[#EFEFEF] to-[#DADADA] text-[#3A3A3A] border border-[#CBCBCB] shadow-[0_1px_2px_rgba(0,0,0,0.12)] hover:from-[#F6F6F6] hover:to-[#E3E3E3] dark:from-neutral-700 dark:to-neutral-800 dark:text-gray-100 dark:border-neutral-600"
                }`}
              >
                <span className="block text-[15px] font-bold leading-tight sm:text-[17px]">
                  <span className="sm:hidden">{shortLabel}</span>
                  <span className="hidden sm:inline">{label}</span>
                </span>
                <span
                  className={`mt-0.5 block text-[11px] leading-tight sm:text-[12px] ${
                    active
                      ? "text-white/85"
                      : "text-[#8A8A8A] dark:text-gray-400"
                  }`}
                >
                  {note}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="text-theme-primary md:text-[#474747] text-[14px] font-bold mt-4 mb-2">
        Select Container Specifications
      </div>

      {/* Option groups — generated from productOptions */}
      {productOptions.map((group) => (
        <div key={group.id} className="mb-5">
        {/* Label beside the options on a phone, above them from sm up. The
            selected value is dropped on mobile — the highlighted button
            already says it, and repeating it costs a line that the narrow
            label column cannot spare. */}
        <div className="flex items-start gap-3 sm:block">
          <p className="w-[58px] shrink-0 pt-1.5 text-[12px] font-bold text-theme-dark sm:mb-2 sm:flex sm:w-auto sm:items-center sm:gap-1 sm:pt-0 sm:text-[13px]">
            <span>
              {group.title}:{" "}
              {/* The option currently chosen in this group. Read off `active`
                  rather than tracked separately, so it can never disagree with
                  which button is highlighted. */}
              <span className="hidden font-semibold text-theme-dark-2 sm:inline">
                {group.options.find((o) => o.active)?.label ?? "—"}
              </span>
            </span>
            {group.info && (
              <span className="hidden sm:inline">
                <InfoHint text={group.info} />
              </span>
            )}
          </p>
          <div className={`min-w-0 flex-1 ${layoutClass[group.layout]}`}>
            {group.options.map((entry) => (
              <OptionBtn
                key={entry.key}
                group={group.id}
                entry={entry}
                className={group.layout === "flex" ? "flex-1 min-w-27.5" : ""}
              />
            ))}
          </div>
        </div>
        </div>
      ))}

      {/* ── Selected container ───────────────────────────────────────────────
          One flat card holding the configuration, the total and the actions,
          replacing the summary block and the navy slab that followed it.

          The previous treatment read as dated for three specific reasons, all
          fixed here rather than restyled around: multi-layer inset shadows on
          every control (a glossy bevel), a palette of one-off hexes (#0F3A59,
          #E7EDF9, #F4F4F4) that belonged to no other component on the site, and
          two competing accent colours with no hierarchy between them.

          The spec rows are set like a container's own data plate — labels left,
          values right, hairline rules, and tabular figures so digits line up
          down the column. That last part is legibility, not decoration: it lets
          someone compare a unit price to a total at a glance. */}
      {/* Full-bleed on mobile: the negative margin cancels the section's own
          `px-4` so the red rule and the slab below it run to both edges, while
          the inner `px-4` keeps the text off them. Both revert at `sm`, the
          same breakpoint where that section switches to a 5% gutter. */}
      <div className="-mx-4 mt-6 border-t-2 border-theme-primary px-4 pt-3 sm:mx-0 sm:px-0">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-bold text-theme-dark dark:text-white">
            Selected Container Summary
          </h2>
          {/* Stock state as a pill rather than a line of text: it is the one
              thing here that changes what the buttons below can do, so it
              should read at a glance instead of being scanned for. */}
          <span
            className={`shrink-0 rounded-sm px-2.5 py-1 text-[12px] font-semibold ${
              inStock
                ? "bg-[#E8F5EC] text-[#166A2C] dark:bg-[#123021] dark:text-[#4ADE80]"
                : "bg-theme-subtle text-theme-muted"
            }`}
          >
            {inStock ? "In stock" : "Out of stock"}
          </span>
        </div>

        <ul className="mt-3 text-[14px] tabular-nums">
          {/* All three read activeProduct, not product: `product` is whatever
              the page loaded with, so the summary would keep describing that
              variant while the buttons above changed the selection. */}
          <li className="flex items-baseline justify-between gap-6 py-2.5">
            <span className="shrink-0 text-theme-muted">Unit</span>
            <span className="text-right font-medium text-theme-dark">
              {activeProduct.desc_title || activeProduct.title}
            </span>
          </li>
          <li className="flex items-baseline justify-between gap-6 py-2.5">
            <span className="shrink-0 text-theme-muted">Condition</span>
            <span className="text-right font-medium text-theme-dark">
              {[
                getCustomFieldValue(activeProduct, "condition"),
                getCustomFieldValue(activeProduct, "grade"),
              ]
                .filter(Boolean)
                .join(" · ") || "—"}
            </span>
          </li>
          <li className="flex items-baseline justify-between gap-6 py-2.5">
            <span className="shrink-0 text-theme-muted">Unit price</span>
            {/* Carries the /mo suffix for rent and rent-to-own — the figure is
                a monthly payment there, and a bare amount reads as the price of
                the container. */}
            <span className="text-right font-medium text-theme-dark">
              {priceDisplay.price}
              {priceDisplay.suffix}
            </span>
          </li>
          {/* Where it ships from. Sits above Delivery (swapped 2026-09-16) so
              the origin comes first and the charge below reads as its
              consequence. Miles only when the source gives a real distance —
              see deliveryMilesRounded. */}
          {!deliveryLoading && (deliveryMilesRounded > 0 || depotName) && (
            <li className="flex items-baseline justify-between gap-6 py-2.5">
              <span className="shrink-0 text-theme-muted">
                {deliveryMilesRounded > 0 ? "Distance" : "Delivered from"}
              </span>
              <span className="text-right font-medium tabular-nums text-theme-dark">
                {deliveryMilesRounded > 0 ? (
                  <>
                    {deliveryMilesRounded.toLocaleString()} mi
                    {depotName && (
                      <span className="font-normal text-theme-muted"> from {depotName}</span>
                    )}
                  </>
                ) : (
                  depotName
                )}
              </span>
            </li>
          )}

          {/* Delivery. Four states, because "no price" has four different
              meanings here and they call for different things from the
              visitor: no ZIP yet (give us one), still loading, a real quote,
              or no quotable rate (call us). Collapsing them into one grey
              placeholder is what this row used to do. */}
          <li className="flex items-baseline justify-between gap-6 py-2.5">
            <span className="shrink-0 text-theme-muted">
              {deliveryRowLabel(selection.tab)}
              {deliveryOption && (
                <span className="ml-1.5 text-[11px] text-theme-muted">
                  ({deliveryOption.label})
                </span>
              )}
            </span>

            {!zipcode ? (
              <span className="text-right text-theme-muted">
                Enter a ZIP code above
              </span>
            ) : deliveryLoading ? (
              <span
                aria-live="polite"
                className="h-4 w-24 animate-pulse rounded bg-theme-subtle"
              >
                <span className="sr-only">Calculating delivery…</span>
              </span>
            ) : deliveryOption ? (
              <span className="text-right font-medium tabular-nums text-theme-dark">
                {formatMoney(deliveryTotal)}
                {/* On rent and rent-to-own the figure above is monthly and this
                    one is not, so the two cannot simply be added. Saying so is
                    what keeps the subtotal from looking like an arithmetic
                    error. */}
                {selection.tab !== "buy" && (
                  <span className="ml-1 text-[11px] font-normal text-theme-muted">
                    one-time
                  </span>
                )}
              </span>
            ) : (
              // Includes a resolved route whose rate exceeds $1,000 — withheld
              // upstream in favour of a conversation, not an error.
              <Link
                href={CONTACT_TEL}
                aria-label={`${CALL_FOR_RATES}: ${CONTACT_NUMBER}`}
                className="text-right font-medium text-theme-primary underline underline-offset-2 hover:decoration-2"
              >
                {CALL_FOR_RATES}
              </Link>
            )}
          </li>

          {/* Only shown when the visitor gave a ZIP and we still could not
              price it — otherwise it is noise on a page that is working. */}
          {deliveryError && zipcode && !deliveryLoading && (
            <li className="py-2.5 text-[12px] leading-relaxed text-theme-muted">
              {deliveryError.message}
            </li>
          )}
          <li className="flex items-baseline justify-between gap-6 py-2.5">
            <span className="shrink-0 text-theme-muted">Sales tax</span>
            {/* Same figure and the same conditions as the quote's row, so the
                summary and the quote modal opened from it cannot disagree. */}
            <span
              className={
                taxTotal !== null
                  ? "text-right font-semibold text-theme-dark dark:text-white"
                  : "text-right text-theme-muted"
              }
            >
              {deliveryLoading
                ? "Calculating…"
                : taxTotal !== null
                  ? formatMoney(taxTotal)
                  : "Calculated at checkout"}
            </span>
          </li>
        </ul>
      </div>

      {/* Ordering block.
          Lifted onto a dark slab so everything that commits the visitor —
          quantity, total, the three actions — reads as one panel, separate
          from the specification rows above that only describe. */}
      {/* Corner to corner on mobile, so the rounding is dropped too — a
          radius against the screen edge reads as a rendering fault rather
          than a card. */}
      <div className="-mx-4 mt-4 rounded-t-none rounded-b-none md:rounded-b-[30px] bg-[#0F3A5C] px-5 py-4 text-white sm:mx-0">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold text-white/75">
              Quantity
            </div>
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-[10px] bg-[#2C5474] p-2">
              {/* Real buttons, not divs: a div is unreachable by keyboard and
                  invisible to assistive tech, and these change what gets
                  ordered. */}
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-7 w-9 items-center justify-center rounded-lg border border-white/25 bg-[#41678A] text-[15px] leading-none text-white transition-colors hover:bg-[#4E7A9F] focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                &minus;
              </button>
              <span
                aria-live="polite"
                className="w-8 text-center text-[15px] font-medium tabular-nums text-white"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))
                }
                disabled={quantity >= MAX_QUANTITY}
                aria-label="Increase quantity"
                className="flex h-7 w-9 items-center justify-center rounded-lg border border-white/25 bg-[#41678A] text-[15px] leading-none text-white transition-colors hover:bg-[#4E7A9F] focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                +
              </button>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[12px] font-semibold text-white/75">
              Subtotal
            </div>
            <div className="text-[28px] font-bold leading-tight tabular-nums tracking-tight text-white">
              {subtotal}
              {priceDisplay.suffix && (
                <span className="ml-0.5 text-sm font-semibold text-white/70">
                  {priceDisplay.suffix}
                </span>
              )}
            </div>
            {/* Beside the figure, not in it: the subtotal is the container,
                and delivery and sales tax are settled at checkout. One fixed
                line (it replaced "+ est. delivery $…, billed after order" and
                its "still calculating" state), so the slab never changes
                height while a delivery quote is in flight. */}
            <div className="text-[11px] font-medium text-white/70">
              Delivery and Sales Tax calculated at checkout
            </div>
          </div>
        </div>
        {/* Actions. One filled button carries the accent; the two supporting
            actions are outlined, so the eye lands on the primary path without a
            second colour competing for attention. */}
        <div className="mt-4 flex flex-col gap-2.5">
          {/* A reference listing has no real depot behind it, so nothing can
              actually be added — the button opens the quote form instead. The
              note stays above it so the click lands somewhere the visitor was
              already told about, rather than feeling like a switch. */}
          {isGenericDisplay && (
            <p className="rounded-md bg-white/10 px-3 py-2.5 text-[13px] leading-relaxed text-white/85">
              This is a reference listing. Pricing and stock vary by depot — get
              a quote or call us for what&rsquo;s available near you.
            </p>
          )}

          <button
            ref={addToCartRef}
            type="button"
            // Keeps any scroll-into-view — a jump link, a browser restoring
            // position, an automated click — from parking this button beneath
            // the sticky bar, which would be covering the control it mirrors.
            style={{ scrollMarginBottom: "calc(var(--sticky-cart-h, 0px) + 1rem)" }}
            onClick={handleAddToCartClick}
            disabled={!isGenericDisplay && !inStock}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#BD112A] text-sm font-bold text-white shadow-[inset_0_2px_2px_0_#BD112A,inset_0_-4px_4px_0_rgba(0,0,0,0.30),inset_0_3px_2px_0_rgba(255,255,255,0.50),0_4px_15px_0_rgba(0,0,0,0.15)] transition-colors hover:bg-[#A50F24] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F3A5C] disabled:cursor-not-allowed disabled:opacity-45 sm:h-10"
          >
            <CartIcon />
            {isGenericDisplay
              ? "Add To Cart"
              : added
                ? "Added To Cart"
                : !inStock
                  ? "Out Of Stock"
                  : "Add To Cart"}
          </button>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleSaveQuoteClick}
              className="flex h-10 items-center justify-center gap-2 rounded-[10px] border border-white bg-theme-muted text-[13px] font-semibold text-white shadow-[inset_0_-4px_4px_0_rgba(0,0,0,0.30),inset_0_3px_2.9px_0_rgba(255,255,255,0.20),0_4px_14.8px_0_rgba(0,0,0,0.21)] transition-colors hover:bg-theme-mid focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-9"
            >
              <QuoteIcon />
              <span className="sm:hidden">Lock in your price &middot; Save Quote</span>
              <span className="hidden sm:inline">Save Quote</span>
            </button>
            {/* A link, not a button: this dials rather than acting on the page,
                so it belongs in the browser's normal navigation affordances —
                long-press to copy, right-click, and the keyboard behaviour a
                link already has. */}
            <Link
              href={CONTACT_TEL}
              aria-label={`Call ${CONTACT_NUMBER} for the best price`}
              className="flex h-10 items-center justify-center gap-2 rounded-[10px] border border-white bg-theme-muted text-[13px] font-semibold text-white shadow-[inset_0_-4px_4px_0_rgba(0,0,0,0.30),inset_0_3px_2.9px_0_rgba(255,255,255,0.20),0_4px_14.8px_0_rgba(0,0,0,0.21)] transition-colors hover:bg-theme-mid focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-9"
            >
              <PhoneIcon />
              Call for Best Price
            </Link>
          </div>

          <p className="text-center text-[11px] text-white/65">
            Price locked for 48 hrs when you save this quote
          </p>
        </div>
      </div>

      {/* CTAs */}
      {/* <div className="flex flex-col gap-2.5 mb-5">
        {isGenericDisplay ? (
          <div className="w-full flex items-start gap-2 rounded-md border border-theme-border bg-theme-subtle px-4 py-3 text-sm text-theme-mid">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-theme-muted" />
            <span>
              This is a general reference listing — pricing and availability
              vary by location. Request a quote or call us for real-time
              details.
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleAddToCart}
            className="w-full py-3.5 rounded-md text-lg sm:text-xl font-extrabold text-white bg-theme-primary hover:bg-theme-primary-dark hover:-translate-y-0.5 active:translate-y-0 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
          >
            {added ? (
              <>✓ Added to Cart!</>
            ) : (
              <>
                <ShoppingCart className="w-5 h-5" /> Add to Cart — $
                {activeProduct.sale_price}
              </>
            )}
          </button>
        )}
        <Link
          prefetch={false}
          href="/shipping-container-quote"
          className="w-full py-3 rounded-md text-base sm:text-lg font-bold border-2 border-theme-border hover:border-theme-primary hover:text-theme-primary transition-colors flex items-center justify-center gap-2"
        >
          <ClipboardList className="w-4.5 h-4.5" /> Request a Free Quote
        </Link>
        <Link
          prefetch={false}
          href={`tel:${CONTACT_NUMBER}`}
          className="w-full py-3 rounded-md text-base sm:text-lg font-bold text-white bg-theme-dark hover:bg-black transition-colors flex items-center justify-center gap-2"
        >
          <Phone className="w-4.5 h-4.5" /> Call {CONTACT_NUMBER} — Talk to an
          Expert
        </Link>
      </div> */}

      {/* Trust badges */}
      {/* <div className="flex flex-wrap gap-2 mb-5">
        {trustBadges.map((b) => (
          <span
            key={b.label}
            className="flex items-center gap-1.5 text-xs text-theme-muted bg-theme-subtle border border-theme-border rounded px-2.5 py-1.5 hover:border-theme-primary hover:text-theme-primary transition-colors"
          >
            <b.Icon className="w-3.5 h-3.5" /> {b.label}
          </span>
        ))}
      </div> */}

      {/* Actions row */}
      {/* <div className="flex items-center gap-4 sm:gap-5 pt-3.5 border-t border-theme-border text-xs text-theme-muted flex-wrap">
        <button
          type="button"
          onClick={handleToggleWishlist}
          className={`flex items-center gap-1.5 transition-colors ${
            isWishlisted(activeProduct.objectID)
              ? "text-theme-primary"
              : "hover:text-theme-primary"
          }`}
        >
          <Heart
            className={`w-3.5 h-3.5 ${isWishlisted(activeProduct.objectID) ? "fill-current" : ""}`}
          />
          {isWishlisted(activeProduct.objectID)
            ? "Saved to Wishlist"
            : "Save to Wishlist"}
        </button>
        <ShareButton title={activeProduct.title} />
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 hover:text-theme-primary transition-colors"
        >
          <Printer className="w-3.5 h-3.5" /> Print Spec Sheet
        </button>
      </div> */}

      {/* Sits with the location-conflict modal so both cart-blocking dialogs
          live in one place. */}
      {/* Sits with the other cart-blocking dialogs. */}
      {/* Everything it shows comes from the same state the ordering block
          above reads, and pressing it calls the same handler — so a variant or
          depot change moves both together and it cannot add a container the
          visitor was not looking at. */}
      <MobileAddToCartBar
        // What the gallery leads with: the video image, else the first photo.
        image={containerLeadImage(activeProduct, pdpMedia)}
        title={activeProduct.desc_title || activeProduct.title}
        price={priceDisplay.price}
        priceSuffix={priceDisplay.suffix}
        label={
          isGenericDisplay
            ? "Add To Cart"
            : added
              ? "Added"
              : !inStock
                ? "Sold Out"
                : "Add To Cart"
        }
        disabled={!isGenericDisplay && !inStock}
        onAddToCart={handleAddToCartClick}
        watch={addToCartRef}
      />

      <ZipGateModal
        open={zipGateOpen}
        onResolved={(postcode, depot) => {
          setPickedZip(postcode);
          setZipAsked(true);
          setZipGateRequested(false);
          syncZipToUrl(postcode);
          // On a reference listing the ZIP alone changes nothing — the page
          // still has no depot behind it. Handing the depot to the swap
          // moves the visitor onto the real container stocked near them,
          // which is the whole reason for asking here.
          if (isGenericDisplay && depot && locationChange?.onChange) {
            locationChange.onChange(depot);
          }
        }}
        onDismiss={() => {
          setZipAsked(true);
          setZipGateRequested(false);
        }}
      />

      <GuestLeadModal
        open={leadModalOpen}
        productTitle={activeProduct.desc_title || activeProduct.title}
        priceLabel={`${priceDisplay.price}${priceDisplay.suffix ?? ""}`}
        quoteLines={quoteLines}
        quoteTotal={quoteTotal}
        quoteTotalSuffix={priceDisplay.suffix}
        onSubmit={handleLeadSubmit}
        onDismiss={() => setLeadModalOpen(false)}
        onAddressZipChange={setPickedZip}
      />

    </div>
  );
}
