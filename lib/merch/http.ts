// Shared bits for the merch API routes.
import "server-only";
import { RateLimitUnavailable } from "@/lib/limit";
import { StoreUnavailable, type Order } from "@/lib/merch/store";
import { STATUS_LABEL } from "@/lib/merch/orders";
import { productById, colourById, inkById, fontById } from "@/lib/merch/config";

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Turn infrastructure gaps into a clear 503 instead of a crash. */
export async function guarded(fn: () => Promise<Response>): Promise<Response> {
  try { return await fn(); } catch (e) {
    if (e instanceof RateLimitUnavailable || e instanceof StoreUnavailable) { console.error(e.message); return json({ ok: false, error: "The shop is being set up. Please try again soon." }, 503); }
    throw e;
  }
}

/** What a buyer may see of their own order (no internal costs). */
export function buyerView(o: Order) {
  const p = productById(o.design.productId), c = colourById(o.design.colourId), i = inkById(o.design.inkId), f = fontById(o.design.fontId);
  return {
    ref: o.ref, createdAt: o.createdAt, status: o.status, statusLabel: STATUS_LABEL[o.status],
    product: p?.name, colour: c?.name, size: o.design.size, qty: o.design.qty, name: o.design.name, ink: i?.name, font: f?.name,
    total: o.pricing.total, fulfilment: o.fulfilment, paid: o.status !== "pending_payment" && o.status !== "cancelled",
    history: o.history.map((h) => ({ status: h.status, label: STATUS_LABEL[h.status], at: h.at })),
  };
}
