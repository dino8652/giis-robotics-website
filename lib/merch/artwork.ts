// Garment artwork shared by the browser preview and the server's print files, so what a buyer
// sees is built by the same code as what the printer gets.
//  - The name is converted to outlines with opentype.js (never live text).
//  - Drawings are stored as vector strokes in millimetres and turned into the same SVG paths here.
//  - Garments are flat 2D lays, like a product shot on a grey table.
import type { Font } from "opentype.js";
import { merch } from "@/lib/merch/config";
import { fitName, isDark } from "@/lib/merch/rules";
import type { Layer, Stroke, View } from "@/lib/merch/schema";

export type Outline = { d: string; x: number; y: number; w: number; h: number };

/** The name as one outlined path, with its tight bounding box in font units. */
export function outlineName(font: Font, text: string): Outline {
  const path = font.getPath(text, 0, 0, 1000);
  const b = path.getBoundingBox();
  return { d: path.toPathData(2), x: b.x1, y: b.y1, w: Math.max(0, b.x2 - b.x1), h: Math.max(0, b.y2 - b.y1) };
}

/** Standalone SVG of the name, sized in centimetres (for the printer) or pixels. */
export function nameSvg(o: Outline, ink: string, unit: "cm" | "px" = "cm") {
  const { widthCm, heightCm } = fitName(o.w, o.h);
  const k = unit === "cm" ? 1 : merch.print.dpi / 2.54;
  const w = +(widthCm * k).toFixed(3), h = +(heightCm * k).toFixed(3);
  const u = unit === "cm" ? "cm" : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}${u}" height="${h}${u}" viewBox="${o.x} ${o.y} ${o.w} ${o.h}"><path d="${o.d}" fill="${ink}"/></svg>`;
}

// ---------- the back print area, in millimetres

export const AREA = { w: merch.views.back.hoodie.w, h: merch.views.back.hoodie.h };

/** A stroke's points as a smooth SVG path (quadratic curves through the midpoints). Also used on <canvas> via Path2D. */
export function strokePath(p: number[]) {
  const n = p.length / 2;
  const f = (v: number) => +v.toFixed(1);
  if (n === 1) return `M${f(p[0])} ${f(p[1])}l0.01 0`;
  let d = `M${f(p[0])} ${f(p[1])}`;
  for (let i = 1; i < n - 1; i++) {
    const x = p[i * 2], y = p[i * 2 + 1], mx = (x + p[i * 2 + 2]) / 2, my = (y + p[i * 2 + 3]) / 2;
    d += `Q${f(x)} ${f(y)} ${f(mx)} ${f(my)}`;
  }
  return d + `L${f(p[n * 2 - 2])} ${f(p[n * 2 - 1])}`;
}

