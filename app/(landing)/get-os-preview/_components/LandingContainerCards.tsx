import Image from "next/image";
import { FEATURED_CONTAINERS } from "@/config/featuredContainers";
import { ScrollToQuoteButton } from "./ScrollToQuoteButton";

/**
 * The four container cards (client brief, point 5): no price and no link to
 * the listing; each button scrolls back up to the hero's form.
 */
export function LandingContainerCards({ heading }: { heading: string }) {
  return (
    <section aria-labelledby="lp-containers-title" className="bg-neutral-100 px-[5%] py-12 sm:py-16">
      <h2 id="lp-containers-title" className="text-center text-3xl font-extrabold leading-tight text-theme-primary sm:text-[40px]">
        {heading}
      </h2>
      <p className="mx-auto mt-3 max-w-4xl text-center text-base text-neutral-700 sm:text-xl">
        New and used 20ft and 40ft containers, delivered from the hub nearest you.
      </p>
      <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURED_CONTAINERS.map((item) => (
          <li key={item.key} className="flex flex-col rounded-lg bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.12)] sm:p-5">
            <div className="relative aspect-7/6 overflow-hidden bg-white">
              <Image
                src={item.cardImage ?? item.image}
                alt={item.type}
                fill
                sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 22vw"
                className="object-cover"
              />
            </div>
            <h3 className="mt-4 text-xl font-medium leading-tight text-neutral-800 sm:text-2xl">{item.type}</h3>
            <p className="mt-2 mb-4 text-[14px] leading-snug text-neutral-600">{item.home?.desc ?? item.desc}</p>
            <div className="mt-auto">
              <ScrollToQuoteButton container={item.type} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
