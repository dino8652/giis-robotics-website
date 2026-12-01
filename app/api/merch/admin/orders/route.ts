import { requireAdmin } from "@/lib/merch/admin";
import { listOrders } from "@/lib/merch/store";
import { STATUSES } from "@/lib/merch/schema";
import { totals } from "@/lib/merch/admin-data";
import { json, guarded } from "@/lib/merch/http";

// Every order (newest first) with totals. Admins only, checked here on the server.
export function GET(request: Request) {
  return guarded(async () => {
    const a = await requireAdmin();
    if (a instanceof Response) return a;
    const status = new URL(request.url).searchParams.get("status");
    const all = await listOrders();
    const orders = status && (STATUSES as readonly string[]).includes(status) ? all.filter((o) => o.status === status) : all;
    const counts = Object.fromEntries(STATUSES.map((s) => [s, all.filter((o) => o.status === s).length]));
    return json({ orders, counts, totals: totals(all) });
  });
}
