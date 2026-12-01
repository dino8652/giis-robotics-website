// Pure rules shared by the browser and the server: name checks, ink contrast and pricing.
import { merch, productById, type Ink, type NameCase } from "@/lib/merch/config";

// ---------- name

/** Trim, collapse inner spaces and apply the case choice. This is exactly the text that gets printed. */
export function normaliseName(raw: string, c: NameCase = merch.name.defaultCase) {
  const t = raw.normalize("NFC").trim().replace(/\s+/g, " ");
  return c === "upper" ? t.toUpperCase() : t;
}

export function validateName(raw: string, c: NameCase = merch.name.defaultCase, opts: { lengthCheck?: boolean } = {}): { ok: true; name: string } | { ok: false; error: string } {
  const name = normaliseName(raw, c);
  const { min, max, pattern, allowed, blocked } = merch.name;
  if (name.length < min) return { ok: false, error: "Add the name for the back." };
  if (opts.lengthCheck !== false && name.length > max) return { ok: false, error: `Keep it to ${max} characters.` };
  if (!pattern.test(name)) return { ok: false, error: `Use only ${allowed}.` };
  const lower = name.toLowerCase();
  const words = lower.split(/[\s'-]+/).filter(Boolean);
  const squashed = lower.replace(/[\s'-]/g, "");
  const bad = blocked.some((b) => words.includes(b) || squashed === b || (b.length >= 4 && squashed.includes(b)));
  if (bad) return { ok: false, error: "Pick a different name for the back." };
  return { ok: true, name };
}

// ---------- colour

const lin = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function luminance(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export const isDark = (hex: string) => luminance(hex) < 0.18;
/** Name inks that read clearly on this garment colour. */
export const inksFor = (garmentHex: string): Ink[] => merch.inks.filter((i) => contrast(i.hex, garmentHex) >= merch.minInkContrast);

// ---------- price (all money in cents; the server always recomputes this)

export type Quote = { unit: number; base: number; nameSurcharge: number; qty: number; subtotal: number; delivery: number; total: number; printerCost: number; margin: number };

/** What a design adds to the price: artwork on the back, and each sleeve with something on it. */
export function designExtras(layers: { view: string }[] = []) {
  return { art: layers.length > 0, sleeves: new Set(layers.filter((l) => l.view !== "back").map((l) => l.view)).size };
}

export function quote(productId: string, qty: number, delivery = false, extras: { art?: boolean; sleeves?: number } = {}): Quote {
  const p = productById(productId);
  if (!p || !p.enabled) throw new Error("Unknown product");
  if (!Number.isInteger(qty) || qty < merch.qty.min || qty > merch.qty.max) throw new Error("Bad quantity");
  const nameSurcharge = merch.name.surcharge + (extras.art ? merch.art.surcharge : 0) + (extras.sleeves ?? 0) * merch.art.sleeveSurcharge;
  const unit = p.price + nameSurcharge;
  const subtotal = unit * qty;
  const fee = delivery && merch.fulfilment.deliveryEnabled ? merch.fulfilment.deliveryFee : 0;
  const printerCost = p.cost * qty;
  return { unit, base: p.price, nameSurcharge, qty, subtotal, delivery: fee, total: subtotal + fee, printerCost, margin: subtotal - printerCost };
}

// ---------- name sizing on the back (shared by the preview and the print file, so they match)

/** Scale a name of outline size w×h (any units) to fit the print box; returns its size in cm. */
export function fitName(w: number, h: number) {
  const { maxWidthCm, maxHeightCm } = merch.print.back;
  if (w <= 0 || h <= 0) return { widthCm: 0, heightCm: 0 };
  const k = Math.min(maxWidthCm / w, maxHeightCm / h);
  return { widthCm: w * k, heightCm: h * k };
}
