// What a verified Stripe event does to an order. Kept apart from the route so it can be tested.
import "server-only";
import type Stripe from "stripe";
import { markPaidByStripe } from "@/lib/merch/orders";

export async function handleStripeEvent(event: Stripe.Event): Promise<Response> {
  // PaymentIntents (our own checkout page)
  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object;
    const ref = pi.metadata?.ref;
    if (!ref) return Response.json({ received: true, note: "not a merch order" });
    const r = await markPaidByStripe(ref, { amount: pi.amount_received || pi.amount, currency: pi.currency, paymentIntent: pi.id });
    if (!r.ok) console.error("stripe webhook", ref, r.reason);
    return Response.json({ received: true, result: r.reason });
  }
  // Checkout Sessions (kept so older links still settle)
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") return Response.json({ received: true });
  const s = event.data.object;
  const ref = s.metadata?.ref || s.client_reference_id;
  if (!ref) return Response.json({ received: true, note: "not a merch order" });
  if (s.payment_status !== "paid") return Response.json({ received: true, note: "not paid yet" });
  const r = await markPaidByStripe(ref, {
    amount: s.amount_total,
    currency: s.currency,
    paymentIntent: typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null,
  });
  if (!r.ok) console.error("stripe webhook", ref, r.reason);
  // 200 even on a mismatch: retrying won't fix it, and the crew sees the order still unpaid.
  return Response.json({ received: true, result: r.reason });
}
