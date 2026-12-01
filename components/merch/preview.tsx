"use client";

import { useEffect, useMemo, useState } from "react";
import { parse, type Font } from "opentype.js";
import { merch, fontById } from "@/lib/merch/config";
import { mockupSvg, outlineName, textShape, type Outline, type TextShape, type Assets } from "@/lib/merch/artwork";
import type { Layer } from "@/lib/merch/schema";

// Fonts load once per page. The same font files and the same outline code as the print files,
// so the preview and the print match exactly.
const fonts = new Map<string, Promise<Font>>();
export function loadFont(id: string) {
  const f = fontById(id) ?? merch.fonts[0];
  if (!fonts.has(f.id)) fonts.set(f.id, fetch(`/merch/fonts/${f.file}`).then((r) => r.arrayBuffer()).then((b) => parse(b)));
  return fonts.get(f.id)!;
}
export const preloadFonts = () => merch.fonts.forEach((f) => void loadFont(f.id).catch(() => {}));

export function useOutline(fontId: string, text: string) {
  const [o, setO] = useState<Outline | null>(null);
  useEffect(() => {
    let live = true;
    loadFont(fontId).then((f) => { if (live) setO(text ? outlineName(f, text) : null); }).catch(() => live && setO(null));
    return () => { live = false; };
  }, [fontId, text]);
  return o;
}

/** Outlines for every text layer, rebuilt when their text, font, size, spacing or curve changes. */
export function useTextShapes(layers: Layer[]) {
  const texts = useMemo(() => layers.filter((l): l is Extract<Layer, { t: "text" }> => l.t === "text"), [layers]);
  const key = JSON.stringify(texts.map((l) => [l.id, l.text, l.fontId, l.size, l.ls, l.arc]));
  const [shapes, setShapes] = useState<Record<string, TextShape>>({});
  useEffect(() => {
    let live = true;
    Promise.all(texts.map(async (l) => [l.id, textShape(await loadFont(l.fontId), l)] as const))
      .then((all) => { if (live) setShapes(Object.fromEntries(all)); })
      .catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures everything that changes the outlines
  }, [key]);
  return shapes;
}

export type PreviewProps = {
  kind: "hoodie" | "tee"; side: "front" | "back"; garment: string; ink: string; name: Outline | null;
  layers?: Layer[]; assets?: Assets; guide?: boolean; label: string; className?: string;
};

export function GarmentPreview({ kind, side, garment, ink, name, layers, assets, guide, label, className = "" }: PreviewProps) {
  const svg = mockupSvg({ kind, side, garment, ink, name, layers, assets, guide, logo: { href: merch.logoUrl } });
  // aspect-ratio reserves the space up front, so nothing jumps while fonts load.
  return <div role="img" aria-label={label} className={`aspect-[6/7] w-full [&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
