"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Type, ImagePlus, Shapes, Brush, Layers as LayersIcon, Undo2, Redo2, ZoomIn, ZoomOut, Grid3x3, RotateCcw, X, Check,
  Trash2, Copy, ArrowUp, ArrowDown, Eraser, AlertTriangle, Loader2, Upload, MousePointer2, Eye, Sparkles, LayoutTemplate, Info,
} from "lucide-react";
import { merch } from "@/lib/merch/config";
import { viewMarkup, areaOf, strokePath, type Outline, type TextShape } from "@/lib/merch/artwork";
import { VIEWS, TEXT_RE, type Layer, type View, type Stroke } from "@/lib/merch/schema";
import { isDark } from "@/lib/merch/rules";
import { GarmentPreview, useTextShapes } from "@/components/merch/preview";

// The design studio: an editor for the back and both sleeves. Every element is a layer you can
// select, drag, resize, rotate, reorder, duplicate or delete. Everything is drawn as SVG in each
// print area's own millimetres, with the same code the print files use.

export type UploadPreview = { href: string; width: number; height: number };
type Tool = "start" | "select" | "text" | "image" | "shapes" | "draw" | "layers";
type Props = {
  open: boolean; onClose: () => void;
  kind: "hoodie" | "tee"; garment: string; ink: string; name: Outline | null;
  layers: Layer[]; setLayers: (l: Layer[]) => void;
  uploads: Record<string, UploadPreview>; addUpload: (token: string, u: UploadPreview) => void;
  startTool?: Tool;
};

const r1 = (v: number) => Math.round(v * 10) / 10;
/** Print resolution of an image `px` wide printed `mm` wide. */
const dpiOf = (px: number, mm: number) => Math.round(px / (mm / 25.4));
const uid = () => Math.random().toString(36).slice(2, 10);
const VIEW_LABEL: Record<View, string> = { back: "Back", left: "Left sleeve", right: "Right sleeve" };

// One-tap starting points for the back. Colours pick light-on-dark or dark-on-light.
type T = { id: string; name: string; make: (ink: string, accent: string) => Omit<Layer, "id">[] };
const txt = (text: string, x: number, y: number, size: number, c: string, fontId = "block", arc = 0, ls = 0) => ({ view: "back", t: "text", text, fontId, c, size, x, y, r: 0, ls, arc, oc: null, ow: 0 }) as Omit<Layer, "id">;
const shp = (shape: string, x: number, y: number, w: number, c: string, r = 0) => ({ view: "back", t: "shape", shape, c, x, y, w, r }) as Omit<Layer, "id">;
const TEMPLATES: T[] = [
  { id: "number", name: "Name & number", make: (ink) => [txt("PLAYER", 140, 70, 30, ink, "block", 0, 6), txt("01", 140, 190, 150, ink, "condensed")] },
  { id: "crest", name: "Club crest", make: (ink, acc) => [shp("gear", 140, 175, 150, acc), shp("robot", 140, 175, 70, ink), txt("GIIS ROBOTICS", 140, 70, 26, ink, "block", 70, 4), txt("EST. 2017", 140, 285, 16, ink, "mono", 0, 20)] },
  { id: "motto", name: "The motto", make: (ink, acc) => [txt("BUILD.", 140, 80, 60, ink, "condensed"), txt("BREAK.", 140, 150, 60, acc, "condensed"), txt("OBSESS.", 140, 220, 60, ink, "condensed"), txt("REPEAT.", 140, 290, 60, ink, "condensed")] },
  { id: "squad", name: "Robot squad", make: (ink, acc) => [shp("robot", 140, 150, 130, acc), shp("bolt", 55, 110, 40, ink, -15), shp("bolt", 225, 110, 40, ink, 15), shp("star", 70, 220, 24, ink), shp("star", 212, 230, 18, ink), txt("RC-01 CREW", 140, 275, 32, ink, "block", -30)] },
];
const HINTS: Record<Tool, string> = {
  start: "Pick a template or a tool to begin. You can change everything afterwards.",
  select: "Click something to select it. Drag to move · corner square to resize · round handle to rotate.",
  text: "Add text, then type your words in the panel. Try the Curve slider for an arch.",
  image: "Upload a PNG or JPG. Drag it into place, then use the corner square to resize.",
  shapes: "Tap a shape to add it. Pick the colour first.",
  draw: "Draw with your finger, pen or mouse. Switch to Eraser to rub out lines.",
  layers: "Everything you’ve added, by area. Click one to select it.",
};
const COACH = "giis:merch:studio-coach:v1";

async function previewOf(file: File): Promise<UploadPreview> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return { href: c.toDataURL("image/png"), width: img.naturalWidth, height: img.naturalHeight };
  } finally { URL.revokeObjectURL(url); }
}

