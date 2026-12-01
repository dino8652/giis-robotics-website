import type { Metadata } from "next";
import { Suspense } from "react";
import { site, navEvents } from "@/lib/content";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";
import { AccountDashboard } from "@/components/site/account";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <SiteNav events={navEvents} instagram={site.instagram.url} />
      <main id="main"><Suspense><AccountDashboard /></Suspense></main>
      <SiteFooter />
    </>
  );
}
