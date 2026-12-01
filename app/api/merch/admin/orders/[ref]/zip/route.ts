import JSZip from "jszip";
import { requireAdmin } from "@/lib/merch/admin";
import { refSchema } from "@/lib/merch/schema";
import { getOrder } from "@/lib/merch/store";
import { orderSheet } from "@/lib/merch/orders";
import { printFiles } from "@/lib/merch/print";
import { guarded } from "@/lib/merch/http";

// Everything the printer needs for one order, in one ZIP: the files plus order-sheet.txt.
export function GET(_request: Request, ctx: { params: Promise<{ ref: string }> }) {
  return guarded(async () => {
    const a = await requireAdmin();
    if (a instanceof Response) return a;
    const ref = refSchema.safeParse((await ctx.params).ref);
    const o = ref.success ? await getOrder(ref.data) : null;
    if (!o) return new Response("Not found", { status: 404 });
    const { files } = await printFiles(o.design);
    const zip = new JSZip();
    const dir = zip.folder(o.ref)!;
    for (const f of files) dir.file(`${o.ref}-${f.name}`, f.data);
    dir.file("order-sheet.txt", orderSheet(o, files.map((f) => ({ name: f.name, href: `${o.ref}-${f.name} (in this ZIP)` }))));
    const body = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
    return new Response(body as BodyInit, { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${o.ref}-print-files.zip"`, "Cache-Control": "private, no-store" } });
  });
}
