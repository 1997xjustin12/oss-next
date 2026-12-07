import { HoverPrefetchLink as Link } from "@/components/shared/HoverPrefetchLink";
import { PlpLink } from "@/components/shared/PlpLink";
import Image from "next/image";
import { cacheLife } from "next/cache";
import { DEPOT_INDEX_PATH } from "@/lib/locations";
import { ROUTES } from "@/config/routes";
import { PciSeal } from "@/components/shared/PciSeal";

const CONTAINER_LINKS = [
  {
    href: `${ROUTES.PLP}?ptype=buy`,
    label: "Buy Shipping Containers",
  },
  {
    href: `${ROUTES.PLP}?ptype=rental`,
    label: "Rent Shipping Containers",
  },
  {
    href: `${ROUTES.PLP}?ptype=rto`,
    label: "Rent-To-Own",
  },
  {
    href: "/reefer-refrigerated-container",
    label: "Refrigerated Units",
  },
  {
    href: "/shipping-container-modified-containers-gallery",
    label: "Modified Containers",
  },
  {
    href: ROUTES.ACCESSORY_PRODUCTS,
    label: "Accessories",
  },
];

const RESOURCES_LINKS = [
  { href: "/shipping-container-faqs", label: "FAQ" },
  {
    href: "/types-of-shipping-containers",
    label: "Container Types",
  },
  {
    href: "/shipping-container-conditions",
    label: "Container Conditions",
  },
  {
    href: "/shipping-container-pictures-by-grades",
    label: "Container Grades",
  },
  {
    href: "/complete-shipping-container-delivery-guide",
    label: "Delivery Guide",
  },
  // Every post, old and new (docs/reference/blog-list-merge.md). /blogs redirects here.
  { href: ROUTES.WP_BLOG_LIST_PAGE(1), label: "Blogs" },
];

const COMPANY_LINKS = [
  {href:"/why-onsite-storage", label:"Why Onsite Storage"},
  {href:"/where-to-buy-shipping-containers", label:"Locations"},
  {href:"/special-promotions", label:"Onsite Special"},
  {href:"/sales-tax-exemption-request", label:"Tax Exemption"},
  {href:"/my-account", label:"My Account"},
];

const POLICY_LINKS = [
  {href:"/privacy-policy", label:"Privacy Policy"},
  {href:"/terms-and-conditions", label:"Terms And Conditions"},
  {href:"/terms-and-conditions#refund-policy", label:"Refunds And Returns"},
  {href:"/shipping-policy", label:"Shipping Policy"},
];

