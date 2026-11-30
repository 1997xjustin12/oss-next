"use client";

import dynamic from "next/dynamic";
import { HoverPrefetchLink as Link } from "@/components/shared/HoverPrefetchLink";
import { PlpLink } from "@/components/shared/PlpLink";
import { ChevronRight } from "lucide-react";
import {
  getCustomFieldValue,
  isContainerHit,
  isInStockHit,
} from "@/lib/pricing";
import type { ProductHit } from "@/types/product";
import { ProductImageGallery } from "@/components/product/ProductImageGallery";
import type { LocationChangeStrategy } from "./DeliveryZipCheck";
import { BASE_URL } from "@/lib/helpers";
import { ROUTES } from "@/config/routes";
import { keyphraseHeading } from "@/lib/productSeo";
import { videoSizeKey } from "@/lib/productVideos";
import { videosForSize } from "@/config/productVideos";
import { getContainerVideo } from "@/lib/containerVideo";
import { getContainerImages } from "@/lib/containerImages";
import { usePdpMedia } from "@/context/PdpMediaContext";
import { YouTubeEmbed } from "@/components/product/YouTubeEmbed";
import { InfoCard } from "@/components/ui/InfoCard";

// Only one panel renders per page (an admin switch picks which), so each gets
// its own chunk and the other is never downloaded. Still server-rendered:
// next/dynamic keeps SSR on by default.
const ProductInfoPanel = dynamic(() => import("./ProductInfoPanel").then((m) => m.ProductInfoPanel));
const ProductInfoPanelV2 = dynamic(() => import("./ProductInfoPanelV2").then((m) => m.ProductInfoPanelV2));

const base = BASE_URL.replace(/\/$/, "");

// The two ways to pay, as shown under the videos. Kept here rather than inline
// so both cards are edited in one place and can't drift apart in shape.
//
// InfoCard works out for itself whether an href is on our own domain (client
// navigation) or off-site (new tab with rel="noopener"), so these can stay in
// whatever form they were given in.
const PAYMENT_OPTIONS: { items: string[]; href: string }[] = [
  {
    items: [
      "Option 1 Rent-To-Own (RTO)",
      "Everyone Qualifies No Credit Check Required",
    ],
    href: ROUTES.RENT_TO_OWN,
  },
  {
    items: [
      "Option 2 Purchase Financing",
      "Lower monthly rate available Requires FICA score above 550",
    ],
    // TimePayment's application form — third-party, so it opens in a new tab.
    href: "https://apply.timepayment.com/about-financing/?module=easyapply&version=1.0.0&dealercode=06DJF&id=&apptype=C%2CB&ref=&pv=&officecode=&applicationurl=https%3A%2F%2Fapply.timepayment.com%2Fldaweb%2Fdefault.aspx&x=266&y=76",
  },
];

function getListingCrumb(product: ProductHit) {
  if (!isContainerHit(product)) {
    // Was `ptype=accesories` (missing an "s") — silently fell through to the
    // default (buy) PLP view instead of the accessories-filtered one, since
    // the PLP only special-cases the correctly-spelled value.
    return {
      label: "Shipping Containers Accessories For Sale",
      href: ROUTES.PLP_ACCESSORIES,
    };
  }
  const paymentType = getCustomFieldValue(product, "payment_type");
  if (paymentType === "rental")
    return {
      label: "Shipping Containers For Rent",
      href: `${base}/sale-shipping-containers/?ptype=rental`,
    };
  if (paymentType === "rto")
    return {
      label: "Shipping Containers For Rent-To-Own",
      href: `${base}/sale-shipping-containers/?ptype=rto`,
    };
  return {
    label: "Shipping Containers For Sale",
    href: `${base}/sale-shipping-containers/?ptype=buy`,
  };
}

type Props = {
  relatedProducts: ProductHit[];
  activeProduct: ProductHit;
  onVariantChange: (product: ProductHit) => void;
  /** Forwarded to ProductInfoPanel's ZIP field — see LocationChangeStrategy. */
  locationChange?: LocationChangeStrategy;
  /** Render the V2 info panel instead of the default one — see lib/productPanel. */
  panelV2?: boolean;
};

