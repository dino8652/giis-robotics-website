import type { Metadata } from "next";
import { site, navEvents } from "@/lib/content";
import { merch, enabledProducts, sgd } from "@/lib/merch/config";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";
import { Catalog } from "@/components/merch/catalog";

const from = Math.min(...enabledProducts().map((p) => p.price + merch.name.surcharge));

export const metadata: Metadata = {
  title: "Merch",
  description: `GIIS Robotics Club hoodies and tees: the club logo on the front, and your name, your own drawing or your own image on the back. From ${sgd(from)}, made to order in ${merch.leadTime}.`,
};

export default function MerchPage() {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <SiteNav events={navEvents} instagram={site.instagram.url} />
      <main id="main" className="bg-white">
        <Catalog />
      </main>
      <SiteFooter />
    </>
  );
}
