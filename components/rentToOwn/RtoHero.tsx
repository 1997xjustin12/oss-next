import Image from "next/image";
import { AccentText } from "@/components/shared/AccentText";
import { CornerRibbon } from "./CornerRibbon";
import type { CSSProperties } from "react";
import type { RtoAlign, RtoHeroProps } from "@/types/rtoPage";

type Props = { hero: RtoHeroProps };

const ALIGN: Record<RtoAlign, string> = {
  left: "items-start text-left",
  center: "items-center text-center",
  right: "items-end text-right",
};

/** Photos side by side from sm up; one is the whole width. */
const COLUMNS = ["", "sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-3"];

/**
 * The hero (2026 redesign, docs/reference/rent-to-own-financing-page.md §4.2):
 * up to three photos side by side under a dark layer, the corner ribbon, the
 * page's h1 and a line with highlighted words. Everything is set in Admin →
 * Rent-To-Own Page; with no photo picked, the fallback colour shows.
 *
 * On a phone only the first photo shows, the whole width: three slivers of
 * 130 px say nothing. The first photo is the LCP element, so it is preloaded;
 * the others load lazily (and not at all on a phone, where they are hidden).
 */
export function RtoHero({ hero }: Props) {
  const { images, ribbon } = hero;
  const highlight = { "--rto-hl": hero.highlightColor } as CSSProperties;

  return (
    <section
      style={{ backgroundColor: hero.fallbackColor }}
      className="relative isolate flex min-h-80 overflow-hidden px-[5%] pb-14 pt-28 sm:min-h-96 sm:py-20"
    >
      {images.length > 0 && (
        <>
          <div
            aria-hidden
            className={`absolute inset-0 -z-20 grid grid-cols-1 ${COLUMNS[images.length]}`}
          >
            {images.map((image, i) => (
              <div
                key={`${image.src}-${i}`}
                className={`relative ${i > 0 ? "hidden sm:block" : ""}`}
              >
                <Image
                  src={image.src}
                  alt=""
                  fill
                  {...(i === 0
                    ? { preload: true, fetchPriority: "high" as const }
                    : {})}
                  sizes={`(min-width: 640px) ${Math.round(100 / images.length)}vw, 100vw`}
                  className="object-cover"
                />
              </div>
            ))}
          </div>
          {/* Over the photos only: the fallback colour shows as set. */}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-black"
            style={{ opacity: hero.overlay / 100 }}
          />
        </>
      )}

      {ribbon.show && ribbon.text && (
        <CornerRibbon
          text={ribbon.text}
          background={ribbon.background}
          color={ribbon.color}
        />
      )}

      <div
        className={`flex w-full flex-col justify-center ${ALIGN[hero.align]}`}
      >
        <h1
          style={{ ...highlight, color: hero.headingColor }}
          className="max-w-5xl text-3xl font-bold leading-tight drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)] sm:text-5xl"
        >
          {/* `[[…]]` words in the highlight colour (the rental page's "Best Prices"). */}
          <AccentText text={hero.heading} accentClassName="text-(--rto-hl)" />
        </h1>
        {hero.subheading && (
          <p
            style={{ ...highlight, color: hero.textColor }}
            className="mt-4 max-w-5xl text-lg leading-snug drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)] sm:text-2xl"
          >
            <AccentText
              text={hero.subheading}
              accentClassName="font-bold text-(--rto-hl)"
            />
          </p>
        )}
      </div>
    </section>
  );
}
