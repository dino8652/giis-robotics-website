import { describe, it, expect } from "vitest";
import { cmToPx, merch } from "@/lib/merch/config";
import { backName, backPrint, frontLogo, printFiles, loadFont } from "@/lib/merch/print";
import { outlineName, nameRect, AREA } from "@/lib/merch/artwork";
import { fitName } from "@/lib/merch/rules";
import { pngInfo } from "@/lib/merch/png";

const design = { productId: "hoodie", colourId: "black", size: "M" as const, name: "PRAHAALADH V", nameCase: "upper" as const, fontId: "block", inkId: "white", qty: 1, layers: [] };

describe("print files", () => {
  it("back name: transparent 300 DPI PNG, 28 cm wide for a long name", async () => {
    const b = await backName(design);
    const info = pngInfo(b.png);
    expect(info.dpi).toBe(300);
    expect(info.alpha).toBe(true);
    expect(b.widthCm).toBeCloseTo(28, 5);
    expect(info.width).toBe(cmToPx(28)); // 3307 px
    expect(info.height).toBeLessThanOrEqual(cmToPx(merch.print.back.maxHeightCm));
    expect(Math.abs(info.height - cmToPx(b.heightCm))).toBeLessThanOrEqual(1);
  });

  it("back name: a short name is capped at 8 cm tall instead", async () => {
    const b = await backName({ ...design, name: "AL" });
    const info = pngInfo(b.png);
    expect(info.dpi).toBe(300);
    expect(b.heightCm).toBeCloseTo(8, 5);
    expect(Math.abs(info.height - cmToPx(8))).toBeLessThanOrEqual(1);
    expect(info.width).toBeLessThan(cmToPx(28));
  });

  it("back name SVG is sized in cm and has outlines, not text", async () => {
    const b = await backName(design);
    expect(b.svg).toMatch(/width="28cm"/);
    expect(b.svg).not.toMatch(/<text/);
    expect(b.svg).toMatch(/<path d="M/);
  });

  it("every font renders", async () => {
    for (const f of merch.fonts) {
      const b = await backName({ ...design, fontId: f.id });
      expect(pngInfo(b.png).width).toBeGreaterThan(100);
    }
  });

  it("front logo: transparent 300 DPI PNG, 9 cm wide", async () => {
    const info = pngInfo(await frontLogo());
    expect(info.dpi).toBe(300);
    expect(info.alpha).toBe(true);
    expect(info.width).toBe(cmToPx(9)); // 1063 px
  });

  it("produces the print files, mockups included", async () => {
    const { files } = await printFiles(design);
    expect(files.map((f) => f.name).sort()).toEqual(["back-name.png", "back-name.svg", "back-print-trimmed.png", "back-print.png", "back-print.svg", "front-logo.png", "mockup-back.png", "mockup-front.png"]);
    for (const f of files.filter((x) => x.name.startsWith("mockup"))) expect(pngInfo(f.data).width).toBe(1200);
  });

  it("back print: the whole 28 × 35 cm area at 300 DPI, with a drawing kept as vectors", async () => {
    const drawn = { ...design, name: "", layers: [{ id: "d1", view: "back" as const, t: "draw" as const, strokes: [{ c: "#E11D2E", w: 9, p: [20, 40, 140, 200, 260, 330] }] }] };
    const b = await backPrint(drawn);
    const info = pngInfo(b.png);
    expect(info.dpi).toBe(300);
    expect(info.alpha).toBe(true);
    expect(info.width).toBe(cmToPx(28));
    expect(Math.abs(info.height - cmToPx(35))).toBeLessThanOrEqual(1);
    expect(b.svg).toMatch(/width="28cm" height="35cm"/);
    expect(b.svg).toMatch(/stroke="#E11D2E"/);
    const { files } = await printFiles(drawn);
    expect(files.some((f) => f.name.startsWith("back-name"))).toBe(false);
  });

  it("the preview and the print put the name in the same place", async () => {
    const o = outlineName(await loadFont("block"), "PRAHAALADH V");
    const fit = fitName(o.w, o.h);
    const r = nameRect(o);
    expect(r.w).toBeCloseTo(fit.widthCm * 10, 6);
    expect(r.x).toBeCloseTo((AREA.w - r.w) / 2, 6);
    expect(r.y).toBe(0);
  });
});

describe("uploaded artwork", () => {
  it("stores the file, signs it, and prints it into the back area", async () => {
    const { storeArt, artKey } = await import("@/lib/merch/art-store");
    const png = await frontLogo(); // any real PNG
    const token = (await storeArt(png, { ext: "png", type: "image/png" }))!;
    expect(artKey(token)).toBeTruthy();
    expect(artKey(token.replace(/.$/, (c) => (c === "A" ? "B" : "A")))).toBeNull(); // tampered signature
    const up = { ...design, name: "", layers: [{ id: "i1", view: "back" as const, t: "image" as const, token, aspect: 1, x: 140, y: 140, w: 200, r: 15 }] };
    const { files } = await printFiles(up);
    expect(files.map((f) => f.name)).toContain("upload-1.png");
    const back = pngInfo(files.find((f) => f.name === "back-print.png")!.data);
    expect(back.width).toBe(cmToPx(28));
    expect(back.dpi).toBe(300);
  });
});

describe("layers", () => {
  it("text, shapes and sleeves become their own print files at 300 DPI", async () => {
    const layered = { ...design, layers: [
      { id: "t1", view: "back" as const, t: "text" as const, text: "BUILD BREAK", fontId: "condensed", c: "#C9A227", size: 40, x: 140, y: 200, r: 0, ls: 5, arc: 60, oc: "#111114", ow: 1 },
      { id: "s1", view: "left" as const, t: "shape" as const, shape: "gear", c: "#5B21F0", x: 45, y: 60, w: 60, r: 10 },
      { id: "t2", view: "right" as const, t: "text" as const, text: "RC 01", fontId: "mono", c: "#FFFFFF", size: 14, x: 45, y: 150, r: -90, ls: 0, arc: 0, oc: null, ow: 0 },
    ] };
    const { files } = await printFiles(layered);
    const names = files.map((f) => f.name);
    for (const n of ["left-sleeve-print.png", "left-sleeve-print.svg", "right-sleeve-print.png", "right-sleeve-print.svg"]) expect(names).toContain(n);
    const left = pngInfo(files.find((f) => f.name === "left-sleeve-print.png")!.data);
    expect(left.dpi).toBe(300);
    expect(left.width).toBe(cmToPx(9)); // hoodie sleeve: 9 × 30 cm
    expect(Math.abs(left.height - cmToPx(30))).toBeLessThanOrEqual(1);
    const backSvg = files.find((f) => f.name === "back-print.svg")!.data.toString();
    expect(backSvg).not.toMatch(/<text/); // text is outlines
    expect(backSvg).toMatch(/fill="#C9A227"/);
    expect(backSvg).toMatch(/paint-order="stroke fill"/);
  });
});

describe("ready-to-paste files", () => {
  it("trimmed prints stay exactly 300 DPI, with their size and offset in cm", async () => {
    const d = { ...design, name: "", layers: [{ id: "s1", view: "back" as const, t: "shape" as const, shape: "square", c: "#FFFFFF", x: 140, y: 175, w: 100, r: 0 }] };
    const { files, placements } = await printFiles(d);
    const t = pngInfo(files.find((f) => f.name === "back-print-trimmed.png")!.data);
    expect(t.dpi).toBe(300);
    expect(Math.abs(t.width - cmToPx(8.8))).toBeLessThanOrEqual(3); // the square path spans 88 of its 100 units → 8.8 cm
    const p = placements.find((x) => x.view === "back")!;
    expect(p.widthCm).toBeCloseTo(8.8, 0);
    expect(p.xCm).toBeCloseTo(14 - 4.4, 0); // centred at 14 cm
    expect(p.yCm).toBeCloseTo(17.5 - 4.4, 0);
  });
  it("reports each upload's print resolution", async () => {
    const { storeArt } = await import("@/lib/merch/art-store");
    const png = await frontLogo(); // 1063 px wide
    const token = (await storeArt(png, { ext: "png", type: "image/png" }))!;
    const d = { ...design, name: "", layers: [{ id: "i1", view: "back" as const, t: "image" as const, token, aspect: 1, x: 140, y: 140, w: 254, r: 0 }] };
    const { uploads } = await printFiles(d);
    expect(uploads[0].px).toBe(1063);
    expect(uploads[0].dpi).toBe(Math.round(1063 / 10)); // 25.4 cm = 10 inches
  });
});
