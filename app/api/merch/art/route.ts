import { hit, clientIp } from "@/lib/limit";
import { merch } from "@/lib/merch/config";
import { sniffImage, storeArt } from "@/lib/merch/art-store";
import { storageReady } from "@/lib/merch/files";
import { json, guarded } from "@/lib/merch/http";

// Upload artwork for the back. Open before sign-in (people design first, sign in at checkout), so it
// is rate-limited per network and size- and type-checked. Returns a signed token the order refers to.
export function POST(request: Request) {
  return guarded(async () => {
    if (await hit(`merch:art:ip:${clientIp(request)}`, 15, 3600)) return json({ ok: false, error: "Too many uploads. Try again in an hour." }, 429);
    if (!storageReady()) return json({ ok: false, error: "Uploads aren’t switched on yet. You can still draw your design." }, 503);
    const max = merch.art.uploadMaxBytes;
    if (Number(request.headers.get("content-length") || 0) > max + 64 * 1024) return json({ ok: false, error: `Keep the image under ${max / 1024 / 1024} MB.` }, 413);
    let form: FormData;
    try { form = await request.formData(); } catch { return json({ ok: false, error: "Bad upload." }, 400); }
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return json({ ok: false, error: "Choose an image." }, 400);
    if (file.size > max) return json({ ok: false, error: `Keep the image under ${max / 1024 / 1024} MB.` }, 413);
    const data = Buffer.from(await file.arrayBuffer());
    const kind = sniffImage(data);
    if (!kind) return json({ ok: false, error: "Use a PNG or JPG. PNGs with a transparent background print best." }, 415);
    const token = await storeArt(data, kind);
    if (!token) return json({ ok: false, error: "Uploads aren’t switched on yet." }, 503);
    return json({ ok: true, token });
  });
}