export function ProductVariantShell({
  relatedProducts,
  activeProduct,
  onVariantChange,
  locationChange,
  panelV2 = false,
}: Props) {
  const crumb = getListingCrumb(activeProduct);
  const keyphrase = keyphraseHeading(activeProduct);
  // Which summary the store is showing, decided on the server and passed down
  // rather than read here: this is a Client Component, and a fetch from the
  // browser would render one panel and then swap it under the visitor.
  const InfoPanel = panelV2 ? ProductInfoPanelV2 : ProductInfoPanel;

  // Keyed off the active product, so the size-specific slot follows the size
  // picker. Cheap enough to recompute on render — two object lookups.
  const videos = videosForSize(videoSizeKey(activeProduct));
  // Resolved from the active product, so a variant or depot change swaps it
  // with the photographs rather than leaving a 40ft walkaround above a 20ft
  // container. Null for the products with no film, which is most of them.
  const pdpMedia = usePdpMedia();
  const containerVideo = getContainerVideo(activeProduct, pdpMedia);
  /**
   * Curated photographs when this spec has them, the product's own otherwise.
   *
   * A replacement rather than an addition: a content manager who picks the
   * shots for a spec means those instead of the record's, not alongside them.
   * Resolved from `activeProduct`, so changing size, condition or grade swaps
   * the set with everything else on the page.
   */
  const curatedImages = getContainerImages(activeProduct, pdpMedia);
  const allImages =
    curatedImages.length > 0
      ? curatedImages
      : (activeProduct.images ?? []).map((img) => img.src).filter(Boolean);

  return (
    <>
      {/* BREADCRUMB */}
      <div className="flex items-center gap-1.5 flex-wrap px-4 sm:px-[5%] py-3 text-xs sm:text-sm text-theme-muted bg-theme-subtle border-b border-theme-border">
        <Link
          href={ROUTES.HOME}
          className="hover:text-theme-primary transition-colors"
        >
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 opacity-40" />
        <PlpLink
          href={crumb.href}
          className="hover:text-theme-primary transition-colors"
        >
          {crumb.label}
        </PlpLink>
        <ChevronRight className="w-3.5 h-3.5 opacity-40" />
        <span className="text-theme-dark font-semibold">
          {activeProduct.title}
        </span>
      </div>

      {/* PRODUCT GRID */}
      <section className="px-4 sm:px-[5%] py-8 sm:py-10">
        <div className="my-4 sm:my-5">
          {/* 42px was unconditional, so on a phone this ran to seven lines and
              pushed the gallery below the fold. Scaled for the viewport it
              carries the same weight in two. */}
          <h1 className="text-[22px] font-bold leading-[27px] sm:text-[42px] sm:leading-[42px]">
            {/* The page's one H1, led by the marketing team's focus keyphrase
                where there is one (lib/productSeo.ts). */}
            {keyphrase ? (
              <>
                <span className="text-theme-primary">{keyphrase}:</span>
                &nbsp;{activeProduct.desc_title || activeProduct.title}
              </>
            ) : (
              activeProduct.title
            )}
          </h1>
        </div>
        <section className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-8 lg:gap-10">
          {/* Gallery + quick specs */}
          <div className="lg:sticky lg:top-6 self-start w-full">
            {/* Keyed on the product so the gallery remounts when the variant
                or depot changes. It holds the selected image index in its own
                state and never resets it on an `images` change — harmless back
                when a location change was a full navigation, but a swap keeps
                the component alive, so a visitor on image 4 of a six-image
                container would land on images[4] of a two-image one. */}
            <ProductImageGallery
              key={String(activeProduct.objectID)}
              images={allImages}
              video={containerVideo}
              // No tag badge: a container's `tags` are catalogue labels ("40'
              // Product Template", "Rent-to-Own", a depot name), never a
              // promotion, and the first of them showed as "* PRODUCT TEMPLATE".
              title={activeProduct.title}
              keyphrase={keyphrase}
              inStock={isInStockHit(activeProduct)}
            />
            <div className="hidden lg:block">
              {/* Videos for the size currently selected. Re-derived from
              activeProduct, so switching size in the picker swaps the
              size-specific video without any state of its own. */}
              {videos.length > 0 && (
                <div className="grid grid-cols-3 gap-[20px] mt-5">
                  {videos.map((video) => (
                    <YouTubeEmbed key={video.id} video={video} />
                  ))}
                </div>
              )}

              <h2 className="mt-6 text-center text-[16px] font-medium">
                Containers For Every Budget -{" "}
                <span className="text-theme-primary">Low Monthly Payments</span>
              </h2>

              <div className="grid grid-cols-2 gap-[20px] mt-5">
                {PAYMENT_OPTIONS.map((option) => (
                  <InfoCard
                    key={option.items[0]}
                    items={option.items}
                    href={option.href}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Product info */}
          <InfoPanel
            product={activeProduct}
            relatedProducts={relatedProducts}
            categoryLabel={crumb.label}
            onVariantChange={onVariantChange}
            locationChange={locationChange}
          />
        </section>
      </section>
    </>
  );
}
