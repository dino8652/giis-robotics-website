import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { site, navEvents } from "@/lib/content";
import { merch, enabledProducts, productById, sgd } from "@/lib/merch/config";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";
import { Shop } from "@/components/merch/shop";

export const generateStaticParams = () => enabledProducts().map((p) => ({ id: p.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = productById((await params).id);
  if (!p) return {};
  return {
    title: `${p.name} · Merch`,
    description: `${p.name}, ${sgd(p.price)}. ${p.blurb} The club logo on the front, your name or your own design on the back. Made to order in ${merch.leadTime}.`,
    alternates: { canonical: `/merch/${p.id}` },
  };
}

async function Product({ params }: { params: Promise<{ id: string }> }) {
  const p = productById((await params).id);
  if (!p?.enabled) notFound();
  return <Shop productId={p.id} />;
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <SiteNav events={navEvents} instagram={site.instagram.url} />
      <main id="main" className="bg-white">
        <Suspense fallback={<div className="min-h-[80vh]" />}><Product params={params} /></Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