/** A layer's box: centre, size and rotation in mm. */
function boxOf(l: Layer, texts: Record<string, TextShape>) {
  if (l.t === "draw") {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity, pad = 0;
    for (const s of l.strokes) { pad = Math.max(pad, s.w / 2); for (let i = 0; i < s.p.length; i += 2) { x1 = Math.min(x1, s.p[i]); x2 = Math.max(x2, s.p[i]); y1 = Math.min(y1, s.p[i + 1]); y2 = Math.max(y2, s.p[i + 1]); } }
    return { cx: (x1 + x2) / 2, cy: (y1 + y2) / 2, w: x2 - x1 + pad * 2, h: y2 - y1 + pad * 2, r: 0 };
  }
  if (l.t === "image") return { cx: l.x, cy: l.y, w: l.w, h: l.w / l.aspect, r: l.r };
  if (l.t === "shape") return { cx: l.x, cy: l.y, w: l.w, h: l.w, r: l.r };
  const t = texts[l.id];
  return { cx: l.x, cy: l.y, w: t?.w ?? l.size * l.text.length * 0.6, h: t?.h ?? l.size, r: l.r };
}
function inside(b: ReturnType<typeof boxOf>, x: number, y: number) {
  const a = (-b.r * Math.PI) / 180, dx = x - b.cx, dy = y - b.cy;
  const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(lx) <= b.w / 2 + 3 && Math.abs(ly) <= b.h / 2 + 3;
}
function outOfArea(b: ReturnType<typeof boxOf>, area: { w: number; h: number }) {
  const a = (b.r * Math.PI) / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const hw = (b.w * c + b.h * s) / 2, hh = (b.w * s + b.h * c) / 2;
  return b.cx - hw < -1 || b.cy - hh < -1 || b.cx + hw > area.w + 1 || b.cy + hh > area.h + 1;
}
function moveLayer(l: Layer, dx: number, dy: number): Layer {
  if (l.t === "draw") return { ...l, strokes: l.strokes.map((s) => ({ ...s, p: s.p.map((v, i) => r1(v + (i % 2 ? dy : dx))) })) };
  return { ...l, x: r1(l.x + dx), y: r1(l.y + dy) };
}

