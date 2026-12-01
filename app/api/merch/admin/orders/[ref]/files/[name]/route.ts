import { requireAdmin } from "@/lib/merch/admin";
import { refSchema } from "@/lib/merch/schema";
import { getOrder } from "@/lib/merch/store";
import { orderFile } from "@/lib/merch/admin-data";
import { guarded } from "@/lib/merch/http";

// One print file (or the payment screenshot) for an order. Admins only.
export function GET(request: Request, ctx: { params: Promise<{ ref: string; name: string }> }) {
  return guarded(async () => {
    const a = await requireAdmin();
    if (a instanceof Response) return a;
    const { ref: rawRef, name } = await ctx.params;
    const ref = refSchema.safeParse(rawRef);
    const o = ref.success ? await getOrder(ref.data) : null;
    if (!o || !/^[a-z0-9.-]{1,40}$/.test(name)) return new Response("Not found", { status: 404 });
    const f = await orderFile(o, name);
    if (!f) return new Response("Not found", { status: 404 });
    const download = new URL(request.url).searchParams.has("download");
    return new Response(new Uint8Array(f.data), {
      headers: {
        "Content-Type": f.type,
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${o.ref}-${name}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      },
    });
  });
}
