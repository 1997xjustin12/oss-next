import Image from "next/image";
import { AccentText } from "@/components/shared/AccentText";
import { HOME_HEADING_DEFAULTS } from "@/config/homeContent";

// Each logo names its company: the logos are the point of the band (who works with us).
// The carousel shows the list twice for a seamless loop; the second copy has alt="".
export type TrustedLogo = { src: string; alt: string };
type Logo = TrustedLogo;

const LOGOS: Logo[] = [
  {
    src: "https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2025/08/21054023/download-1-150x150-1.webp",
    alt: "Toyota",
  },
  {
    src: "https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2025/08/21054024/download-3-1-150x150-1.webp",
    alt: "Walt Disney",
  },
  {
    src: "https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2025/08/21054024/download-2-1-150x150-1.webp",
    alt: "Walmart",
  },
  {
    src: "https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2025/08/21054025/download-7-150x150-1.webp",
    alt: "Air Liquide",
  },
  {
    src: "https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2025/08/21054026/download-8-150x150-1.webp",
    alt: "BNSF Railway",
  },
  {
    src: "https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2025/08/21054027/download-1-1-150x150-1.webp",
    alt: "TruGreen",
  },
  {
    src: "https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2025/08/21054027/download-6-150x150-1.webp",
    alt: "Advance Auto Parts",
  },
  {
    src: "https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2025/08/21054028/download-9-150x150-1.webp",
    alt: "Boeing",
  },
  {
    src: "https://onsite-cdn.sfo3.cdn.digitaloceanspaces.com/wp-content/uploads/2025/08/21054029/download-10-150x150-1.webp",
    alt: "FedEx",
  },
];

/**
 * `logos`: another page's own set (the for-sale and rental pages show
 * WordPress's 31, named, at 1000 px, so those go through the optimizer and sit
 * on a white tile in dark mode). `heading={null}`: no heading, for a page
 * whose band above already says it. `background`: the band's colours (the
 * /all-city/ pages' light grey). `colour`: the logos in colour, not grey
 * until hovered, on white tiles in dark mode (some logos are black).
 * `align`: the heading's side (the rent-to-own page centres it). `intro`: a
 * line under the heading. `headingId`: names the section by its heading.
 */
export function TrustedBySection({
  heading = HOME_HEADING_DEFAULTS['trustedBy.h2'],
  logos,
  background = 'dark:bg-gray-950',
  colour = false,
  align = 'left',
  intro,
  headingId,
}: {
  heading?: string | null;
  logos?: readonly TrustedLogo[];
  background?: string;
  colour?: boolean;
  align?: 'left' | 'center';
  intro?: string;
  headingId?: string;
}) {
  const list = logos ?? LOGOS;
  const custom = logos !== undefined;
  return (
    <section aria-labelledby={heading !== null ? headingId : undefined} className={`py-8 sm:py-10 overflow-hidden ${background}`}>
      <style>{`
        @keyframes marquee {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        .logo-track {
          animation: marquee 25s linear infinite;
        }
        .logo-track:hover {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .logo-track { animation: none; }
        }
      `}</style>

      {heading !== null && (
        <div className={`max-w-[1280px] mx-auto px-5 sm:px-10 mb-6 sm:mb-8 ${align === 'center' ? 'text-center' : ''}`}>
          <h2 id={headingId} className={`font-bold dark:text-white ${align === 'center' ? 'text-2xl sm:text-[28px] leading-tight text-theme-dark' : 'text-lg sm:text-[20px]'}`}>
            <AccentText text={heading} accentClassName="text-theme-primary dark:text-red-400" />
          </h2>
          {intro && <p className="mt-3 text-[15px] sm:text-base leading-relaxed text-theme-dark dark:text-neutral-300">{intro}</p>}
        </div>
      )}

      <div className="overflow-hidden">
        <div className="logo-track flex w-max" role="group" aria-label="Trusted organizations carousel">
          {[...list, ...list].map((logo, i) => (
            <div key={i} className={`flex items-center justify-center mx-4.75 w-34.75 h-25 ${custom || colour ? 'rounded-md dark:bg-white' : ''}`}>
              <Image
                src={logo.src}
                // The second copy only makes the loop seamless: named once, not twice.
                alt={i < list.length ? logo.alt : ""}
                width={120}
                height={80}
                // The default set is already 150x150 on the CDN: the optimizer had nothing to gain.
                unoptimized={!custom}
                className={`object-contain ${colour ? '' : 'grayscale hover:grayscale-0 dark:grayscale-0 transition-[filter] duration-300'}`}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
