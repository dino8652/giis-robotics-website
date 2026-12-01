// Payment, behind one interface so the provider can change without touching the order flow.
// Current provider: Stripe Checkout (cards, Apple Pay / Google Pay, and PayNow if it is switched on
// in the Stripe dashboard). The webhook marks orders paid; nobody types card details on our site.
// Env: STRIPE_SECRET_KEY (sk_live_… or sk_test_…), STRIPE_WEBHOOK_SECRET (whsec_…).
import "server-only";
import Stripe from "stripe";
import { merch, productById, colourById } from "@/lib/merch/config";
import type { Order } from "@/lib/merch/store";
import { backLabel } from "@/lib/merch/labels";

export class PaymentsUnavailable extends Error {
  constructor() { super("Payments need STRIPE_SECRET_KEY"); }
}

export interface PaymentProvider {
  id: string;
  configured(): boolean;
  /** Start (or reuse) a payment for an order; the browser confirms it with the returned client secret. */
  intent(order: Order): Promise<{ id: string; clientSecret: string }>;
  /** Ask the provider directly whether an intent was paid (used when the buyer comes back). */
  check(intentId: string): Promise<{ ref: string | null; paid: boolean; amount: number | null; currency: string | null }>;
}

let client: Stripe | null = null;
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new PaymentsUnavailable();
  if (!client) client = new Stripe(key);
  return client;
}

// Stripe PaymentIntents, confirmed by the Payment Element on our own checkout page (cards, Apple Pay,
// Google Pay, and PayNow when it is switched on in the dashboard). Card details go straight to Stripe.
export const stripePayments: PaymentProvider = {
  id: "stripe",
  configured: () => !!process.env.STRIPE_SECRET_KEY,
  async intent(o) {
    const s = stripe();
    // Reuse the order's intent while it can still be paid, so retries never create double charges.
    if (o.payment.intentId) {
      const pi = await s.paymentIntents.retrieve(o.payment.intentId).catch(() => null);
      if (pi && pi.client_secret && pi.amount === o.pricing.total && !["succeeded", "canceled"].includes(pi.status)) return { id: pi.id, clientSecret: pi.client_secret };
    }
    const p = productById(o.design.productId)!, c = colourById(o.design.colourId)!;
    const pi = await s.paymentIntents.create({
      amount: o.pricing.total, // recomputed on the server when the order was made
      currency: "sgd",
      automatic_payment_methods: { enabled: true },
      receipt_email: o.email,
      description: `GIIS Robotics merch ${o.ref}: ${o.design.qty} × ${p.name}, ${c.name}, ${o.design.size}, ${backLabel(o).replace(/^their/, "your").replace(" and their", " and your")}`.slice(0, 900),
      metadata: { ref: o.ref },
    }, { idempotencyKey: `pi-${o.ref}-${o.pricing.total}-${o.payment.intentId ?? "first"}` });
    if (!pi.client_secret) throw new Error("Stripe returned no client secret");
    return { id: pi.id, clientSecret: pi.client_secret };
  },
  async check(intentId) {
    const pi = await stripe().paymentIntents.retrieve(intentId);
    return { ref: pi.metadata?.ref ?? null, paid: pi.status === "succeeded", amount: pi.amount_received || pi.amount, currency: pi.currency };
  },
};

export const payment: PaymentProvider = stripePayments;

/** Which way buyers pay (lib/merch/config.ts, payments.provider), and whether it is ready. */
export const provider = merch.payments.provider;
export const paymentsOn = () => provider === "hcb" || stripePayments.configured();