// Markup is built as a string, so only well-formed values ever reach it (a saved draft could be edited).
const HEX = /^#[0-9A-Fa-f]{6}$/;
const SAFE_HREF = /^(data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+|blob:https?:\/\/[\w.:-]+\/[\w-]+)$/;
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const strokesMarkup = (strokes: Stroke[]) =>
  strokes.filter((s) => HEX.test(s.c) && num(s.w) && Array.isArray(s.p) && s.p.length >= 2 && s.p.every(num))
    .map((s) => `<path d="${strokePath(s.p)}" fill="none" stroke="${s.c}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");

/** Where the name sits in the area (top, centred), in mm. */
export function nameRect(o: Outline) {
  const { widthCm, heightCm } = fitName(o.w, o.h);
  const w = widthCm * 10, h = heightCm * 10;
  return { x: (AREA.w - w) / 2, y: 0, w, h };
}

// ---------- layers

export type TextShape = { markup: string; w: number; h: number };
/** Hrefs for uploaded images (by token) and pre-built text outlines (by layer id). */
export type Assets = { hrefs?: Record<string, string | null | undefined>; texts?: Record<string, TextShape | undefined> };

/**
 * A text layer as outlined glyph paths in mm, centred on (0, 0), letter height = size.
 * `arc` bends it through that many degrees (positive arches up, negative dips down).
 */
export function textShape(font: Font, l: { text: string; size: number; ls?: number; arc?: number }): TextShape {
  const upm = font.unitsPerEm;
  const cap = (font.tables.os2 as { sCapHeight?: number } | undefined)?.sCapHeight || upm * 0.7;
  const fs = (l.size * upm) / cap, k = fs / upm;
  const gap = ((l.ls ?? 0) / 100) * l.size;
  const glyphs = font.stringToGlyphs(l.text);
  const adv = glyphs.map((g) => (g.advanceWidth ?? upm * 0.5) * k);
  const L = adv.reduce((a, b) => a + b, 0) + gap * Math.max(0, glyphs.length - 1);
  const rad = ((l.arc ?? 0) * Math.PI) / 180;
  const curved = Math.abs(rad) > 0.01 && L > 0;
  const R = curved ? L / rad : 0;
  const sag = curved ? Math.abs(R) * (1 - Math.cos(rad / 2)) : 0;
  let s = 0, out = "";
  glyphs.forEach((g, i) => {
    const mid = s + adv[i] / 2;
    const d = g.getPath(-adv[i] / 2, l.size / 2, fs).toPathData(2);
    let tr: string;
    if (!curved) tr = `translate(${(mid - L / 2).toFixed(2)} 0)`;
    else {
      const th = (mid - L / 2) / R;
      const x = R * Math.sin(th), y = R * (1 - Math.cos(th)) - Math.sign(rad) * (sag / 2);
      tr = `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((th * 180) / Math.PI).toFixed(2)})`;
    }
    if (d) out += `<path transform="${tr}" d="${d}"/>`;
    s += adv[i] + gap;
  });
  return { markup: out, w: curved ? 2 * Math.abs(R) * Math.sin(Math.abs(rad) / 2) : L, h: l.size + sag };
}

const f2 = (v: number) => v.toFixed(2);
function layerMarkup(l: Layer, a: Assets) {
  if (l.t === "draw") return strokesMarkup(l.strokes);
  if (![l.x, l.y, l.r ?? 0].every(num)) return "";
  const place = `translate(${f2(l.x)} ${f2(l.y)}) rotate(${f2(l.r ?? 0)})`;
  if (l.t === "image") {
    const href = a.hrefs?.[l.token];
    if (!href || !SAFE_HREF.test(href) || ![l.w, l.aspect].every(num)) return "";
    const h = l.w / l.aspect;
    return `<g transform="${place}"><image href="${href}" x="${f2(-l.w / 2)}" y="${f2(-h / 2)}" width="${f2(l.w)}" height="${f2(h)}" preserveAspectRatio="xMidYMid meet"/></g>`;
  }
  if (l.t === "shape") {
    const sh = merch.shapes.find((x) => x.id === l.shape);
    if (!sh || !HEX.test(l.c) || !num(l.w)) return "";
    return `<g transform="${place} scale(${(l.w / 100).toFixed(4)}) translate(-50 -50)"><path d="${sh.d}" fill="${l.c}" fill-rule="evenodd"/></g>`;
  }
  const t = a.texts?.[l.id];
  if (!t || !HEX.test(l.c)) return "";
  const outline = l.oc && HEX.test(l.oc) && num(l.ow) && l.ow > 0 ? ` stroke="${l.oc}" stroke-width="${f2(l.ow * 2)}" stroke-linejoin="round" paint-order="stroke fill"` : "";
  return `<g transform="${place}" fill="${l.c}"${outline}>${t.markup}</g>`;
}

/** Size of a view's print area in mm, for this garment. */
export const areaOf = (view: View, kind: "hoodie" | "tee") => merch.views[view][kind];

/**
 * Everything printed in one view, in that print area's own coordinates (mm).
 * On the back the optional name sits at the top, above the layers.
 */
export function viewMarkup(view: View, o: { layers?: Layer[]; name?: Outline | null; ink?: string } & Assets) {
  let out = (o.layers ?? []).filter((l) => l.view === view).map((l) => layerMarkup(l, o)).join("");
  if (view === "back" && o.name && o.name.w > 0) {
    const r = nameRect(o.name);
    out += `<svg x="${f2(r.x)}" y="0" width="${f2(r.w)}" height="${f2(r.h)}" viewBox="${o.name.x} ${o.name.y} ${o.name.w} ${o.name.h}"><path d="${o.name.d}" fill="${o.ink ?? "#FFFFFF"}"/></svg>`;
  }
  return out;
}

// ---------- the flat garments (viewBox 600 × 700; the body is about 52 cm across)

const W = 600, H = 700;
export const PX_PER_CM = 300 / 52;

