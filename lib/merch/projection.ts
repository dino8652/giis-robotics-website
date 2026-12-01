// Where the prints sit on the real 3D hoodie model (public/merch/models/hoodie.glb), in the model's
// own millimetres (y up, the front faces +z, the wearer's left is +x). The 3D view projects four flat
// "print sheets" onto the model: front and back along z, and each sleeve from its side along x.
// The sheets are drawn with the same artwork code as the print files, at the same real sizes.
import { merch } from "@/lib/merch/config";
import { viewMarkup, areaOf, type Assets, type Outline } from "@/lib/merch/artwork";
import type { Layer } from "@/lib/merch/schema";

// Model: "Classic Outline Design Hoodie" by Apparel-Fashion on CGTrader (free, royalty-free licence),
// rotated to face +z, scaled to mm and simplified to ~65k triangles. If it fails to load, the shop
// falls back to the drawn 3D shape.
export type GarmentModel = {
  kind: "hoodie" | "tee"; enabled: boolean; url: string; normalMap?: string;
  x: readonly [number, number]; y: readonly [number, number]; z: readonly [number, number];
  logo: { cx: number; cy: number }; backTop: number; sleeve: { cz: number; top: number };
};

export const HOODIE_MODEL: GarmentModel = {
  kind: "hoodie",
  enabled: true,
  url: "/merch/models/hoodie.glb",
  normalMap: "/merch/models/hoodie-normal.jpg",
  // bounds of the projection sheets (a little larger than the model)
  x: [-460, 460] as const, y: [860, 1680] as const, z: [-260, 350] as const,
  logo: { cx: 80, cy: 1330 }, // centre of the chest logo
  backTop: 1390, // top edge of the 28 × 35 cm back area (8 cm below the collar seam)
  sleeve: { cz: 0, top: 1380 }, // the sleeve areas, seen from the side
};

// Tee (drifit and cotton share it): "FREE Basic T-Shirt" by HoodedSamuraii on CGTrader (free,
// royalty-free licence); stitch geometry dropped, scaled to mm (×1.15 to a real M length), front faces +z.
export const TEE_MODEL: GarmentModel = {
  kind: "tee",
  enabled: true,
  url: "/merch/models/tee.glb",
  x: [-380, 380] as const, y: [1200, 1950] as const, z: [-190, 200] as const,
  logo: { cx: 75, cy: 1720 },
  backTop: 1820,
  sleeve: { cz: 0, top: 1790 },
};

export const MODELS = { hoodie: HOODIE_MODEL, tee: TEE_MODEL } as const;

export type Sheets = { front: string; back: string; left: string; right: string };

const svg = (vb: [number, number, number, number], inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(" ")}" width="${Math.round(vb[2] * 2)}" height="${Math.round(vb[3] * 2)}">${inner}</svg>`;
const place = (x: number, y: number, w: number, h: number, vb: { w: number; h: number }, inner: string) =>
  `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="0 0 ${vb.w} ${vb.h}">${inner}</svg>`;

/** The four print sheets for a garment model. Sheet y runs down (= −model y). */
export function garmentSheets(M: GarmentModel, o: { layers?: Layer[]; name?: Outline | null; ink: string; logoSvg: string } & Assets): Sheets {
  const W = M.x[1] - M.x[0], H = M.y[1] - M.y[0], D = M.z[1] - M.z[0];
  const ctx = { layers: o.layers, name: o.name, ink: o.ink, hrefs: o.hrefs, texts: o.texts };

  // front (seen from +z: sheet x = model x)
  const lw = merch.print.front.widthCm * 10;
  const logo = o.logoSvg.replace(/<svg\b([^>]*)>/, (_m, a: string) => `<svg${a.replace(/\s(x|y|width|height)="[^"]*"/g, "")} x="${M.logo.cx - lw / 2}" y="${-(M.logo.cy + lw / 2)}" width="${lw}" height="${lw}">`);
  const front = svg([M.x[0], -M.y[1], W, H], logo);

  // back (seen from −z: sheet x = −model x)
  const ba = areaOf("back", M.kind);
  const back = svg([-M.x[1], -M.y[1], W, H], place(-ba.w / 2, -M.backTop, ba.w, ba.h, ba, viewMarkup("back", ctx)));

  // sleeves. Left = the wearer's left (+x side, seen from +x: sheet x = −z); right = −x side (sheet x = z).
  const sa = areaOf("left", M.kind);
  const left = svg([-M.z[1], -M.y[1], D, H], place(-M.sleeve.cz - sa.w / 2, -M.sleeve.top, sa.w, sa.h, sa, viewMarkup("left", ctx)));
  const right = svg([M.z[0], -M.y[1], D, H], place(M.sleeve.cz - sa.w / 2, -M.sleeve.top, sa.w, sa.h, sa, viewMarkup("right", ctx)));
  return { front, back, left, right };
}