export function Studio({ open, onClose, kind, garment, ink, name, layers, setLayers, uploads, addUpload, startTool }: Props) {
  const [view, setView] = useState<View>("back");
  const [tool, setTool] = useState<Tool>(startTool ?? "select");
  const [sel, setSel] = useState<string | null>(null);
  const [past, setPast] = useState<Layer[][]>([]);
  const [future, setFuture] = useState<Layer[][]>([]);
  const [zoom, setZoom] = useState(1);
  const [grid, setGrid] = useState(false);
  const [brush, setBrush] = useState({ c: isDark(garment) ? "#FFFFFF" : "#111114", w: merch.art.brushes[1], erase: false });
  const [live, setLive] = useState<number[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [coach, setCoach] = useState(false);
  useEffect(() => { try { if (open && !localStorage.getItem(COACH)) setCoach(true); } catch {} }, [open]); // eslint-disable-line react-hooks/set-state-in-effect
  const closeCoach = () => { setCoach(false); try { localStorage.setItem(COACH, "1"); } catch {} };
  const svg = useRef<SVGSVGElement>(null);
  const gesture = useRef<null | { kind: "move" | "scale" | "rotate"; id: string; x: number; y: number; start: Layer; box: ReturnType<typeof boxOf> }>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const area = areaOf(view, kind);
  const texts = useTextShapes(layers);
  const hrefs = useMemo(() => Object.fromEntries(Object.entries(uploads).map(([k, v]) => [k, v.href])), [uploads]);
  const inView = layers.filter((l) => l.view === view);
  const selected = layers.find((l) => l.id === sel) ?? null;
  const dark = isDark(garment);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- opening the studio picks the requested tool
  useEffect(() => { if (open && startTool) setTool(startTool); }, [open, startTool]);

  // ----- history
  function commit(next: Layer[]) { setPast((p) => [...p.slice(-60), layers]); setFuture([]); setLayers(next); }
  const update = (id: string, patch: Partial<Layer>, record = true) => { const next = layers.map((l) => (l.id === id ? ({ ...l, ...patch } as Layer) : l)); if (record) commit(next); else setLayers(next); };
  function undo() { if (!past.length) return; setFuture((f) => [layers, ...f]); setLayers(past[past.length - 1]); setPast((p) => p.slice(0, -1)); }
  function redo() { if (!future.length) return; setPast((p) => [...p, layers]); setLayers(future[0]); setFuture((f) => f.slice(1)); }
  function remove(id: string) { commit(layers.filter((l) => l.id !== id)); if (sel === id) setSel(null); }
  function duplicate(id: string) { const l = layers.find((x) => x.id === id); if (!l) return; const c = { ...moveLayer(l, 8, 8), id: uid() } as Layer; commit([...layers, c]); setSel(c.id); }
  function reorder(id: string, dir: 1 | -1) {
    const i = layers.findIndex((l) => l.id === id); if (i < 0) return;
    let j = i + dir; while (j >= 0 && j < layers.length && layers[j].view !== layers[i].view) j += dir;
    if (j < 0 || j >= layers.length) return;
    const next = [...layers]; [next[i], next[j]] = [next[j], next[i]]; commit(next);
  }
  function add(l: Layer) {
    if (inView.length >= merch.art.maxLayers) { setErr(`Up to ${merch.art.maxLayers} layers on the ${VIEW_LABEL[view].toLowerCase()}.`); return; }
    commit([...layers, l]); setSel(l.id); setTool("select");
  }
  const centre = { x: area.w / 2, y: Math.min(area.h / 2, view === "back" && name ? 120 : area.h / 2) };

  // ----- keyboard
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest("input,textarea,select");
      if (e.key === "Escape") { if (sel) setSel(null); else onClose(); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); return; }
      if (typing || !selected) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") { e.preventDefault(); duplicate(selected.id); return; }
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(selected.id); return; }
      const step = e.shiftKey ? 10 : 1;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (d) { e.preventDefault(); commit(layers.map((l) => (l.id === selected.id ? moveLayer(l, d[0], d[1]) : l))); }
    };
    addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = ""; };
  });

  // ----- canvas pointer
  function toMm(e: { clientX: number; clientY: number }) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return [r1(p.x), r1(p.y)] as const;
  }
  function down(e: React.PointerEvent) {
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const [x, y] = toMm(e);
    const handle = (e.target as Element).getAttribute?.("data-handle") as "scale" | "rotate" | null;
    if (tool === "draw") {
      if (brush.erase) { erase(x, y); return; }
      const pts = layers.reduce((n, l) => n + (l.t === "draw" ? l.strokes.reduce((m, s) => m + s.p.length / 2, 0) : 0), 0);
      if (pts >= merch.art.maxPoints) { setErr("That’s as detailed as a print can get. Undo a little to keep going."); return; }
      setLive([x, y]); return;
    }
    if (handle && selected) { gesture.current = { kind: handle, id: selected.id, x, y, start: selected, box: boxOf(selected, texts) }; return; }
    const hit = [...inView].reverse().find((l) => inside(boxOf(l, texts), x, y));
    setSel(hit?.id ?? null);
    if (hit) { gesture.current = { kind: "move", id: hit.id, x, y, start: hit, box: boxOf(hit, texts) }; setPast((p) => [...p.slice(-60), layers]); setFuture([]); }
    if (tool !== "select") setTool("select");
  }
  function move(e: React.PointerEvent) {
    if (e.pointerType === "mouse" && !e.buttons) return;
    const [x, y] = toMm(e);
    if (tool === "draw") {
      if (brush.erase) { if (e.buttons) erase(x, y); return; }
      if (!live) return;
      if (Math.hypot(x - live[live.length - 2], y - live[live.length - 1]) < Math.max(0.6, brush.w / 4)) return;
      setLive([...live, x, y]); return;
    }
    const g = gesture.current; if (!g) return;
    const b = g.box;
    if (g.kind === "move") { setLayers(layers.map((l) => (l.id === g.id ? moveLayer(g.start, x - g.x, y - g.y) : l))); return; }
    if (g.kind === "scale") {
      const k = Math.max(0.1, Math.hypot(x - b.cx, y - b.cy) / Math.max(1, Math.hypot(g.x - b.cx, g.y - b.cy)));
      const s = g.start;
      const patch = s.t === "text" ? { size: r1(Math.min(merch.art.text.maxSize, Math.max(merch.art.text.minSize, s.size * k))) } : s.t === "image" || s.t === "shape" ? { w: r1(Math.max(5, Math.min(400, s.w * k))) } : null;
      if (patch) setLayers(layers.map((l) => (l.id === g.id ? ({ ...l, ...patch } as Layer) : l)));
      return;
    }
    const ang = (Math.atan2(y - b.cy, x - b.cx) * 180) / Math.PI + 90;
    const snapped = Math.abs(ang % 45) < 4 ? Math.round(ang / 45) * 45 : ang;
    setLayers(layers.map((l) => (l.id === g.id && l.t !== "draw" ? ({ ...l, r: r1(((snapped + 540) % 360) - 180) } as Layer) : l)));
  }
  function up() {
    if (gesture.current && gesture.current.kind !== "move") { const g = gesture.current; setPast((p) => [...p.slice(-60), layers.map((l) => (l.id === g.id ? g.start : l))]); setFuture([]); }
    gesture.current = null;
    if (!live) return;
    const stroke: Stroke = { c: brush.c, w: brush.w, p: live };
    const target = selected?.t === "draw" && selected.view === view ? selected : null;
    if (target) commit(layers.map((l) => (l.id === target.id && l.t === "draw" ? { ...l, strokes: [...l.strokes, stroke].slice(-merch.art.maxStrokes) } : l)));
    else { const nl: Layer = { id: uid(), view, t: "draw", strokes: [stroke] }; commit([...layers, nl]); setSel(nl.id); }
    setLive(null);
  }
  function erase(x: number, y: number) {
    let changed = false;
    const next = layers.flatMap((l) => {
      if (l.t !== "draw" || l.view !== view) return [l];
      const keep = l.strokes.filter((s) => { for (let i = 0; i < s.p.length; i += 2) if (Math.hypot(s.p[i] - x, s.p[i + 1] - y) < s.w / 2 + 4) return false; return true; });
      if (keep.length === l.strokes.length) return [l];
      changed = true;
      return keep.length ? [{ ...l, strokes: keep }] : [];
    });
    if (changed) commit(next);
  }

  // ----- adding things
  function addText() {
    const t = isDark(garment) ? "#FFFFFF" : "#111114";
    add({ id: uid(), view, t: "text", text: "YOUR TEXT", fontId: merch.fonts[0].id, c: t, size: view === "back" ? 30 : 14, x: centre.x, y: centre.y, r: view === "back" ? 0 : -90 * (kind === "hoodie" ? 1 : 0), ls: 0, arc: 0, oc: null, ow: 0 });
  }
  function applyTemplate(t: T) {
    const backHas = layers.some((l) => l.view === "back");
    if (backHas && !confirm("Replace what’s on the back with this template?")) return;
    const acc = isDark(garment) ? "#C9A227" : "#5B21F0", inkC = isDark(garment) ? "#FFFFFF" : "#111114";
    const made = t.make(inkC, acc).map((l) => ({ ...l, id: uid() }) as Layer);
    commit([...layers.filter((l) => l.view !== "back"), ...made]);
    setView("back"); setSel(null); setTool("select");
  }
  function addShape(id: string) { add({ id: uid(), view, t: "shape", shape: id, c: brush.c, x: centre.x, y: centre.y, w: Math.min(area.w * 0.6, 90), r: 0 }); }
  async function onFile(file: File | undefined) {
    if (!file) return;
    setErr("");
    if (!merch.art.uploadTypes.includes(file.type)) { setErr("Use a PNG or JPG. A PNG with a transparent background prints best."); return; }
    if (file.size > merch.art.uploadMaxBytes) { setErr(`Keep it under ${merch.art.uploadMaxBytes / 1024 / 1024} MB.`); return; }
    setBusy(true);
    try {
      const pv = await previewOf(file);
      const fd = new FormData(); fd.append("file", file);
      const r = await fetch("/api/merch/art", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) { setErr(j.error || "Upload failed. Try again."); return; }
      addUpload(j.token, pv);
      const aspect = pv.width / pv.height;
      const w = r1(Math.min(area.w * 0.85, area.h * 0.8 * aspect));
      add({ id: uid(), view, t: "image", token: j.token, aspect, x: centre.x, y: centre.y, w, r: 0 });
    } catch { setErr("Couldn’t read that image. Try another one."); } finally { setBusy(false); if (fileInput.current) fileInput.current.value = ""; }
  }

  // ----- warnings
  const warnings = useMemo(() => {
    const w: string[] = [];
    for (const l of layers) {
      const b = boxOf(l, texts);
      if (outOfArea(b, areaOf(l.view, kind))) w.push(`Something on the ${VIEW_LABEL[l.view].toLowerCase()} goes past the print area. Anything outside the dashed box won’t print.`);
      if (l.t === "image") { const u = uploads[l.token]; if (u && dpiOf(u.width, l.w) < 150) w.push(`An image prints at only ${dpiOf(u.width, l.w)} DPI at this size, so it may look soft. Make it smaller or upload a bigger file (300 DPI is ideal).`); }
      if (l.t === "text" && l.size < 8) w.push("Very small text can blur in print. Keep letters at least 8 mm tall.");
    }
    return [...new Set(w)];
  }, [layers, texts, uploads, kind]);

  const shownLayers = live ? (() => {
    const s: Stroke = { c: brush.c, w: brush.w, p: live };
    const target = selected?.t === "draw" && selected.view === view ? selected : null;
    return target ? layers.map((l) => (l.id === target.id && l.t === "draw" ? { ...l, strokes: [...l.strokes, s] } : l)) : [...layers, { id: "live", view, t: "draw", strokes: [s] } as Layer];
  })() : layers;
  const markup = useMemo(() => viewMarkup(view, { layers: shownLayers, name: view === "back" ? name : null, ink, hrefs, texts }), [view, shownLayers, name, ink, hrefs, texts]);

  if (!open) return null;

  const selBox = selected && selected.view === view ? boxOf(selected, texts) : null;
  const handleR = Math.max(area.w, area.h) / 45;
  const railBtn = (t: Tool, label: string, Icon: typeof Type, onClick?: () => void) => (
    <button key={t} type="button" aria-pressed={tool === t} onClick={onClick ?? (() => setTool(t))} className={`flex min-w-14 flex-col items-center gap-1 rounded-lg px-2 py-2 text-[11px] font-medium ${tool === t ? "bg-black text-white" : "text-neutral-600 hover:bg-neutral-100"}`}><Icon className="size-5" aria-hidden="true" />{label}</button>
  );
  const iconBtn = (label: string, Icon: typeof Type, onClick: () => void, disabled = false, pressed?: boolean) => (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick} disabled={disabled} className={`grid size-10 place-items-center rounded-full disabled:opacity-30 ${pressed ? "bg-black text-white" : "hover:bg-neutral-100"}`}><Icon className="size-[18px]" /></button>
  );
  const swatches = (value: string, set: (c: string) => void, label: string) => (
    <div role="group" aria-label={label} className="grid grid-cols-6 gap-2">
      {merch.art.palette.map((c) => <button key={c} type="button" aria-label={`${label} ${c}`} aria-pressed={value === c} onClick={() => set(c)} className={`size-9 rounded-full border border-neutral-300 ${value === c ? "ring-2 ring-black ring-offset-2" : ""}`} style={{ background: c }} />)}
    </div>
  );
  const slider = (label: string, value: number, min: number, max: number, step: number, onChange: (v: number) => void, unit = "") => (
    <label className="block text-xs font-medium">{label} <span className="float-right font-mono text-neutral-500">{Math.round(value * 10) / 10}{unit}</span>
      <input type="range" min={min} max={max} step={step} value={value} onPointerDown={() => setPast((p) => [...p.slice(-60), layers])} onChange={(e) => onChange(Number(e.target.value))} className="mt-1.5 block w-full accent-black" />
    </label>
  );

  // ----- the right-hand panel
  let panel: React.ReactNode;
  if (selected && tool === "select") {
    const s = selected;
    const live = (patch: Partial<Layer>) => update(s.id, patch, false);
    panel = (
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between"><p className="text-sm font-semibold">{s.t === "text" ? "Text" : s.t === "image" ? "Image" : s.t === "shape" ? "Shape" : "Drawing"}</p>
          <div className="flex">{iconBtn("Bring forward", ArrowUp, () => reorder(s.id, 1))}{iconBtn("Send backward", ArrowDown, () => reorder(s.id, -1))}{iconBtn("Duplicate (Ctrl+D)", Copy, () => duplicate(s.id))}{iconBtn("Delete", Trash2, () => remove(s.id))}</div>
        </div>
        {s.t === "text" && (
          <>
            <label className="text-xs font-medium">Text
              <input value={s.text} maxLength={merch.art.text.maxChars} onChange={(e) => { const v = e.target.value; if (!v || TEXT_RE.test(v)) live({ text: v }); }} onBlur={() => commit(layers)} className="mt-1.5 block h-11 w-full rounded-md border border-neutral-300 px-3 font-mono text-base outline-none focus:border-black" />
            </label>
            <div role="group" aria-label="Font" className="flex flex-wrap gap-2">{merch.fonts.map((f) => <button key={f.id} type="button" aria-pressed={s.fontId === f.id} onClick={() => update(s.id, { fontId: f.id })} className={`h-9 rounded-full border px-3 text-xs ${s.fontId === f.id ? "border-black bg-black text-white" : "border-neutral-300 hover:border-black"}`}>{f.name}</button>)}</div>
            <div><p className="mb-2 text-xs font-medium">Colour</p>{swatches(s.c, (c) => update(s.id, { c }), "Text colour")}</div>
            {slider("Letter height", s.size, merch.art.text.minSize, merch.art.text.maxSize, 1, (v) => live({ size: v }), " mm")}
            {slider("Letter spacing", s.ls, -10, 60, 1, (v) => live({ ls: v }), "%")}
            {slider("Curve", s.arc, -300, 300, 5, (v) => live({ arc: v }), "°")}
            {slider("Rotate", s.r, -180, 180, 1, (v) => live({ r: v }), "°")}
            <div><p className="mb-2 text-xs font-medium">Outline</p>
              <div className="flex items-center gap-3"><label className="inline-flex items-center gap-2 text-xs"><input type="checkbox" checked={!!s.oc && s.ow > 0} onChange={(e) => update(s.id, e.target.checked ? { oc: isDark(s.c) ? "#FFFFFF" : "#111114", ow: 1 } : { oc: null, ow: 0 })} className="accent-black" />On</label></div>
              {s.oc && s.ow > 0 && <div className="mt-3 flex flex-col gap-3">{swatches(s.oc, (c) => update(s.id, { oc: c }), "Outline colour")}{slider("Outline width", s.ow, 0.2, 4, 0.1, (v) => live({ ow: v }), " mm")}</div>}
            </div>
          </>
        )}
        {(s.t === "image" || s.t === "shape") && (
          <>
            {s.t === "shape" && <div><p className="mb-2 text-xs font-medium">Colour</p>{swatches(s.c, (c) => update(s.id, { c }), "Shape colour")}</div>}
            {slider("Size", s.w, 5, Math.max(area.w, area.h) * 1.2, 1, (v) => live({ w: v }), " mm")}
            {s.t === "image" && uploads[s.token] && (() => {
              const dpi = dpiOf(uploads[s.token].width, s.w);
              const tone = dpi >= 250 ? "bg-green-50 text-green-900" : dpi >= 150 ? "bg-neutral-100 text-neutral-800" : "bg-amber-50 text-amber-900";
              return <p className={`rounded-md p-3 text-xs ${tone}`}><b>Print quality: {dpi} DPI</b> at {(s.w / 10).toFixed(1)} cm wide. {dpi >= 250 ? "Sharp." : dpi >= 150 ? "Good. Smaller is sharper." : "May look soft. Make it smaller or use a bigger file."} Printers aim for 300 DPI.</p>;
            })()}
            {slider("Rotate", s.r, -180, 180, 1, (v) => live({ r: v }), "°")}
          </>
        )}
        {s.t === "draw" && <p className="text-xs text-neutral-500">{s.strokes.length} strokes. Drag it to move. Pick the Draw tool to add more lines to this drawing.</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => update(s.id, s.t === "draw" ? {} : { x: r1(area.w / 2) } as Partial<Layer>)} disabled={s.t === "draw"} className="h-9 rounded-full border border-neutral-300 px-3 text-xs disabled:opacity-30">Centre across</button>
          <button type="button" onClick={() => setSel(null)} className="h-9 rounded-full border border-neutral-300 px-3 text-xs">Done with this</button>
        </div>
      </div>
    );
  } else if (tool === "start") {
    panel = (
      <div className="flex flex-col gap-5">
        <div><p className="text-base font-semibold">Let’s make it yours</p><p className="mt-1 text-sm text-neutral-600">Start from a template, or add your own things. Everything can be moved, resized and changed afterwards.</p></div>
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-neutral-500"><LayoutTemplate className="size-3.5" aria-hidden="true" />TEMPLATES FOR THE BACK</p>
          <div className="grid grid-cols-2 gap-2">
            {TEMPLATES.map((t) => {
              const acc = isDark(garment) ? "#C9A227" : "#5B21F0", inkC = isDark(garment) ? "#FFFFFF" : "#111114";
              const pv = t.make(inkC, acc).map((l, i) => ({ ...l, id: `${t.id}${i}` }) as Layer);
              return (
                <button key={t.id} type="button" onClick={() => applyTemplate(t)} className="overflow-hidden rounded-lg border border-neutral-200 text-left hover:border-black">
                  <div className="aspect-[4/5]" style={{ background: garment }}><TemplateThumb layers={pv} /></div>
                  <p className="px-2 py-1.5 text-xs font-medium">{t.name}</p>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-neutral-500"><Sparkles className="size-3.5" aria-hidden="true" />OR START FROM SCRATCH</p>
          <div className="grid grid-cols-2 gap-2">
            {([["Add text", Type, addText], ["Upload image", ImagePlus, () => setTool("image")], ["Add a shape", Shapes, () => setTool("shapes")], ["Draw", Brush, () => setTool("draw")]] as const).map(([l, I, fn]) => (
              <button key={l} type="button" onClick={fn} className="flex h-14 items-center gap-2 rounded-lg border border-neutral-300 px-3 text-sm font-medium hover:border-black"><I className="size-5" aria-hidden="true" />{l}</button>
            ))}
          </div>
        </div>
      </div>
    );
  } else if (tool === "text") {
    panel = (<div className="flex flex-col gap-4"><p className="text-sm font-semibold">Text</p><p className="text-xs text-neutral-500">Add words, a slogan or a number. Pick a font and colour, bend it into an arch, add an outline. It prints as sharp vector shapes.</p><button type="button" onClick={addText} className="flex h-12 items-center justify-center gap-2 rounded-full bg-black text-sm font-medium text-white"><Type className="size-4" aria-hidden="true" />Add text</button></div>);
  } else if (tool === "image") {
    panel = (
      <div className="flex flex-col gap-4"><p className="text-sm font-semibold">Upload an image</p>
        <input ref={fileInput} type="file" accept="image/png,image/jpeg" className="sr-only" id="studio-file" onChange={(e) => onFile(e.target.files?.[0])} />
        <label htmlFor="studio-file" className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-neutral-400 p-6 text-center hover:border-black has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
          {busy ? <Loader2 className="size-6 animate-spin" aria-hidden="true" /> : <Upload className="size-6" aria-hidden="true" />}
          <span className="text-sm font-medium">Choose a PNG or JPG</span>
          <span className="text-xs text-neutral-500">Up to {merch.art.uploadMaxBytes / 1024 / 1024} MB. Transparent PNGs look best. Aim for {merch.art.goodWidthPx}+ px wide.</span>
        </label>
        <p className="text-xs text-neutral-500">Only use art you made or have the right to use. The crew checks every design before printing.</p>
      </div>
    );
  } else if (tool === "shapes") {
    panel = (
      <div className="flex flex-col gap-4"><p className="text-sm font-semibold">Shapes</p>
        <div><p className="mb-2 text-xs font-medium">Colour</p>{swatches(brush.c, (c) => setBrush({ ...brush, c }), "Shape colour")}</div>
        <div className="grid grid-cols-4 gap-2">{merch.shapes.map((sh) => <button key={sh.id} type="button" onClick={() => addShape(sh.id)} title={sh.name} aria-label={`Add ${sh.name}`} className="grid aspect-square place-items-center rounded-lg border border-neutral-200 p-2 hover:border-black"><svg viewBox="0 0 100 100" className="size-full"><path d={sh.d} fill={brush.c === "#FFFFFF" ? "#111114" : brush.c} fillRule="evenodd" /></svg></button>)}</div>
      </div>
    );
  } else if (tool === "draw") {
    panel = (
      <div className="flex flex-col gap-5"><p className="text-sm font-semibold">Draw</p>
        <div className="flex gap-2">
          <button type="button" aria-pressed={!brush.erase} onClick={() => setBrush({ ...brush, erase: false })} className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm ${!brush.erase ? "border-black bg-black text-white" : "border-neutral-300"}`}><Brush className="size-4" aria-hidden="true" />Brush</button>
          <button type="button" aria-pressed={brush.erase} onClick={() => setBrush({ ...brush, erase: true })} className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm ${brush.erase ? "border-black bg-black text-white" : "border-neutral-300"}`}><Eraser className="size-4" aria-hidden="true" />Eraser</button>
        </div>
        <div><p className="mb-2 text-xs font-medium">Colour</p>{swatches(brush.c, (c) => setBrush({ ...brush, c, erase: false }), "Brush colour")}</div>
        <div><p className="mb-2 text-xs font-medium">Brush</p><div className="flex gap-2">{merch.art.brushes.map((b) => <button key={b} type="button" aria-label={`Brush ${b} mm`} aria-pressed={brush.w === b} onClick={() => setBrush({ ...brush, w: b, erase: false })} className={`grid size-11 place-items-center rounded-full border ${brush.w === b ? "border-black" : "border-neutral-300"}`}><span className="rounded-full bg-black" style={{ width: Math.max(3, b * 1.4), height: Math.max(3, b * 1.4) }} /></button>)}</div></div>
        <p className="text-xs text-neutral-500">Draw with a finger, pen or mouse. Lines print as vectors, so they stay sharp.</p>
      </div>
    );
  } else if (tool === "layers" || !selected) {
    panel = (
      <div className="flex flex-col gap-4"><p className="text-sm font-semibold">Layers</p>
        {VIEWS.map((v) => {
          const ls = layers.filter((l) => l.view === v);
          return (
            <div key={v}><p className="mb-1.5 text-xs font-medium text-neutral-500">{VIEW_LABEL[v].toUpperCase()}{v === "back" && name ? " · your name at the top" : ""}</p>
              {ls.length === 0 ? <p className="text-xs text-neutral-400">Nothing here yet.</p> : (
                <ul className="flex flex-col-reverse gap-1">{ls.map((l) => (
                  <li key={l.id}><button type="button" onClick={() => { setView(v); setSel(l.id); setTool("select"); }} className={`flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-sm ${sel === l.id ? "border-black" : "border-neutral-200 hover:border-neutral-400"}`}>
                    {l.t === "text" ? <Type className="size-4" /> : l.t === "image" ? <ImagePlus className="size-4" /> : l.t === "shape" ? <Shapes className="size-4" /> : <Brush className="size-4" />}
                    <span className="min-w-0 flex-1 truncate">{l.t === "text" ? l.text : l.t === "image" ? "Image" : l.t === "shape" ? merch.shapes.find((x) => x.id === l.shape)?.name : `Drawing · ${l.strokes.length} strokes`}</span>
                  </button></li>
                ))}</ul>
              )}
            </div>
          );
        })}
        <p className="text-xs text-neutral-500">Tip: click anything on the shirt to select it, drag to move, use the corner handle to resize and the top handle to rotate. Arrow keys nudge, Delete removes.</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-white text-black" role="dialog" aria-modal="true" aria-label="Design studio">
      {/* top bar: views, history, zoom */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-neutral-200 px-3">
        <div role="tablist" aria-label="Where to print" className="flex gap-1 overflow-x-auto">
          {VIEWS.map((v) => {
            const n = layers.filter((l) => l.view === v).length;
            return <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => { setView(v); setSel(null); }} className={`h-9 shrink-0 rounded-full px-3 text-sm ${view === v ? "bg-black text-white" : "hover:bg-neutral-100"}`}>{VIEW_LABEL[v]}{n ? <span className="ml-1.5 text-xs opacity-70">{n}</span> : null}</button>;
          })}
        </div>
        <div className="ml-auto flex items-center">
          <button type="button" onClick={undo} disabled={!past.length} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm hover:bg-neutral-100 disabled:opacity-30" title="Undo (Ctrl+Z)"><Undo2 className="size-4" aria-hidden="true" /><span className="hidden md:inline">Undo</span></button>
          <button type="button" onClick={redo} disabled={!future.length} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm hover:bg-neutral-100 disabled:opacity-30" title="Redo (Ctrl+Y)"><Redo2 className="size-4" aria-hidden="true" /><span className="hidden md:inline">Redo</span></button>
          {iconBtn("Show the quick guide", Info, () => setCoach(true))}
          <span className="mx-1 hidden h-6 w-px bg-neutral-200 sm:block" />
          <span className="hidden sm:contents">{iconBtn("Zoom out", ZoomOut, () => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2))), zoom <= 1)}{iconBtn("Zoom in", ZoomIn, () => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2))), zoom >= 2.5)}{iconBtn("Grid", Grid3x3, () => setGrid((g) => !g), false, grid)}</span>
          {iconBtn(`Clear the ${VIEW_LABEL[view].toLowerCase()}`, RotateCcw, () => { if (inView.length && confirm(`Remove everything on the ${VIEW_LABEL[view].toLowerCase()}?`)) { commit(layers.filter((l) => l.view !== view)); setSel(null); } }, !inView.length)}
          <button type="button" onClick={onClose} className="ml-2 inline-flex h-10 items-center gap-2 rounded-full bg-black px-4 text-sm font-medium text-white hover:bg-neutral-800"><Check className="size-4" aria-hidden="true" />Save design</button>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full hover:bg-neutral-100"><X className="size-5" /></button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-rows-[1fr_auto] lg:grid-cols-[76px_1fr_360px] lg:grid-rows-1">
        {/* tool rail */}
        <nav aria-label="Tools" className="order-2 flex justify-around gap-1 border-t border-neutral-200 p-1.5 lg:order-none lg:flex-col lg:justify-start lg:border-r lg:border-t-0 lg:p-2">
          {railBtn("start", "Start", Sparkles)}{railBtn("select", "Select", MousePointer2)}{railBtn("text", "Text", Type)}{railBtn("image", "Image", ImagePlus)}{railBtn("shapes", "Shapes", Shapes)}{railBtn("draw", "Draw", Brush)}{railBtn("layers", "Layers", LayersIcon, () => { setTool("layers"); setSel(null); })}
        </nav>

        {/* canvas */}
        <div className="relative flex min-h-0 items-center justify-center overflow-auto bg-[#F4F4F4] p-4">
          <div className="relative shrink-0" style={{ height: `${zoom * 100}%`, aspectRatio: `${area.w} / ${area.h}`, maxWidth: zoom === 1 ? "100%" : "none" }}>
            <svg ref={svg} viewBox={`0 0 ${area.w} ${area.h}`} className={`h-full w-full touch-none select-none shadow-[0_8px_30px_rgba(0,0,0,.12)] ${tool === "draw" ? (brush.erase ? "cursor-cell" : "cursor-crosshair") : "cursor-default"}`}
              style={{ background: garment }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
              role="img" aria-label={`${VIEW_LABEL[view]} print area, ${area.w / 10} by ${area.h / 10} cm.`}>
              {grid && <g stroke={dark ? "#fff" : "#000"} strokeOpacity=".1" strokeWidth=".4">{Array.from({ length: Math.floor(area.w / 10) }, (_, i) => <line key={`x${i}`} x1={(i + 1) * 10} y1={0} x2={(i + 1) * 10} y2={area.h} />)}{Array.from({ length: Math.floor(area.h / 10) }, (_, i) => <line key={`y${i}`} x1={0} y1={(i + 1) * 10} x2={area.w} y2={(i + 1) * 10} />)}<line x1={area.w / 2} y1={0} x2={area.w / 2} y2={area.h} strokeOpacity=".3" /></g>}
              <g dangerouslySetInnerHTML={{ __html: markup }} />
              <rect x="0.5" y="0.5" width={area.w - 1} height={area.h - 1} fill="none" stroke={dark ? "#fff" : "#000"} strokeOpacity=".3" strokeDasharray="4 3" pointerEvents="none" />
              {selBox && tool === "select" && (
                <g transform={`translate(${selBox.cx} ${selBox.cy}) rotate(${selBox.r})`}>
                  <rect x={-selBox.w / 2 - 2} y={-selBox.h / 2 - 2} width={selBox.w + 4} height={selBox.h + 4} fill="none" stroke="#5B21F0" strokeWidth={area.w / 280} strokeDasharray="3 2" pointerEvents="none" />
                  {selected?.t !== "draw" && <>
                    <line x1={0} y1={-selBox.h / 2 - 2} x2={0} y2={-selBox.h / 2 - handleR * 3} stroke="#5B21F0" strokeWidth={area.w / 280} />
                    <circle data-handle="rotate" cx={0} cy={-selBox.h / 2 - handleR * 3} r={handleR} fill="#fff" stroke="#5B21F0" strokeWidth={area.w / 200} className="cursor-grab" />
                    <rect data-handle="scale" x={selBox.w / 2 + 2 - handleR} y={selBox.h / 2 + 2 - handleR} width={handleR * 2} height={handleR * 2} fill="#5B21F0" className="cursor-nwse-resize" />
                  </>}
                </g>
              )}
              {live && <path d={strokePath(live)} fill="none" stroke="transparent" />}
            </svg>
          </div>
          {inView.length === 0 && tool !== "draw" && !(view === "back" && name) && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center p-6">
              <div className="pointer-events-auto max-w-xs rounded-xl bg-white/95 p-4 text-center shadow-lg">
                <p className="text-sm font-semibold">The {VIEW_LABEL[view].toLowerCase()} is empty</p>
                <p className="mt-1 text-xs text-neutral-600">{view === "back" ? "Try a template, or add text or an image." : "Sleeves suit a short word, a number or a small shape."}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {view === "back" && <button type="button" onClick={() => setTool("start")} className="h-9 rounded-full bg-black px-3 text-xs font-medium text-white">Templates</button>}
                  <button type="button" onClick={addText} className="h-9 rounded-full border border-neutral-300 px-3 text-xs font-medium">Add text</button>
                  <button type="button" onClick={() => setTool("image")} className="h-9 rounded-full border border-neutral-300 px-3 text-xs font-medium">Upload</button>
                  <button type="button" onClick={() => setTool("shapes")} className="h-9 rounded-full border border-neutral-300 px-3 text-xs font-medium">Shape</button>
                </div>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-3 bottom-2 flex flex-col items-center gap-0.5 text-center">
            <p className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-neutral-800 shadow-sm">{HINTS[selected && tool === "select" ? "select" : tool]}</p>
            <p className="text-[11px] text-neutral-500">{VIEW_LABEL[view]} print area · {area.w / 10} × {area.h / 10} cm{view !== "back" ? " · top of the box faces the shoulder" : ""}</p>
          </div>
        </div>

        {/* properties */}
        <aside className="order-3 col-span-full max-h-[40svh] overflow-y-auto border-t border-neutral-200 p-5 lg:order-none lg:col-span-1 lg:max-h-none lg:border-l lg:border-t-0">
          {panel}
          <p role="alert" className="mt-4 min-h-5 text-sm text-red-600">{err}</p>
          {warnings.length > 0 && <div className="mt-2 flex flex-col gap-2">{warnings.map((w) => <p key={w} className="flex gap-2 rounded-md bg-amber-50 p-3 text-xs text-amber-900"><AlertTriangle className="size-4 shrink-0" aria-hidden="true" />{w}</p>)}</div>}
          <div className="mt-6 hidden lg:block">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-neutral-500"><Eye className="size-3.5" aria-hidden="true" />ON THE {kind === "hoodie" ? "HOODIE" : "TEE"}</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#F4F4F4]"><GarmentPreview kind={kind} side="front" garment={garment} ink={ink} name={name} layers={shownLayers} assets={{ hrefs, texts }} label="Front with sleeves" /></div>
              <div className="bg-[#F4F4F4]"><GarmentPreview kind={kind} side="back" garment={garment} ink={ink} name={name} layers={shownLayers} assets={{ hrefs, texts }} label="Back" /></div>
            </div>
          </div>
        </aside>
      </div>
      {coach && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="How the studio works">
          <div className="w-full max-w-md rounded-2xl bg-white p-6">
            <p className="text-lg font-semibold">How the studio works</p>
            <ol className="mt-4 flex flex-col gap-4 text-sm">
              {[
                ["Pick where to print", "Back, Left sleeve or Right sleeve, at the top. The front always has the club logo."],
                ["Add things", "Use the tools: Text, Image, Shapes or Draw. Or start from a template."],
                ["Arrange them", "Click to select. Drag to move, corner square to resize, round handle to rotate. Undo any time."],
                ["Save design", "You’ll see it on the 3D shirt straight away, then you can buy."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-black text-xs font-medium text-white">{i + 1}</span><span><span className="font-medium">{t}</span><span className="block text-neutral-600">{d}</span></span></li>
              ))}
            </ol>
            <button type="button" onClick={closeCoach} autoFocus className="mt-6 h-12 w-full rounded-full bg-black text-sm font-medium text-white">Got it, let’s design</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** A small, static preview of a template's layers. */
function TemplateThumb({ layers }: { layers: Layer[] }) {
  const texts = useTextShapes(layers);
  const markup = viewMarkup("back", { layers, texts });
  return <svg viewBox="0 0 280 350" className="h-full w-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: markup }} />;
}
