import { session } from "@/lib/auth";
import { hit, clientIp } from "@/lib/limit";
import { refSchema } from "@/lib/merch/schema";
import { getOrder } from "@/lib/merch/store";
import { startPayment } from "@/lib/merch/orders";
import { provider, paymentsOn } from "@/lib/merch/payment";
import { hcbPayUrl } from "@/lib/merch/config";
import { json, guarded } from "@/lib/merch/http";

// Resume paying for the buyer's own unpaid order: returns the PaymentIntent client secret.
export function POST(request: Request, ctx: { params: Promise<{ ref: string }> }) {
  return guarded(async () => {
    const s = await session();
    if (!s) return json({ ok: false, error: "Sign in first." }, 401);
    if (await hit(`merch:pay:${s.email}:${clientIp(request)}`, 15, 3600)) return json({ ok: false, error: "Too many tries. Wait a bit and try again." }, 429);
    if (!paymentsOn()) return json({ ok: false, error: "Online payment isn’t switched on yet." }, 503);
    const ref = refSchema.safeParse((await ctx.params).ref);
    const o = ref.success ? await getOrder(ref.data) : null;
    if (!o || o.email !== s.email) return json({ ok: false, error: "No order with that reference on your account." }, 404);
    if (o.status !== "pending_payment") return json({ ok: false, error: "This order is already paid." }, 409);
    if (provider === "hcb") return json({ ok: true, total: o.pricing.total, payUrl: hcbPayUrl({ ref: o.ref, total: o.pricing.total, name: o.customer.fullName, email: o.email }) });
    try { return json({ ok: true, clientSecret: await startPayment(o), total: o.pricing.total }); } catch (e) {
      console.error("stripe checkout", o.ref, e);
      return json({ ok: false, error: "Couldn’t reach the payment page. Try again in a minute." }, 502);
    }
  });
}
