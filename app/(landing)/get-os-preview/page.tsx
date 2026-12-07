import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ROUTES } from "@/config/routes";
import { getGbpPage, getGbpShared, getGbpTemplate } from "@/services/gbp.service";
import { getReviews } from "@/services/review.service";
import { GbpTemplate } from "../../(gbp)/_components/GbpTemplate";

/*
 * TEMPORARY PREVIEW (2026-12-07) of the client's paid-ad landing page
 * (docs/reference/get-os-new-template.md). Since the GBP template presets, it is
 * the real thing: the /get record on the published Landing template (its code
 * seed until someone publishes it in Admin → GBP Pages → Templates), whatever
 * template /get itself uses. Drafts show in the admin preview instead.
 * The quote forms are not connected: they never send a lead.
 */

export const metadata: Metadata = {
  title: { absolute: "Shipping Containers For Sale - Free Quote | On-Site Storage Solutions" },
  description:
    "New and used 20ft and 40ft shipping containers delivered from a local hub. Buy, rent, or rent-to-own. Get a free quote in minutes.",
  alternates: { canonical: ROUTES.GET_OS_PREVIEW },
  openGraph: {
    images: [{ url: "/images/home-banners/hero-image.webp", width: 1672, height: 941 }],
  },
  robots: { index: false, follow: false },
};

export default async function GetOsPreviewPage() {
  const [page, shared, template, reviews] = await Promise.all([
    getGbpPage("get"),
    getGbpShared(),
    getGbpTemplate("landing"),
    getReviews(),
  ]);
  if (!page) notFound();
  return <GbpTemplate page={page} shared={shared} template={template} reviews={reviews} />;
}
