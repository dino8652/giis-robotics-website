import { describe, it, expect } from "vitest";
import { merch, productById } from "@/lib/merch/config";
import { quote, designExtras, validateName, normaliseName, inksFor, contrast } from "@/lib/merch/rules";
import { checkDesign, orderSchema, SG_PHONE } from "@/lib/merch/schema";

describe("price calculation", () => {
  it("uses the config prices, in cents", () => {
    expect(quote("hoodie", 1).total).toBe(4000);
    expect(quote("drifit", 1).total).toBe(2700);
    expect(quote("cotton", 1).total).toBe(3000);
  });
  it("multiplies by quantity and tracks printer cost and margin", () => {
    const q = quote("hoodie", 3);
    expect(q.subtotal).toBe(12000);
    expect(q.printerCost).toBe(3 * 3100);
    expect(q.margin).toBe(12000 - 9300);
  });
  it("adds the name surcharge to each unit", () => {
    const keep = merch.name.surcharge;
    merch.name.surcharge = 300;
    try { expect(quote("drifit", 2).total).toBe(2 * (2700 + 300)); } finally { merch.name.surcharge = keep; }
  });
  it("ignores delivery while delivery is switched off", () => {
    expect(merch.fulfilment.deliveryEnabled).toBe(false);
    expect(quote("hoodie", 1, true).delivery).toBe(0);
  });
  it("rejects bad quantities and disabled products", () => {
    expect(() => quote("hoodie", 0)).toThrow();
    expect(() => quote("hoodie", 6)).toThrow();
    expect(() => quote("hoodie", 1.5)).toThrow();
    expect(() => quote("nope", 1)).toThrow();
    const p = productById("cotton")!;
    p.enabled = false;
    try { expect(() => quote("cotton", 1)).toThrow(); } finally { p.enabled = true; }
  });
});

describe("name validation", () => {
  it("trims, collapses spaces and uppercases by default", () => {
    expect(normaliseName("  ana   lee ")).toBe("ANA LEE");
    expect(normaliseName("O'Neil", "as-typed")).toBe("O'Neil");
  });
  it("accepts letters, numbers, spaces, hyphens and apostrophes up to 12", () => {
    for (const n of ["A", "PRAHAALADH V", "JEAN-LUC", "O'NEIL", "RC 01"]) expect(validateName(n).ok).toBe(true);
  });
  it("rejects empty, too long and other characters", () => {
    expect(validateName("   ").ok).toBe(false);
    expect(validateName("ABCDEFGHIJKLM").ok).toBe(false);
    for (const n of ["A<B", "😀", "ANA.LEE", "A_B", "É"]) expect(validateName(n).ok).toBe(false);
  });
  it("blocks words from the list, including spaced or hyphenated", () => {
    expect(validateName("SHIT").ok).toBe(false);
    expect(validateName("F-U-C-K").ok).toBe(false);
    expect(validateName("SUSSEX").ok).toBe(true); // short words only match whole
  });
});

describe("design checks", () => {
  const base = { productId: "hoodie", colourId: "black", size: "M" as const, name: "rev", nameCase: "upper" as const, fontId: "block", inkId: "white", qty: 1, layers: [] };
  it("passes a good design and normalises the name", () => {
    const r = checkDesign(base);
    expect(r.ok && r.design.name).toBe("REV");
  });
  it("only allows inks that contrast with the garment", () => {
    expect(inksFor("#F4F4F2").map((i) => i.id)).not.toContain("white");
    expect(checkDesign({ ...base, colourId: "white", inkId: "white" }).ok).toBe(false);
    for (const c of merch.colours) for (const i of inksFor(c.hex)) expect(contrast(i.hex, c.hex)).toBeGreaterThanOrEqual(merch.minInkContrast);
  });
  it("lets the name go blank only when there is artwork", () => {
    expect(checkDesign({ ...base, name: "" }).ok).toBe(false);
    const drawn = checkDesign({ ...base, name: "", layers: [{ id: "a1", view: "back", t: "draw", strokes: [{ c: "#FFFFFF", w: 4, p: [10, 10, 50, 60] }] }] });
    expect(drawn.ok && drawn.design.name).toBe("");
  });
  it("prices artwork with its surcharge", () => {
    const keep = merch.art.surcharge;
    merch.art.surcharge = 500;
    try { expect(quote("hoodie", 2, false, { art: true }).total).toBe(2 * 4500); expect(quote("hoodie", 2).total).toBe(8000); } finally { merch.art.surcharge = keep; }
  });
  it("charges per sleeve with something on it", () => {
    const keep = merch.art.sleeveSurcharge;
    merch.art.sleeveSurcharge = 300;
    try {
      const ex = designExtras([{ view: "back" }, { view: "left" }, { view: "left" }, { view: "right" }]);
      expect(ex).toEqual({ art: true, sleeves: 2 });
      expect(quote("drifit", 1, false, ex).total).toBe(2700 + 600);
    } finally { merch.art.sleeveSurcharge = keep; }
  });
  it("validates layers: palette colours, sane sizes, real shapes and fonts, clean text", () => {
    const ok = (layers: unknown) => { const p = orderSchema.shape.design.safeParse({ ...base, layers }); return p.success && checkDesign(p.data).ok; };
    const L = { id: "a1", view: "back" };
    expect(ok([{ ...L, t: "draw", strokes: [{ c: "#FFFFFF", w: 4, p: [1, 2, 3, 4] }] }])).toBe(true);
    expect(ok([{ ...L, t: "draw", strokes: [{ c: "#123456", w: 4, p: [1, 2, 3, 4] }] }])).toBe(false);
    expect(ok([{ ...L, t: "draw", strokes: [{ c: "#FFFFFF", w: 400, p: [1, 2] }] }])).toBe(false);
    expect(ok([{ ...L, t: "text", text: "TEAM RC-01!", fontId: "block", c: "#FFFFFF", size: 30, x: 140, y: 100, r: 0, ls: 0, arc: 40, oc: null, ow: 0 }])).toBe(true);
    expect(ok([{ ...L, t: "text", text: "<script>", fontId: "block", c: "#FFFFFF", size: 30, x: 140, y: 100 }])).toBe(false);
    expect(ok([{ ...L, t: "text", text: "SHIT HAPPENS", fontId: "block", c: "#FFFFFF", size: 30, x: 140, y: 100 }])).toBe(false);
    expect(ok([{ ...L, view: "left", t: "shape", shape: "gear", c: "#5B21F0", x: 45, y: 45, w: 60, r: 0 }])).toBe(true);
    expect(ok([{ ...L, t: "shape", shape: "nope", c: "#5B21F0", x: 45, y: 45, w: 60, r: 0 }])).toBe(false);
    expect(ok([{ ...L, view: "front", t: "shape", shape: "gear", c: "#5B21F0", x: 45, y: 45, w: 60 }])).toBe(false);
  });
  it("validates Singapore phone numbers and the terms box", () => {
    for (const p of ["91234567", "9123 4567", "+65 9123 4567", "6123-4567"]) expect(SG_PHONE.test(p)).toBe(true);
    for (const p of ["1234567", "51234567", "+1 555 123 4567"]) expect(SG_PHONE.test(p)).toBe(false);
    const ok = { design: base, customer: { fullName: "Ana Lee", phone: "91234567", grade: "9B" }, fulfilment: "pickup", terms: true };
    expect(orderSchema.safeParse(ok).success).toBe(true);
    expect(orderSchema.safeParse({ ...ok, terms: false }).success).toBe(false);
    expect(orderSchema.safeParse({ ...ok, design: { ...base, qty: 9 } }).success).toBe(false);
  });
});
