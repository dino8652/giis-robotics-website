import { session } from "@/lib/auth";
import { hit, clientIp } from "@/lib/limit";
import { refSchema } from "@/lib/merch/schema";
import { getOrder } from "@/lib/merch/store";
import { json, guarded, buyerView } from "@/lib/merch/http";

// One order, for its owner only. Anyone else gets the same "not found" as a ref that doesn't exist,
// so references can't be used to probe other people's orders.
export function GET(request: Request, ctx: { params: Promise<{ ref: string }> }) {
  return guarded(async () => {
    const s = await session();
    if (!s) return json({ ok: false, error: "Sign in to see your orders." }, 401);
    if (await hit(`merch:lookup:${s.email}:${clientIp(request)}`, 60, 600)) return json({ ok: false, error: "Slow down a little." }, 429);
    const ref = refSchema.safeParse((await ctx.params).ref);
    const o = ref.success ? await getOrder(ref.data) : null;
    if (!o || o.email !== s.email) return json({ ok: false, error: "No order with that reference on your account." }, 404);
    return json({ ok: true, order: buyerView(o) });
  });
}
