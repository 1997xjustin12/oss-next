import type { Metadata } from "next";
import { HowItWorks } from "@/components/shared/HowItWorks";
import { OnsiteDifference } from "@/components/shared/OnsiteDifference";
import { TrustedBySection } from "@/components/shared/TrustedBySection";
import { HOME_HEADING_DEFAULTS } from "@/config/homeContent";
import { ROUTES } from "@/config/routes";
import { HOW_IT_WORKS_STEPS } from "@/lib/data/howItWorksSteps";
import { getReviews } from "@/services/review.service";
import { HomeReviews } from "../../(market)/(home)/_components/HomeReviews";
import { ClosingQuote } from "./_components/ClosingQuote";
import { LandingContainerCards } from "./_components/LandingContainerCards";
import { LandingFooter } from "./_components/LandingFooter";
import { LandingHeader } from "./_components/LandingHeader";
import { LandingHero } from "./_components/LandingHero";
import { LANDING_PHONE } from "./_components/landingPhone";
import { StickyCallBar } from "./_components/StickyCallBar";

/*
 * TEMPORARY PREVIEW (2026-12-07) of the client's paid-ad landing page, built
 * from homepage version 1 and the client's brief
 * (docs/reference/get-os-new-template.md, section A). It shows the layout
 * before the GBP template work starts; nothing here is admin-editable yet.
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

/** The four steps, without the links out (the listing, the delivery guide) and with this page's number. */
const STEPS = HOW_IT_WORKS_STEPS.map((step, index) => ({
  title: step.title,
  desc:
    index === 0
      ? `Pick the size and condition you need, or call ${LANDING_PHONE.display} for personal guidance.`
      : index === 3
        ? "Your shipping container ships from the nearest of our depots and is placed where you need it. Delivery typically takes 3 to 7 days after checkout."
        : step.desc,
}));

const HERO_BULLETS = [
  "New & used 20ft and 40ft containers",
  "Buy, rent, or rent-to-own",
  "Guaranteed lowest prices, no hidden fees",
] as const;

const CLOSING_POINTS = [
  "No obligation: free pricing, always",
  "Same-day response from our team",
  "Buy, rent, or rent-to-own options",
  "Delivery from a hub near you",
] as const;

export default async function GetOsPreviewPage() {
  const reviews = await getReviews();

  return (
    <>
      <LandingHeader />
      <main className="flex-1">
        <LandingHero
          h1={HOME_HEADING_DEFAULTS["hero.h1"]}
          h2={HOME_HEADING_DEFAULTS["hero.h2"]}
          formHeading={HOME_HEADING_DEFAULTS["quoteForm.h2"]}
          bullets={HERO_BULLETS}
        />
        <TrustedBySection heading={HOME_HEADING_DEFAULTS["trustedBy.h2"]} />
        <LandingContainerCards heading={HOME_HEADING_DEFAULTS["rightContainer.h2"]} />
        <OnsiteDifference
          button={`Call Now: ${LANDING_PHONE.display}`}
          buttonHref={`tel:${LANDING_PHONE.tel}`}
        />
        <HowItWorks steps={STEPS} button={{ label: "", href: "" }} />
        <HomeReviews heading={HOME_HEADING_DEFAULTS["reviews.h2"]} reviews={reviews} />
        <ClosingQuote heading={HOME_HEADING_DEFAULTS["quoteForm.h2"]} points={CLOSING_POINTS} />
      </main>
      <LandingFooter />
      <StickyCallBar />
    </>
  );
}
