import { requireAdmin } from "@/lib/merch/admin";
import { listOrders } from "@/lib/merch/store";
import { toCsv } from "@/lib/merch/admin-data";
import { guarded } from "@/lib/merch/http";

// Every order as CSV (for the club's accounts). Admins only.
export function GET() {
  return guarded(async () => {
    const a = await requireAdmin();
    if (a instanceof Response) return a;
    const day = new Date().toISOString().slice(0, 10);
    return new Response(toCsv(await listOrders()), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="giis-merch-orders-${day}.csv"`, "Cache-Control": "private, no-store" } });
  });
}