type Shape = { body: string; inside?: string; details: string[]; seams: string[]; logoTop: number; areaTop: number; hood?: string; hoodInside?: string };
const SHAPES: Record<"tee" | "hoodie", { front: Shape; back: Shape }> = {
  tee: {
    front: {
      body: "M226 60 C250 84 350 84 374 60 L452 84 Q474 92 488 108 L560 196 Q566 204 558 212 L512 252 Q504 258 496 252 L456 222 L458 640 Q458 656 442 656 L158 656 Q142 656 142 640 L144 222 L104 252 Q96 258 88 252 L42 212 Q34 204 40 196 L112 108 Q126 92 148 84 Z",
      inside: "M226 60 C258 50 342 50 374 60 C350 84 250 84 226 60 Z",
      details: ["M222 58 C248 92 352 92 378 58"],
      seams: ["M96 240 L150 200", "M504 240 L450 200", "M150 640 L450 640"],
      logoTop: 138, areaTop: 0,
    },
    back: {
      body: "M226 60 C256 70 344 70 374 60 L452 84 Q474 92 488 108 L560 196 Q566 204 558 212 L512 252 Q504 258 496 252 L456 222 L458 640 Q458 656 442 656 L158 656 Q142 656 142 640 L144 222 L104 252 Q96 258 88 252 L42 212 Q34 204 40 196 L112 108 Q126 92 148 84 Z",
      details: ["M222 58 C254 74 346 74 378 58"],
      seams: ["M96 240 L150 200", "M504 240 L450 200", "M150 640 L450 640"],
      logoTop: 0, areaTop: 64 + 8 * (300 / 52),
    },
  },
  hoodie: {
    front: {
      hood: "M218 94 C204 30 240 6 300 6 C360 6 396 30 382 94 C360 134 240 134 218 94 Z",
      hoodInside: "M238 98 C250 56 350 56 362 98 C344 126 256 126 238 98 Z",
      body: "M218 92 L148 112 Q120 122 112 150 L60 520 L54 600 Q52 612 64 614 L118 620 Q130 621 132 608 L150 330 L148 660 Q148 674 162 674 L438 674 Q452 674 452 660 L450 330 L468 608 Q470 621 482 620 L536 614 Q548 612 546 600 L540 520 L488 150 Q480 122 452 112 L382 92 C360 134 240 134 218 92 Z",
      details: ["M206 470 L394 470 L418 610 L182 610 Z", "M206 470 L196 540", "M394 470 L404 540", "M278 122 L272 236", "M322 122 L328 236"],
      seams: ["M148 640 L452 640", "M58 588 L128 594", "M542 588 L472 594", "M150 330 L148 160", "M450 330 L452 160"],
      logoTop: 168, areaTop: 0,
    },
    back: {
      body: "M218 92 L148 112 Q120 122 112 150 L60 520 L54 600 Q52 612 64 614 L118 620 Q130 621 132 608 L150 330 L148 660 Q148 674 162 674 L438 674 Q452 674 452 660 L450 330 L468 608 Q470 621 482 620 L536 614 Q548 612 546 600 L540 520 L488 150 Q480 122 452 112 L382 92 C360 100 240 100 218 92 Z",
      hood: "M212 96 C198 30 402 30 388 96 L378 186 C340 210 260 210 222 186 Z",
      details: ["M300 36 L300 202"],
      seams: ["M148 640 L452 640", "M58 588 L128 594", "M542 588 L472 594", "M150 330 L148 160", "M450 330 L452 160"],
      logoTop: 0, areaTop: 226,
    },
  },
};

/** The garment's outline paths (front view), for building the 3D model's shape. */
export function silhouette(kind: "hoodie" | "tee") {
  const f = SHAPES[kind].front;
  return { w: W, h: H, paths: [f.body, ...(f.hood ? [f.hood] : [])] };
}

/** A sleeve's print area on the front drawing: centre, rotation and size in drawing pixels. */
export function sleeveBox(kind: "hoodie" | "tee", view: "left" | "right") {
  const a = areaOf(view, kind);
  const w = (a.w / 10) * PX_PER_CM, h = (a.h / 10) * PX_PER_CM;
  // Measured on the drawing for the wearer's left sleeve (the viewer's right); the other one is mirrored.
  const p = kind === "tee" ? { cx: 500, cy: 168, angle: -48 } : { cx: 493, cy: 352, angle: -4 };
  return view === "left" ? { ...p, w, h } : { cx: W - p.cx, cy: p.cy, angle: -p.angle, w, h };
}

