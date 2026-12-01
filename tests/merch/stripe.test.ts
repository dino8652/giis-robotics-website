import { describe, it, expect, vi, beforeEach } from "vitest";
import Stripe from "stripe";
import type { Order } from "@/lib/merch/store";

// In-memory orders and no real email.
const db = new Map<string, Order>();
vi.mock("@/lib/merch/store", () => ({
  getOrder: async (ref: string) => structuredClone(db.get(ref) ?? null),
  updateOrder: async (ref: string, f: (o: Order) => Order | null) => { const o = db.get(ref); if (!o) return null; const n = f(structuredClone(o)); if (n) db.set(ref, n); return n; },
  saveOrder: async (o: Order) => { db.set(o.ref, o); },
  nextRef: async () => "GRC-9999",
}));
const sent: string[] = [];
vi.mock("@/lib/newsletter", () => ({ sendTransactional: async (o: { subject: string }) => { sent.push(o.subject); return { ok: true }; }, emailParts: { C: { uv: "" }, esc: (s: string) => s, mono: "", h1: (s: string) => s, p: (s: string) => s, btn: () => "", row: (s: string) => s } }));
vi.mock("@/lib/site-url", () => ({ siteUrl: () => "https://www.giisrobotics.com" }));

const { handleStripeEvent } = await import("@/lib/merch/stripe-events");

const order = (): Order => ({
  ref: "GRC-0042", email: "buyer@example.com", createdAt: new Date().toISOString(), status: "pending_payment",
  design: { productId: "hoodie", colourId: "grey", size: "M", name: "ANA", nameCase: "upper", fontId: "block", inkId: "black", qty: 2, layers: [] },
  customer: { fullName: "Ana Lee", phone: "91234567", grade: "9B" }, fulfilment: "pickup",
  pricing: { unit: 4000, base: 4000, nameSurcharge: 0, qty: 2, subtotal: 8000, delivery: 0, total: 8000, printerCost: 6200, margin: 1800 },
  payment: { provider: "stripe", reference: "GRC-0042" }, history: [],
});
const event = (type: string, s: Record<string, unknown>) => ({ type, data: { object: { metadata: { ref: "GRC-0042" }, client_reference_id: "GRC-0042", currency: "sgd", amount_total: 8000, payment_status: "paid", payment_intent: "pi_123", ...s } } }) as unknown as Stripe.Event;

describe("Stripe webhook", () => {
  beforeEach(() => { db.clear(); db.set("GRC-0042", order()); sent.length = 0; });

  it("marks the order paid when the amount matches, and emails the buyer once", async () => {
    await handleStripeEvent(event("checkout.session.completed", {}));
    expect(db.get("GRC-0042")!.status).toBe("paid");
    expect(db.get("GRC-0042")!.payment.paymentIntent).toBe("pi_123");
    await handleStripeEvent(event("checkout.session.completed", {})); // Stripe retries: no second email
    expect(sent.length).toBe(1);
  });
  it("ignores a wrong amount or currency", async () => {
    await handleStripeEvent(event("checkout.session.completed", { amount_total: 100 }));
    await handleStripeEvent(event("checkout.session.completed", { currency: "usd" }));
    expect(db.get("GRC-0042")!.status).toBe("pending_payment");
  });
  it("waits for PayNow-style payments that confirm later", async () => {
    await handleStripeEvent(event("checkout.session.completed", { payment_status: "unpaid" }));
    expect(db.get("GRC-0042")!.status).toBe("pending_payment");
    await handleStripeEvent(event("checkout.session.async_payment_succeeded", {}));
    expect(db.get("GRC-0042")!.status).toBe("paid");
  });
  it("only trusts correctly signed events", () => {
    const s = new Stripe("sk_test_dummy");
    const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const secret = "whsec_test";
    const good = s.webhooks.generateTestHeaderString({ payload, secret });
    expect(s.webhooks.constructEvent(payload, good, secret).id).toBe("evt_1");
    expect(() => s.webhooks.constructEvent(payload, good, "whsec_other")).toThrow();
    expect(() => s.webhooks.constructEvent(payload.replace("evt_1", "evt_2"), good, secret)).toThrow();
  });
});
