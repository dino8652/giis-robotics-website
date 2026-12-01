"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AskRc } from "@/components/merch/ask-rc";
import { merch, SIZES, enabledProducts, enabledColours, sgd, type Product } from "@/lib/merch/config";

// The shop's front page, laid out like a clothing store's product grid: a model photo per piece,
// colour swatches, sizes, name and price. Clicking a card opens that piece's page (3D view, design).

const P = "/merch/photos/";
// Photos per piece and colour (shown in this order). White has no shoot yet, so it keeps the photos.
const SHOTS: Record<Product["kind"], Partial<Record<string, string[]>>> = {
  hoodie: { black: ["hoodie-black-front", "hoodie-black-back", "hoodie-black-three-quarter"], grey: ["hoodie-grey-front", "hoodie-grey-back", "hoodie-grey-sitting"] },
  tee: { black: ["tee-black-front", "tee-black-back", "tee-black-walking"], grey: ["tee-grey-front", "tee-grey-back", "tee-grey-sitting"] },
};
// Which colour each card opens on, so the grid does not show the same model twice in a row.
const FIRST: Record<string, string> = { hoodie: "black", drifit: "black", cotton: "grey" };

function Card({ p }: { p: Product }) {
  const colours = enabledColours();
  const [colour, setColour] = useState(FIRST[p.id] ?? colours[0].id);
  const [photoColour, setPhotoColour] = useState(colour);
  const [i, setI] = useState(0);
  const shots = SHOTS[p.kind][photoColour] ?? [];
  const pick = (c: string) => { setColour(c); if (SHOTS[p.kind][c]) { setPhotoColour(c); setI(0); } };
  const step = (n: number) => setI((x) => (x + n + shots.length) % shots.length);
  const href = `/merch/${p.id}?colour=${colour}`;
  const colourName = colours.find((c) => c.id === colour)?.name;

  return (
    <li className="group min-w-0">
      <div className="relative aspect-[3/4] overflow-hidden bg-[#f4f4f4]">
        <Link href={href} aria-label={`${p.name}, ${colourName}`} className="absolute inset-0">
          {shots.map((s, k) => (
            <img key={s} src={`${P}${s}.webp`} alt={k === 0 ? `${p.name} on a model, ${photoColour}` : ""} width={1122} height={1402} loading={k === 0 ? "eager" : "lazy"} decoding="async"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${k === i ? "opacity-100" : "opacity-0"}`} />
          ))}
        </Link>
        {shots.length > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"><ChevronLeft className="size-6" /></button>
            <button type="button" onClick={() => step(1)} aria-label="Next photo" className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"><ChevronRight className="size-6" /></button>
          </>
        )}
        {colour !== photoColour && <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px]">Photo shown in {photoColour}</span>}
      </div>

      <div role="radiogroup" aria-label={`${p.name} colour`} className="mt-3 flex gap-2">
        {colours.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={colour === c.id} aria-label={c.name} title={c.name} onClick={() => pick(c.id)}
            className={`grid size-7 place-items-center rounded-full ${colour === c.id ? "ring-1 ring-black ring-offset-2" : ""}`}>
            <span className="size-6 rounded-full border border-black/15" style={{ background: c.hex }} />
          </button>
        ))}
      </div>

      <Link href={href} className="mt-3 block">
        <p className="text-sm text-neutral-500">Unisex, {SIZES[0]}–{SIZES[SIZES.length - 1]}</p>
        <h2 className="mt-1 text-lg leading-snug group-hover:underline">{p.name}</h2>
        <p className="mt-1 text-xl font-bold">{sgd(p.price)}</p>
        <p className="mt-1 text-sm text-neutral-500">{p.blurb} Your name or design on the back.</p>
      </Link>
    </li>
  );
}

export function Catalog() {
  const products = enabledProducts();
  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-24 pt-6 text-black md:px-8 [font-family:var(--font-archivo),'Helvetica_Neue',Arial,sans-serif]">
      <nav aria-label="Breadcrumb" className="text-xs text-neutral-500"><a href="/gui" className="hover:underline">Home</a> / <span className="text-black">Merch</span></nav>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
        <div><p className="font-mono text-xs font-bold uppercase tracking-[.14em] text-uv">GIIS Robotics Club · merch 2026–27</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Club merch</h1></div>
        <p className="text-sm text-neutral-600">Results: {products.length} items · made to order in {merch.leadTime}</p>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-4 lg:grid-cols-3">
        {products.map((p) => <Card key={p.id} p={p} />)}
      </ul>
      <AskRc className="mt-14 max-w-2xl" />
    </div>
  );
}
