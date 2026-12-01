import { after } from "next/server";
import { session } from "@/lib/auth";
import { hit, clientIp } from "@/lib/limit";
import { orderSchema, firstIssue } from "@/lib/merch/schema";
import { createOrder, attachPrintFiles, startPayment } from "@/lib/merch/orders";
import { provider, paymentsOn } from "@/lib/merch/payment";
import { hcbPayUrl } from "@/lib/merch/config";
import { ordersFor } from "@/lib/merch/store";
import { json, guarded, buyerView } from "@/lib/merch/http";

// Place an order. Signed-in Club Pass holders only; the email comes from the session, never the
// body. Every price is recalculated here from lib/merch/config.ts.
export function POST(request: Request) {
  return guarded(async () => {
    const s = await session();
    if (!s) return json({ ok: false, error: "Sign in with your Club Pass to order." }, 401);
    if (await hit(`merch:order:ip:${clientIp(request)}`, 20, 3600)) return json({ ok: false, error: "Too many orders from this network. Try again later." }, 429);
    if (await hit(`merch:order:email:${s.email}`, 5, 3600)) return json({ ok: false, error: "That’s a lot of orders in an hour. Try again later, or email the club." }, 429);

    let body: unknown;
    try { body = await request.json(); } catch { return json({ ok: false, error: "Bad request." }, 400); }
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) return json({ ok: false, error: firstIssue(parsed.error) }, 400);

    if (!paymentsOn()) return json({ ok: false, error: "Online payment isn’t switched on yet. Try again soon." }, 503);
    const r = await createOrder(s.email, parsed.data);
    if (!r.ok) return json(r, 400);
    const o = r.order;
    // Print files are built after the response, so the buyer isn't kept waiting.
    after(() => attachPrintFiles(o.ref, o.design).catch((e) => console.error("merch print files", o.ref, e)));
    if (provider === "hcb") return json({ ok: true, ref: o.ref, total: o.pricing.total, payUrl: hcbPayUrl({ ref: o.ref, total: o.pricing.total, name: o.customer.fullName, email: o.email }) });
    // A PaymentIntent for the checkout page to confirm. If Stripe is down, the order page can retry.
    const clientSecret = await startPayment(o).catch((e) => { console.error("stripe intent", o.ref, e); return null; });
    return json({ ok: true, ref: o.ref, total: o.pricing.total, clientSecret });
  });
}

// The signed-in buyer's own orders.
export function GET() {
  return guarded(async () => {
    const s = await session();
    if (!s) return json({ signedIn: false, orders: [] });
    return json({ signedIn: true, orders: (await ordersFor(s.email)).map(buyerView) });
  });
}
