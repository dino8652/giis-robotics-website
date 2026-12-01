import { requireAdmin } from "@/lib/merch/admin";
import { refSchema, statusSchema, firstIssue } from "@/lib/merch/schema";
import { getOrder } from "@/lib/merch/store";
import { setStatus, orderSheet } from "@/lib/merch/orders";
import { fileLinks } from "@/lib/merch/admin-data";
import { json, guarded } from "@/lib/merch/http";

// One order with its printer sheet.
export function GET(_request: Request, ctx: { params: Promise<{ ref: string }> }) {
  return guarded(async () => {
    const a = await requireAdmin();
    if (a instanceof Response) return a;
    const ref = refSchema.safeParse((await ctx.params).ref);
    const o = ref.success ? await getOrder(ref.data) : null;
    if (!o) return json({ error: "Not found" }, 404);
    return json({ order: o, sheet: orderSheet(o, fileLinks(o, true)), files: fileLinks(o) });
  });
}

// Change an order's status. Paid and ready-for-pickup email the buyer.
export function POST(request: Request, ctx: { params: Promise<{ ref: string }> }) {
  return guarded(async () => {
    const a = await requireAdmin();
    if (a instanceof Response) return a;
    const ref = refSchema.safeParse((await ctx.params).ref);
    if (!ref.success) return json({ error: "Not found" }, 404);
    let body: unknown;
    try { body = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
    if (!(await getOrder(ref.data))) return json({ error: "Not found" }, 404);
    const o = await setStatus(ref.data, parsed.data.status, a.email, parsed.data.note);
    return json({ ok: true, order: o ?? (await getOrder(ref.data)) });
  });
}
