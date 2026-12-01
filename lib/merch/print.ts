// Server-side print files for one order. Everything is deterministic: the same order always gives
// the same files, so they can be rebuilt on demand as well as stored.
//   back-print.png  everything on the back in the full 28 × 35 cm area, transparent, 300 DPI
//   back-print.svg  the same as vectors (drawings and the outlined name stay sharp at any size)
//   back-name.png/.svg  the name alone; back-art-original.* the buyer's uploaded file
//   front-logo.png  the logo, transparent, 300 DPI, 9 cm wide
//   mockup-front.png, mockup-back.png
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { parse, type Font } from "opentype.js";
import { Resvg } from "@resvg/resvg-js";
import { merch, cmToPx, colourById, inkById, fontById, productById } from "@/lib/merch/config";
import { fitName } from "@/lib/merch/rules";
import { outlineName, nameSvg, mockupSvg, viewMarkup, textShape, areaOf, type Outline, type TextShape } from "@/lib/merch/artwork";
import { artDataUri, imageSize } from "@/lib/merch/art-store";

export type UploadInfo = { name: string; view: View; px: number; widthCm: number; dpi: number };
import { setPngDpi } from "@/lib/merch/png";
import type { Design, View } from "@/lib/merch/schema";

const root = () => process.cwd();
const fonts = new Map<string, Font>();
let logoCache: string | null = null;

export async function loadFont(fontId: string): Promise<Font> {
  const f = fontById(fontId);
  if (!f) throw new Error(`Unknown font ${fontId}`);
  const hit = fonts.get(f.id);
  if (hit) return hit;
  const buf = await fs.readFile(path.join(/* turbopackIgnore: true */ root(), "public", "merch", "fonts", f.file));
  const font = parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
  fonts.set(f.id, font);
  return font;
}

export async function logoSvg() {
  if (!logoCache) logoCache = await fs.readFile(path.join(/* turbopackIgnore: true */ root(), merch.logoPath), "utf8");
  return logoCache;
}

function render(svg: string, widthPx: number) {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: widthPx }, background: "rgba(0,0,0,0)", font: { loadSystemFonts: false } }).render().asPng();
  return setPngDpi(Buffer.from(png), merch.print.dpi);
}

export type PrintFile = { name: string; type: string; data: Buffer };

export async function backName(design: Pick<Design, "fontId" | "inkId" | "name">) {
  const o: Outline = outlineName(await loadFont(design.fontId), design.name);
  const ink = inkById(design.inkId)!.hex;
  const { widthCm, heightCm } = fitName(o.w, o.h);
  const svgCm = nameSvg(o, ink, "cm");
  const png = render(nameSvg(o, ink, "px"), cmToPx(widthCm));
  return { outline: o, widthCm, heightCm, svg: svgCm, png };
}

export async function frontLogo() {
  const svg = await logoSvg();
  return render(svg, cmToPx(merch.print.front.widthCm));
}

/** Everything the layers need: the name's outline, uploaded images as data URIs, text outlines. */
export async function designAssets(design: Design) {
  const name = design.name ? outlineName(await loadFont(design.fontId), design.name) : null;
  const hrefs: Record<string, string> = {}, texts: Record<string, TextShape> = {};
  for (const l of design.layers) {
    if (l.t === "image" && !hrefs[l.token]) {
      const uri = await artDataUri(l.token);
      if (!uri) throw new Error("Uploaded artwork is missing");
      hrefs[l.token] = uri;
    }
    if (l.t === "text") texts[l.id] = textShape(await loadFont(l.fontId), l);
  }
  return { name, hrefs, texts, ink: inkById(design.inkId)!.hex };
}

/** One view's print area at 300 DPI (PNG) and as vectors (SVG, sized in cm). */
export async function viewPrint(design: Design, view: View, assets?: Awaited<ReturnType<typeof designAssets>>) {
  const a = assets ?? (await designAssets(design));
  const kind = productById(design.productId)!.kind;
  const area = areaOf(view, kind);
  const inner = viewMarkup(view, { layers: design.layers, name: a.name, ink: a.ink, hrefs: a.hrefs, texts: a.texts });
  const wCm = area.w / 10, hCm = area.h / 10;
  const svgCm = `<svg xmlns="http://www.w3.org/2000/svg" width="${wCm}cm" height="${hCm}cm" viewBox="0 0 ${area.w} ${area.h}">${inner}</svg>`;
  const svgPx = `<svg xmlns="http://www.w3.org/2000/svg" width="${cmToPx(wCm)}" height="${cmToPx(hCm)}" viewBox="0 0 ${area.w} ${area.h}">${inner}</svg>`;
  return { svg: svgCm, png: render(svgPx, cmToPx(wCm)), trimmed: trim(svgPx, area) };
}