// Computed per render rather than at module scope: at module scope this would
// be evaluated once when the module first loads and then stay frozen for the
// life of the server process.
//
// Behind 'use cache' because under cacheComponents a bare `new Date()` in a
// Server Component is a prerender error — reading the current time makes the
// component impossible to prerender, and the build fails on it. Caching the
// read gives the same rollover behaviour the comment above describes (the
// value refreshes within the cache window, so the notice rolls over within a
// day of New Year with no redeploy) while keeping the page prerenderable.
async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function Footer() {
  const currentYear = await getCurrentYear();

  return (
    <footer
      className="bg-theme-footer pt-[54px] px-[5%] pb-[22px]"
      role="contentinfo"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr] gap-6 lg:gap-10 mb-8.5">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href={ROUTES.HOME} className="inline-flex items-center mb-3">
            {/* Unoptimized, as in the Navbar: the file is already the right size. */}
            <Image
              src="/images/logo/oss-logo-290.webp"
              alt="On-site Storage Solutions"
              width={145}
              height={40}
              unoptimized
            />
          </Link>
          <p className="text-[13px] text-[#8a8a8a] leading-[1.65] mb-[15px]">
            America&apos;s leading shipping container wholesaler since 2002. New
            and used containers for sale, rent, and lease-to-own across the
            United States and Canada.
          </p>
          <div className="flex flex-col gap-2">
            <a
              href="tel:8889779085"
              className="text-[13px] text-[#888] flex items-center gap-[7px] transition-colors hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                className="fill-theme-primary shrink-0"
                aria-hidden="true"
              >
                <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1v3.5a1 1 0 01-1 1A17 17 0 013 5a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z" />
              </svg>
              (888) 977-9085
            </a>
            <a
              href="mailto:info@onsitestorage.com"
              className="text-[13px] text-[#888] flex items-center gap-[7px] transition-colors hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                className="fill-theme-primary shrink-0"
                aria-hidden="true"
              >
                <path d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
              </svg>
              info@onsitestorage.com
            </a>
            {/* Was <a href="/locations">, which 404s: the /locations family
                does not exist in the pages API. It returned HTTP 200 with the
                Not Found page, so it never showed up as a broken link — see
                F1/F8 in docs/audits/AGENTIC_READINESS.md. The per-city depot
                pages live under /where-to-buy-shipping-containers, which is
                real, in the sitemap, and carries the LocalBusiness markup.
                <Link>, not <a>, per the project's own navigation rule. */}
            <Link
              href={DEPOT_INDEX_PATH}
              className="text-[13px] text-[#888] flex items-center gap-[7px] transition-colors hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                className="fill-theme-primary shrink-0"
                aria-hidden="true"
              >
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
              </svg>
              21050 Union Street Suite 4, Wildomar, CA 92595
            </Link>
          </div>
        </div>

        <div>
          <h2 className="text-[12.5px] font-bold text-[#ccc] uppercase tracking-[.06em] mb-[13px]">
            Containers
          </h2>
          {CONTAINER_LINKS.map(({ href, label }, index) => {
            return (
              <PlpLink
                key={`container-link-${index}-${href}`}
                href={href}
                className="block text-[13px] text-[#8a8a8a] mb-2 transition-colors hover:text-white"
              >
                {label}
              </PlpLink>
            );
          })}
        </div>

        <div>
          <h2 className="text-[12.5px] font-bold text-[#ccc] uppercase tracking-[.06em] mb-[13px]">
            Resources
          </h2>
          {RESOURCES_LINKS.map(({href, label}, index) => {
            return (
              <Link
                key={`resources-link-${index}-${href}`}
                href={href}
                className="block text-[13px] text-[#8a8a8a] mb-2 transition-colors hover:text-white"
              >
                {label}
              </Link>
            );
          })}
        </div>

        <div>
          <h2 className="text-[12.5px] font-bold text-[#ccc] uppercase tracking-[.06em] mb-[13px]">
            Company
          </h2>
          {COMPANY_LINKS.map(({href, label}, index) => {
            return (
              <Link
                key={`company-link-${index}-${href}`}
                href={href}
                className="block text-[13px] text-[#8a8a8a] mb-2 transition-colors hover:text-white"
              >
                {label}
              </Link>
            );
          })}
        </div>

        <div>
          <h2 className="text-[12.5px] font-bold text-[#ccc] uppercase tracking-[.06em] mb-[13px]">
            Policy
          </h2>
          {POLICY_LINKS.map(({href, label}, index) => {
            return (
              <Link
                key={`policy-link-${index}-${href}`}
                href={href}
                className="block text-[13px] text-[#8a8a8a] mb-2 transition-colors hover:text-white"
              >
                {label}
              </Link>
            );
          })}
        </div>
      </div>
      

      <div className="border-t border-[#1f1f1f] pt-5 flex justify-between items-center flex-wrap gap-3">
        <p className="text-xs text-[#8a8a8a]">
          © {currentYear} On-Site Storage Solutions, Inc. | All Rights Reserved ·{" "}
          <Link
            href="/privacy-policy"
            className="text-[#a3a3a3] underline underline-offset-2 transition-colors hover:text-white"
          >
            Privacy Policy
          </Link>{" "}
          ·{" "}
          <Link
            href="/terms-and-conditions"
            className="text-[#a3a3a3] underline underline-offset-2 transition-colors hover:text-white"
          >
            Terms of Use
          </Link>{" "}
          ·{" "}
          <Link
            href={ROUTES.SITEMAP}
            className="text-[#a3a3a3] underline underline-offset-2 transition-colors hover:text-white"
          >
            Sitemap
          </Link>
        </p>
        <div className="flex gap-[9px] flex-wrap items-center">
          {/* Renders nothing until NEXT_PUBLIC_SITESEAL_CODE is set. */}
          <PciSeal />
          {[
            "BBB Accredited",
            "Satisfaction Guaranteed",
            "Licensed & Insured",
          ].map((cert) => (
            <span
              key={cert}
              className="bg-white/[.04] border border-white/[.07] text-[#8a8a8a] text-[11px] px-[9px] py-1 rounded-[2px] font-semibold"
            >
              {cert}
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
}
