import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { site, navEvents } from "@/lib/content";
import { session } from "@/lib/auth";
import { merch, sgd, usd, usdFor, hcbPayUrl, productById, colourById, inkById } from "@/lib/merch/config";
import { refSchema } from "@/lib/merch/schema";
import { getOrder } from "@/lib/merch/store";
import { STATUS_LABEL, confirmFromReturn } from "@/lib/merch/orders";
import { payment, provider, paymentsOn } from "@/lib/merch/payment";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

type Props = { params: Promise<{ ref: string }>; searchParams: Promise<{ payment_intent?: string; redirect_status?: string }> };

async function Order({ params, searchParams }: Props) {
  const raw = (await params).ref;
  await connection(); // per-request: depends on who is signed in
  const s = await session();
  if (!s) redirect(`/join?next=${encodeURIComponent(`/merch/order/${raw}`)}`);
  const ref = refSchema.safeParse(raw);
  const found = ref.success ? await getOrder(ref.data) : null;
  if (!found || found.email !== s.email) notFound(); // never confirm that someone else's order exists
  // Back from paying: ask Stripe directly so the page is right even before the webhook arrives.
  const sp = await searchParams;
  const o = sp.payment_intent ? await confirmFromReturn(found, sp.payment_intent).catch(() => found) : found;

  const p = productById(o.design.productId)!, c = colourById(o.design.colourId)!, i = inkById(o.design.inkId)!;
  const waiting = o.status === "pending_payment";
  // Back from Stripe before its webhook has landed: the money is on its way, so don't ask again.
  const confirming = waiting && !!sp.payment_intent && sp.redirect_status !== "failed";
  const title = confirming ? "Payment received." : waiting ? "Almost yours." : `${STATUS_LABEL[o.status]}.`;
  const lede = confirming ? `Stripe is still confirming it (some methods, like PayNow, take a moment). You’ll get an email at ${o.email} in a minute, and this page updates when you reload it.`
    : waiting ? "Your design is saved. Pay to send it to the printer."
    : o.status === "cancelled" ? "This order was cancelled. Questions? Email the club."
    : `We’ll email ${o.email} when it’s ready to pick up.`;

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <p className="font-mono text-uv">Order {o.ref}</p>
        <h1 className="mt-3 font-display text-[clamp(2.6rem,6vw,5.5rem)] font-black leading-[0.9] tracking-[-0.04em]">{title}</h1>
        <p className="mt-5 max-w-lg text-lg text-muted-foreground">{lede}</p>
        <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-ink pt-6 text-sm">
          <dt className="text-ink-3">Item</dt><dd>{o.design.qty} × {p.name}, {c.name}, {o.design.size}</dd>
          <dt className="text-ink-3">Front</dt><dd>Club logo, left chest</dd>
          <dt className="text-ink-3">Your design</dt><dd>{o.design.name ? <><span className="font-mono">{o.design.name}</span> in {i.name.toLowerCase()}</> : null}{o.design.name && o.design.layers.length ? " · " : ""}{o.design.layers.length ? `${o.design.layers.length} ${o.design.layers.length === 1 ? "item" : "items"} on the ${[...new Set(o.design.layers.map((l) => (l.view === "back" ? "back" : `${l.view} sleeve`)))].join(", ")}` : ""}</dd>
          <dt className="text-ink-3">Total</dt><dd className="font-semibold">{sgd(o.pricing.total)}</dd>
          <dt className="text-ink-3">Pickup</dt><dd>{merch.fulfilment.pickupLocation}</dd>
          <dt className="text-ink-3">Takes</dt><dd>{merch.leadTime} after payment</dd>
          <dt className="text-ink-3">Status</dt><dd>{confirming ? "Confirming payment" : STATUS_LABEL[o.status]}</dd>
        </dl>
        <p className="mt-8 flex flex-wrap gap-3"><Link href="/account#orders" className="btn btn-line">My orders</Link><Link href="/merch" className="btn btn-line">Back to the shop</Link></p>
      </div>
      {waiting && !confirming && (
        <div className="self-start border border-ink bg-sheet p-[clamp(16px,3vw,32px)]">
          <h2 className="font-display text-3xl font-black tracking-tight">Pay {sgd(o.pricing.total)}</h2>
          <p className="mt-3 text-sm text-ink-2">{provider === "hcb" ? `Paid on HCB already? The crew checks payments every day and marks your order paid; you’ll get an email. Not yet? Pay ${usd(usdFor(o.pricing.total))} by card on the club’s Hack Club page.` : "Card, Apple Pay, Google Pay or PayNow, on Stripe’s secure page. We never see your card details."}</p>
          <div className="mt-6">{paymentsOn() ? <Link href={provider === "hcb" ? hcbPayUrl({ ref: o.ref, total: o.pricing.total, name: o.customer.fullName, email: o.email }) : `/merch/checkout?ref=${o.ref}`} className="flex h-12 w-full items-center justify-center rounded-full bg-black text-base font-medium text-white hover:bg-neutral-800">{provider === "hcb" ? `Pay ${usd(usdFor(o.pricing.total))} on HCB` : `Pay ${sgd(o.pricing.total)}`}</Link> : <p className="border border-dashed border-ink p-4 text-sm">Online payment is being switched on. Your order {o.ref} is saved; come back soon.</p>}</div>
          <p className="mt-2 text-xs text-ink-3">Made to order: no refunds once it goes to the printer. {merch.gstNote}</p>
        </div>
      )}
    </div>
  );
}

export default function OrderPage({ params, searchParams }: Props) {
  return (
    // The nav reads the URL, so on this per-order route it renders inside the Suspense boundary too.
    <Suspense fallback={<main id="main" className="grid min-h-[60vh] place-items-center text-ink-3">Loading your order…</main>}>
      <a href="#main" className="skip">Skip to content</a>
      <SiteNav events={navEvents} instagram={site.instagram.url} />
      <main id="main" className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)] pb-24 pt-16">
        <Order params={params} searchParams={searchParams} />
      </main>
      <SiteFooter />
    </Suspense>
  );
}