/**
 * The same artwork cropped to just what's printed, still exactly 300 DPI, so it can be pasted
 * straight into the printer's own layout tool. Returns its size and where its top-left sits in the
 * print area (cm), or null when the area is empty.
 */
function trim(svgPx: string, area: { w: number; h: number }) {
  const bb = new Resvg(svgPx, { font: { loadSystemFonts: false } }).getBBox(); // in the area's mm
  if (!bb || bb.width < 0.5 || bb.height < 0.5) return null;
  // Re-render just that box at exactly 300 DPI.
  const pxPerMm = merch.print.dpi / 25.4;
  const x = Math.max(0, bb.x), y = Math.max(0, bb.y), w = Math.min(area.w, bb.x + bb.width) - x, h = Math.min(area.h, bb.y + bb.height) - y;
  if (w <= 0 || h <= 0) return null;
  const inner = svgPx.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  const wPx = Math.round(w * pxPerMm);
  const png = render(`<svg xmlns="http://www.w3.org/2000/svg" width="${wPx}" height="${Math.round(h * pxPerMm)}" viewBox="${x} ${y} ${w} ${h}">${inner}</svg>`, wPx);
  const cm = (mm: number) => +(mm / 10).toFixed(1);
  return { png, widthCm: cm(w), heightCm: cm(h), xCm: cm(x), yCm: cm(y) };
}
export const backPrint = (design: Design) => viewPrint(design, "back");

export async function mockups(design: Design, assets?: Awaited<ReturnType<typeof designAssets>>) {
  const p = productById(design.productId)!, c = colourById(design.colourId)!;
  const a = assets ?? (await designAssets(design));
  const logo = { svg: await logoSvg() };
  const base = { kind: p.kind, garment: c.hex, ink: a.ink, name: a.name, layers: design.layers, assets: { hrefs: a.hrefs, texts: a.texts }, logo } as const;
  return {
    front: render(mockupSvg({ ...base, side: "front" }), 1200),
    back: render(mockupSvg({ ...base, side: "back" }), 1200),
  };
}

export type Placement = { view: View; widthCm: number; heightCm: number; xCm: number; yCm: number; png?: undefined };

export async function printFiles(design: Design): Promise<{ files: PrintFile[]; back: { widthCm: number; heightCm: number }; placements: Placement[]; uploads: UploadInfo[] }> {
  const assets = await designAssets(design);
  const [back, logo, mock] = await Promise.all([viewPrint(design, "back", assets), frontLogo(), mockups(design, assets)]);
  const files: PrintFile[] = [
    { name: "back-print.png", type: "image/png", data: back.png },
    { name: "back-print.svg", type: "image/svg+xml", data: Buffer.from(back.svg) },
  ];
  const placements: Placement[] = [];
  if (back.trimmed) { files.push({ name: "back-print-trimmed.png", type: "image/png", data: back.trimmed.png }); placements.push({ view: "back", ...back.trimmed, png: undefined }); }
  for (const v of ["left", "right"] as const) {
    if (!design.layers.some((l) => l.view === v)) continue;
    const sp = await viewPrint(design, v, assets);
    files.push({ name: `${v}-sleeve-print.png`, type: "image/png", data: sp.png }, { name: `${v}-sleeve-print.svg`, type: "image/svg+xml", data: Buffer.from(sp.svg) });
    if (sp.trimmed) { files.push({ name: `${v}-sleeve-print-trimmed.png`, type: "image/png", data: sp.trimmed.png }); placements.push({ view: v, ...sp.trimmed, png: undefined }); }
  }
  let size = { widthCm: 0, heightCm: 0 };
  if (design.name) {
    const n = await backName(design);
    size = { widthCm: n.widthCm, heightCm: n.heightCm };
    files.push({ name: "back-name.png", type: "image/png", data: n.png }, { name: "back-name.svg", type: "image/svg+xml", data: Buffer.from(n.svg) });
  }
  // The buyer's uploaded files, untouched, with the resolution they'll print at.
  let n = 0;
  const uploads: UploadInfo[] = [];
  for (const [token, uri] of Object.entries(assets.hrefs)) {
    const m = /^data:image\/(png|jpeg);base64,(.+)$/.exec(uri);
    if (!m) continue;
    const data = Buffer.from(m[2], "base64");
    const name = `upload-${++n}.${m[1] === "png" ? "png" : "jpg"}`;
    files.push({ name, type: `image/${m[1]}`, data });
    const size = imageSize(data);
    for (const l of design.layers) if (l.t === "image" && l.token === token && size) uploads.push({ name, view: l.view, px: size.width, widthCm: +(l.w / 10).toFixed(1), dpi: Math.round(size.width / (l.w / 25.4)) });
  }
  files.push({ name: "front-logo.png", type: "image/png", data: logo }, { name: "mockup-front.png", type: "image/png", data: mock.front }, { name: "mockup-back.png", type: "image/png", data: mock.back });
  return { back: size, files, placements, uploads };
}
