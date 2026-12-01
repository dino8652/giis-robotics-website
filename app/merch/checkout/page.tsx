import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { merch } from "@/lib/merch/config";
import { Checkout } from "@/components/merch/checkout";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

// Only used when payments go through Stripe. With HCB, Buy now on the product page collects the
// details and sends the buyer straight to the club's HCB page, so this page sends people back.
export default function CheckoutPage() {
  if (merch.payments.provider === "hcb") redirect("/merch");
  return <main id="main"><Checkout /></main>;
}