/** The back print area on the drawing, in drawing pixels. */
export function areaBox(kind: "hoodie" | "tee") {
  const w = AREA.w / 10 * PX_PER_CM, h = AREA.h / 10 * PX_PER_CM;
  return { x: W / 2 - w / 2, y: SHAPES[kind].back.areaTop, w, h };
}

export type MockupInput = {
  kind: "hoodie" | "tee";
  side: "front" | "back";
  garment: string; // hex
  ink?: string; // hex, for the name
  name?: Outline | null;
  layers?: Layer[];
  assets?: Assets;
  guide?: boolean; // dashed outline of the print areas
  // The logo: a URL (browser) or the logo's own SVG markup (server, so nothing is fetched).
  logo: { href: string } | { svg: string };
};

function logoMarkup(logo: MockupInput["logo"], x: number, y: number, w: number) {
  if ("href" in logo) return `<image href="${logo.href}" x="${x}" y="${y}" width="${w}" height="${w}"/>`;
  return logo.svg.replace(/<svg\b([^>]*)>/, (_m, attrs: string) => `<svg${attrs.replace(/\s(x|y|width|height)="[^"]*"/g, "")} x="${x}" y="${y}" width="${w}" height="${w}">`);
}

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, "0")).join("")}`;
}

export function mockupSvg(m: MockupInput) {
  const s = SHAPES[m.kind][m.side];
  const dark = isDark(m.garment);
  const edge = shade(m.garment, dark ? 0.16 : -0.14);
  const inner = shade(m.garment, dark ? 0.08 : -0.22);
  const line = `stroke="${edge}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const seam = `fill="none" stroke="${edge}" stroke-width="1.4" stroke-dasharray="4 3" stroke-linecap="round"`;
  let art = "";
  const guide = (x: number, y: number, w: number, h: number) => m.guide ? `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="none" stroke="${dark ? "#FFFFFF" : "#000000"}" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="5 4"/>` : "";
  const ctx = { layers: m.layers, name: m.name, ink: m.ink || "#FFFFFF", ...m.assets };
  if (m.side === "front") {
    const w = merch.print.front.widthCm * PX_PER_CM;
    art = logoMarkup(m.logo, 300 + 74 - w / 2, s.logoTop, w);
    // Sleeve prints show on the front view: the wearer's left sleeve is on the viewer's right.
    for (const v of ["left", "right"] as const) {
      const sb = sleeveBox(m.kind, v), a = areaOf(v, m.kind);
      const inner = viewMarkup(v, ctx);
      if (!inner && !m.guide) continue;
      art += `<g transform="translate(${f2(sb.cx)} ${f2(sb.cy)}) rotate(${f2(sb.angle)})"><svg x="${f2(-sb.w / 2)}" y="${f2(-sb.h / 2)}" width="${f2(sb.w)}" height="${f2(sb.h)}" viewBox="0 0 ${a.w} ${a.h}">${inner}</svg>${guide(-sb.w / 2, -sb.h / 2, sb.w, sb.h)}</g>`;
    }
  } else {
    const b = areaBox(m.kind);
    art = `<svg x="${f2(b.x)}" y="${f2(b.y)}" width="${f2(b.w)}" height="${f2(b.h)}" viewBox="0 0 ${AREA.w} ${AREA.h}">${viewMarkup("back", ctx)}</svg>${guide(b.x, b.y, b.w, b.h)}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs><filter id="lay" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000000" flood-opacity="0.16"/></filter>
<linearGradient id="fold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="${dark ? 0.05 : 0.18}"/><stop offset="1" stop-color="#000000" stop-opacity="${dark ? 0.12 : 0.05}"/></linearGradient></defs>
<g filter="url(#lay)">${s.hood ? `<path d="${s.hood}" fill="${m.garment}" ${line}/>` : ""}<path d="${s.body}" fill="${m.garment}" ${line}/></g>
<path d="${s.body}" fill="url(#fold)"/>
${s.hood ? `<path d="${s.hood}" fill="url(#fold)"/>` : ""}${s.hoodInside ? `<path d="${s.hoodInside}" fill="${inner}" ${line}/>` : ""}${s.inside ? `<path d="${s.inside}" fill="${inner}"/>` : ""}
${s.details.map((d) => `<path d="${d}" fill="none" ${line}/>`).join("")}${s.seams.map((d) => `<path d="${d}" ${seam}/>`).join("")}
${art}</svg>`;
}
