import { storefrontAnton, storefrontRoboto } from "@/lib/fonts";

/**
 * Paid-ad landing pages: no storefront header, footer, chat or cart. Each page
 * renders its own minimal header and footer, so a visitor from an ad has no
 * navigation to leave by (the client's brief: docs/reference/get-os-new-template.md).
 */
export default function LandingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`${storefrontRoboto.variable} ${storefrontAnton.variable} flex min-h-screen flex-col bg-white font-sans text-neutral-900`}>
      {children}
    </div>
  );
}
