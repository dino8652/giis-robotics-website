// The buyer's design, kept in the browser between the shop, sign-in and the checkout page.
import { merch, SIZES, enabledProducts, enabledColours, productById, colourById, type Size } from "@/lib/merch/config";
import { inksFor } from "@/lib/merch/rules";
import type { Layer } from "@/lib/merch/schema";
import type { UploadPreview } from "@/components/merch/studio";

export type Draft = { productId: string; colourId: string; size: Size; name: string; nameCase: "upper" | "as-typed"; fontId: string; inkId: string; qty: number; layers: Layer[] };
export type Me = { signedIn: boolean; email?: string; first?: string; last?: string; grade?: number | null };

export const KEY = "giis:merch:design:v3", UPKEY = "giis:merch:uploads:v2";
export const DEFAULT: Draft = {
  productId: enabledProducts()[0].id, colourId: enabledColours()[0].id, size: "M", name: "",
  nameCase: merch.name.defaultCase, fontId: merch.fonts[0].id, inkId: inksFor(enabledColours()[0].hex)[0]?.id ?? merch.inks[0].id, qty: 1, layers: [],
};
export function load(): { d: Draft; resume: boolean; up: Record<string, UploadPreview> } | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!raw?.d) return null;
    const d = { ...DEFAULT, ...raw.d } as Draft;
    if (!productById(d.productId)?.enabled) d.productId = DEFAULT.productId;
    if (!colourById(d.colourId)?.enabled) d.colourId = DEFAULT.colourId;
    if (!SIZES.includes(d.size)) d.size = "M";
    if (!Array.isArray(d.layers)) d.layers = [];
    d.qty = Math.min(merch.qty.max, Math.max(merch.qty.min, Math.round(Number(d.qty) || 1)));
    let up: Record<string, UploadPreview> = {};
    try { up = JSON.parse(localStorage.getItem(UPKEY) || "{}") || {}; } catch {}
    return { d, resume: !!raw.resume, up };
  } catch { return null; }
}
export function save(d: Draft, resume = false) { try { localStorage.setItem(KEY, JSON.stringify({ d, resume })); } catch {} }
export function saveUploads(u: Record<string, UploadPreview>) { try { localStorage.setItem(UPKEY, JSON.stringify(u)); } catch {} }


/** Clear the design after a successful order. */
export function clearDraft() { try { localStorage.removeItem(KEY); localStorage.removeItem(UPKEY); } catch {} }
