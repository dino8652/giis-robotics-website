"use client";

import Link from "next/link";
import { AskRc } from "@/components/merch/ask-rc";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, LogIn, Brush, Pencil, Trash2, Lock, Type } from "lucide-react";
import { merch, SIZES, enabledColours, productById, colourById, sgd, usd, usdFor } from "@/lib/merch/config";
import { SG_PHONE } from "@/lib/merch/schema";
import { clearDraft } from "@/components/merch/draft";
import { validateName, normaliseName, inksFor, quote, designExtras } from "@/lib/merch/rules";
import { GarmentPreview, useOutline, preloadFonts, useTextShapes } from "@/components/merch/preview";
import { Studio, type UploadPreview } from "@/components/merch/studio";
import { Garment3D } from "@/components/merch/garment-3d";
import { GarmentModel3D } from "@/components/merch/model-3d";
import { MODELS } from "@/lib/merch/projection";

// The photoshoot (black hoodie). Shown for the hoodie, with a note when another colour is picked.
type Photo = { src: string; tag: string; alt: string; kind: "hoodie" | "tee" };
const PHOTOS: Record<"him" | "her", Photo[]> = {
  him: [
    { src: "/merch/photos/hoodie-black-front.webp", tag: "On model", alt: "A model wearing the black club hoodie, front, with the club logo on the left chest", kind: "hoodie" },
    { src: "/merch/photos/hoodie-black-design-area.webp", tag: "Your design goes here", alt: "The back of the black hoodie with a dashed 28 by 35 centimetre area marked for your name, drawing or image", kind: "hoodie" },
    { src: "/merch/photos/hoodie-black-back-art.webp", tag: "Your own art", alt: "A model looking over his shoulder, a full-colour robot drawing printed on the back of the hoodie", kind: "hoodie" },
    { src: "/merch/photos/hoodie-black-back.webp", tag: "Your name", alt: "The back of the black hoodie with a name printed in white capitals", kind: "hoodie" },
    { src: "/merch/photos/hoodie-black-three-quarter.webp", tag: "Relaxed fit", alt: "A model in the black hoodie, turned slightly, hand in the kangaroo pocket", kind: "hoodie" },
    { src: "/merch/photos/hoodie-black-logo-closeup.webp", tag: "Club logo, always included", alt: "Close-up of the printed club logo and drawstrings on the black hoodie", kind: "hoodie" },
    { src: "/merch/photos/hoodie-black-sitting.webp", tag: "Everyday", alt: "A model sitting on a grey block, wearing the black hoodie and white sneakers", kind: "hoodie" },
    { src: "/merch/photos/tee-black-front.webp", tag: "On model", alt: "A model wearing the black club tee, front, with the club logo on the left chest", kind: "tee" },
    { src: "/merch/photos/tee-black-back.webp", tag: "Your name", alt: "The back of the black tee with the name ARJUN printed in white capitals", kind: "tee" },
    { src: "/merch/photos/tee-black-walking.webp", tag: "Regular fit", alt: "A model walking toward the camera in the black tee, black chinos and white sneakers", kind: "tee" },
    { src: "/merch/photos/tee-black-logo-closeup.webp", tag: "Club logo, always included", alt: "Close-up of the printed club logo on the chest of the black tee", kind: "tee" },
  ],
  her: [
    { src: "/merch/photos/hoodie-grey-front.webp", tag: "On model", alt: "A model wearing the grey club hoodie, front, with the club logo on the left chest", kind: "hoodie" },
    { src: "/merch/photos/hoodie-grey-design-area.webp", tag: "Your design goes here", alt: "The back of the grey hoodie with a dashed 28 by 35 centimetre area marked for your name, drawing or image", kind: "hoodie" },
    { src: "/merch/photos/hoodie-grey-back-art.webp", tag: "Your own art", alt: "A model looking over her shoulder, a full-colour winged robot printed on the back of the grey hoodie", kind: "hoodie" },
    { src: "/merch/photos/hoodie-grey-back.webp", tag: "Your name", alt: "The back of the grey hoodie with the name ANANYA printed in white capitals", kind: "hoodie" },
    { src: "/merch/photos/hoodie-grey-three-quarter.webp", tag: "Relaxed fit", alt: "A model in the grey hoodie, tucking her hair behind her ear, hand in the pocket", kind: "hoodie" },
    { src: "/merch/photos/hoodie-grey-sitting.webp", tag: "Everyday", alt: "A model sitting on a concrete block in the grey hoodie, smiling", kind: "hoodie" },
    { src: "/merch/photos/tee-grey-front.webp", tag: "On model", alt: "A model wearing the grey club tee and light jeans, front, with the club logo on the left chest", kind: "tee" },
    { src: "/merch/photos/tee-grey-back.webp", tag: "Your name", alt: "A model looking over her shoulder, the name ANANYA printed in black capitals on the back of the grey tee", kind: "tee" },
    { src: "/merch/photos/tee-grey-sitting.webp", tag: "Everyday", alt: "A model sitting on a white block in the grey tee, smiling", kind: "tee" },
    { src: "/merch/photos/tee-grey-logo-closeup.webp", tag: "Club logo, always included", alt: "Close-up of the printed club logo on the chest of the grey tee", kind: "tee" },
  ],
};
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DEFAULT, load, save, saveUploads, type Draft, type Me } from "@/components/merch/draft";

// The shop, laid out like a clothing store's product page: a grid of flat garment shots on the left,
// a sticky panel on the right (product, colour, size, your design, quantity, buy).

// The saved design (shared with the checkout page).
type Slide = { k: string; tag: string; el: React.ReactNode; thumb: React.ReactNode; interactive?: boolean };

// One slide at a time, like a store's product carousel: swipe or scroll sideways, arrows, dots and a
// thumbnail strip. The 3D slide keeps drag-to-turn, so use the arrows or thumbnails to move past it.
function Gallery({ slides, extra }: { slides: Slide[]; extra?: React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => { const t = track.current; if (!t) return; const n = Math.max(0, Math.min(slides.length - 1, i)); t.scrollTo({ left: n * t.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  const onScroll = () => { const t = track.current; if (t) setAt(Math.round(t.scrollLeft / Math.max(1, t.clientWidth))); };
  useEffect(() => { if (at > slides.length - 1) go(slides.length - 1); }); // e.g. switching Him/Her changes the count
  const key = (e: React.KeyboardEvent) => { if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); } };
  return (
    <div onKeyDown={key}>
      <div className="relative">
        <div ref={track} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" tabIndex={0} aria-label={`Image ${at + 1} of ${slides.length}`}>
          {slides.map((s, i) => (
            <figure key={s.k} className="relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden bg-[#F4F4F4] md:aspect-[5/6]" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}: ${s.tag}`} aria-hidden={i !== at}>
              <div className="absolute inset-0 flex items-center justify-center">{s.el}</div>
              <figcaption className="pointer-events-none absolute left-3 top-3 rounded-sm bg-white/90 px-2 py-0.5 text-[11px] font-medium tracking-wide">{s.tag}</figcaption>
            </figure>
          ))}
        </div>
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous image" className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow-md transition-opacity hover:bg-white disabled:opacity-0"><ChevronDown className="size-5 rotate-90" aria-hidden="true" /></button>
        <button type="button" onClick={() => go(at + 1)} disabled={at === slides.length - 1} aria-label="Next image" className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 shadow-md transition-opacity hover:bg-white disabled:opacity-0"><ChevronDown className="size-5 -rotate-90" aria-hidden="true" /></button>
        <p className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[11px] text-white" aria-hidden="true">{at + 1} / {slides.length}</p>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]" role="tablist" aria-label="Choose an image">
          {slides.map((s, i) => (
            <button key={s.k} type="button" role="tab" aria-selected={i === at} aria-label={s.tag} onClick={() => go(i)} className={`relative h-16 w-[52px] shrink-0 overflow-hidden rounded-md bg-[#F4F4F4] ${i === at ? "ring-2 ring-black ring-offset-1" : "opacity-70 hover:opacity-100"}`}>{s.thumb}</button>
          ))}
        </div>
        {extra}
      </div>
    </div>
  );
}

function Step({ n, id, title, aside }: { n: number; id: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="flex items-center gap-2.5 text-base font-semibold"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-uv font-mono text-xs font-bold text-uv-ink" aria-hidden="true">{n}</span>{title}</h2>
      {aside}
    </div>
  );
}

function Accordion({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-neutral-200">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between text-base font-medium [&::-webkit-details-marker]:hidden">{title}<ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
      <div className="pb-5 text-sm leading-relaxed text-neutral-700">{children}</div>
    </details>
  );
}

export function Shop({ productId }: { productId?: string } = {}) {
  const router = useRouter();
  const [d, setD] = useState<Draft>(DEFAULT);
  const [uploads, setUploads] = useState<Record<string, UploadPreview>>({});
  const [model, setModel] = useState<"him" | "her">("him");
  const [me, setMe] = useState<Me | null>(null);
  const [chart, setChart] = useState(false);
  const [studio, setStudio] = useState<null | "start" | "select" | "text" | "image" | "shapes" | "draw" | "layers">(null);
  const [nameOn, setNameOn] = useState(true);
  const [mode, setMode] = useState<"name" | "design">("name");
  const [modelFailed, setModelFailed] = useState(false);
  const [details, setDetails] = useState(false);
  const buyRef = useRef<HTMLButtonElement>(null);
  const [buyVisible, setBuyVisible] = useState(true);
  useEffect(() => {
    const el = buyRef.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setBuyVisible(e.isIntersecting), { rootMargin: "0px 0px -60px 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  const [err, setErr] = useState("");
  const ready = useRef(false);

  useEffect(() => {
    preloadFonts();
    const saved = load();
    // Restored after mount so the server HTML and the first client render match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) { setD(saved.d); setUploads(saved.up); setNameOn(!!saved.d.name || saved.d.layers.length === 0); setMode(saved.d.layers.length ? "design" : "name"); }
    // The product page's own product (and a colour picked on the grid) win over the saved draft.
    const qc = new URLSearchParams(location.search).get("colour");
    if (productId || qc) setD((x) => ({ ...x, ...(productId ? { productId } : {}), ...(qc && colourById(qc)?.enabled ? { colourId: qc } : {}) }));
    fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()).then((j) => {
      const a = j.account;
      const m: Me = j.signedIn ? { signedIn: true, email: j.email, first: a?.firstName, last: a?.lastName, grade: a?.grade } : { signedIn: false };
      setMe(m);
      if (m.signedIn && !saved && m.first) setD((x) => ({ ...x, name: m.first! }));
      const qs = new URLSearchParams(location.search);
      if (m.signedIn && (saved?.resume || qs.has("resume") || qs.has("buy"))) setDetails(true);
    }).catch(() => setMe({ signedIn: false })).finally(() => { ready.current = true; });
  }, []);
  useEffect(() => { if (ready.current) save(d); }, [d]);
  const addUpload = (token: string, u: UploadPreview) => setUploads((all) => { const next = { ...all, [token]: u }; saveUploads(next); return next; });
  const texts = useTextShapes(d.layers);
  const assets = useMemo(() => ({ hrefs: Object.fromEntries(Object.entries(uploads).map(([k, v]) => [k, v.href])), texts }), [uploads, texts]);

  const product = productById(d.productId)!;
  const colour = colourById(d.colourId)!;
  const inks = inksFor(colour.hex);
  const ink = inks.find((i) => i.id === d.inkId) ?? inks[0];
  const hasArt = d.layers.length > 0;
  const nameText = mode === "name" || nameOn ? d.name : "";
  const shown = normaliseName(nameText, d.nameCase);
  const nameCheck = nameText.trim() ? validateName(nameText, d.nameCase) : hasArt ? { ok: true as const, name: "" } : { ok: false as const, error: "Add a name, or draw or upload a design." };
  const outline = useOutline(d.fontId, shown);
  const q = quote(d.productId, d.qty, false, designExtras(d.layers));
  const set = (p: Partial<Draft>) => setD((x) => {
    const n = { ...x, ...p };
    const ok = inksFor(colourById(n.colourId)!.hex);
    if (!ok.some((i) => i.id === n.inkId) && ok[0]) n.inkId = ok[0].id;
    return n;
  });
  const order: Draft = { ...d, name: nameText, inkId: ink?.id ?? d.inkId, layers: d.layers.filter((l) => l.t !== "text" || l.text.trim()) };

  // Buy now: sign in if needed, then a short details form here on the product page. Placing the order
  // sends the buyer straight to the club's HCB (Hack Club) page, filled in with the amount and reference.
  function buy() {
    setErr("");
    if (!nameCheck.ok) { setErr(nameCheck.error); document.getElementById("design")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    save(order);
    if (!me?.signedIn) { router.push(`/join?next=${encodeURIComponent(`/merch/${product.id}?buy=1`)}`); return; }
    setDetails(true);
  }

  const preview = (side: "front" | "back", label: string, extra = "") => (
    <GarmentPreview kind={product.kind} side={side} garment={colour.hex} ink={ink?.hex ?? "#fff"} name={outline} layers={d.layers} assets={assets} label={label} className={extra} />
  );
  const backLabel = `${product.name} in ${colour.name}, back: ${[shown && `“${shown}”`, hasArt ? "your design" : ""].filter(Boolean).join(" and ") || "blank"}.`;
  const photos = PHOTOS[model].filter((p) => p.kind === product.kind);
  const photoColour = model === "him" ? "black" : "grey";

  return (
    <div className="bg-white text-black [font-family:var(--font-archivo),'Helvetica_Neue',Arial,sans-serif]">
      <nav aria-label="Breadcrumb" className="mx-auto max-w-[1360px] px-4 pt-6 text-xs text-neutral-500 md:px-8"><a href="/gui" className="hover:underline">Home</a> / <Link href="/merch" className="hover:underline">Merch</Link> / <span className="text-black">{product.name}</span></nav>

      <div className="mx-auto grid max-w-[1360px] gap-8 px-4 pb-24 pt-4 md:px-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(360px,1fr)] lg:gap-12">
        {/* gallery: one scroller with the live 3D garment, the flat views and the photoshoot */}
        <section aria-label="Product images" aria-roledescription="carousel" className="lg:sticky lg:top-20 lg:self-start">
          <Gallery
            slides={[
              { k: "3d", tag: "3D · live · drag to turn", thumb: <span className="grid h-full place-items-center text-xs font-semibold">3D</span>, el: MODELS[product.kind].enabled && !modelFailed
                ? <GarmentModel3D key={product.kind} model={MODELS[product.kind]} garment={colour.hex} ink={ink?.hex ?? "#fff"} name={outline} layers={d.layers} assets={assets} onFail={() => setModelFailed(true)} className="absolute inset-0" label={`3D view of the ${product.name} in ${colour.name} with your design. Drag to turn it.`} />
                : <Garment3D kind={product.kind} garment={colour.hex} ink={ink?.hex ?? "#fff"} name={outline} layers={d.layers} assets={assets} className="absolute inset-0" label={`3D view of the ${product.name} in ${colour.name} with your design. Drag to turn it.`} />, interactive: true },
              { k: "front", tag: "Front", el: <div className="mx-auto h-full max-w-[86%] [&>div]:h-full">{preview("front", `${product.name} in ${colour.name}, front, with the club logo on the left chest.`)}</div>, thumb: preview("front", "") },
              { k: "back", tag: "Back · your design", el: <div className="mx-auto h-full max-w-[86%] [&>div]:h-full">{preview("back", backLabel)}</div>, thumb: preview("back", "") },
              ...photos.map((ph) => ({ k: ph.src, tag: ph.tag + (colour.id === photoColour ? "" : ` · shown in ${photoColour}`), el: <img src={ph.src} alt={ph.alt} width={1086} height={1448} loading="lazy" decoding="async" className="h-full w-full object-contain" />, thumb: <img src={ph.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> })),
            ]}
            extra={PHOTOS.him.some((p) => p.kind === product.kind) ? (
              <div role="radiogroup" aria-label="Photoshoot model" className="flex rounded-full border border-neutral-300 p-0.5 text-xs">
                {(["him", "her"] as const).map((m) => <button key={m} type="button" role="radio" aria-checked={model === m} onClick={() => setModel(m)} className={`h-7 rounded-full px-3 ${model === m ? "bg-black text-white" : ""}`}>{m === "him" ? "Him · black" : "Her · grey"}</button>)}
              </div>
            ) : null}
          />
        </section>

        {/* buy panel */}
        <section aria-label="Choose and buy">
          <p className="font-mono text-xs font-bold uppercase tracking-[.14em] text-uv">GIIS Robotics Club · made to order</p>
          <h1 className="mt-1 text-2xl font-medium leading-tight">{product.name}</h1>
          <p className="mt-1 text-sm text-neutral-600">{product.blurb} Club logo on the front, your design on the back.</p>
          <p className="mt-3 text-3xl font-bold tracking-tight">{sgd(q.unit)}</p>

          {/* 1. colour (the piece is chosen on the grid at /merch) */}
          <section className="mt-7" aria-labelledby="st1">
            <Step n={1} id="st1" title={`Pick your colour: ${colour.name}`} />
            <fieldset className="mt-3">
              <legend className="sr-only">Colour</legend>
              <div className="flex gap-3">
                {enabledColours().map((c) => (
                  <label key={c.id} title={c.name} className={`relative grid size-10 cursor-pointer place-items-center rounded-full has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${d.colourId === c.id ? "ring-2 ring-black ring-offset-2" : ""}`}>
                    <input type="radio" name="colour" className="sr-only" checked={d.colourId === c.id} onChange={() => set({ colourId: c.id })} aria-label={c.name} />
                    <span className="size-9 rounded-full border border-neutral-400" style={{ background: c.hex }} />
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          {/* 2. size */}
          <section className="mt-7" aria-labelledby="st2">
            <Step n={2} id="st2" title={`Pick your size: ${d.size}`} aside={<button type="button" onClick={() => setChart(true)} className="text-sm underline underline-offset-4">Size chart</button>} />
            <div className="mt-3 grid grid-cols-6 gap-2" role="radiogroup" aria-label="Size">
              {SIZES.map((s) => (
                <label key={s} className={`grid h-11 cursor-pointer place-items-center rounded-md border text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 ${d.size === s ? "border-2 border-black font-medium" : "border-neutral-300 hover:border-black"}`}>
                  <input type="radio" name="size" className="sr-only" checked={d.size === s} onChange={() => set({ size: s })} />{s}
                </label>
              ))}
            </div>
          </section>

          {/* 3. personalise: two clear paths */}
          <section id="design" className="mt-7 scroll-mt-24" aria-labelledby="st3">
            <Step n={3} id="st3" title="Make it yours" />
            <p className="mt-1 text-xs text-neutral-500">The club logo is always on the front. Choose what goes on the back.</p>
            <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="How to personalise">
              {([["name", "Just my name", "Type it, pick a style", Type], ["design", "Design it myself", "Text, images, shapes, drawing, sleeves", Brush]] as const).map(([m, t, sub, I]) => (
                <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left ${mode === m ? "border-2 border-black" : "border-neutral-300 hover:border-black"}`}>
                  <I className="size-5" aria-hidden="true" /><span className="text-sm font-medium">{t}</span><span className="text-xs text-neutral-500">{sub}</span>
                </button>
              ))}
            </div>

            {mode === "design" && (
              <div className="mt-3 rounded-lg bg-neutral-50 p-4">
                {hasArt ? (
                  <div className="flex items-center gap-3">
                    <div className="w-16 shrink-0 bg-white">{preview("back", "Your design on the back")}</div>
                    <div className="min-w-0 flex-1 text-sm"><p className="font-medium">Your design is ready</p><p className="text-xs text-neutral-500">{d.layers.length} {d.layers.length === 1 ? "item" : "items"}{designExtras(d.layers).sleeves ? ` · on ${designExtras(d.layers).sleeves} sleeve${designExtras(d.layers).sleeves > 1 ? "s" : ""} too` : ""}. Spin it in 3D at the top of the page.</p></div>
                    <button type="button" aria-label="Remove the whole design" onClick={() => { if (confirm("Remove your whole design?")) set({ layers: [] }); }} className="grid size-9 place-items-center rounded-full hover:bg-neutral-200"><Trash2 className="size-4" /></button>
                  </div>
                ) : <p className="text-sm">Open the studio to add text, upload an image, drop in a shape or draw. Start from a template if you like.</p>}
                <button type="button" onClick={() => setStudio(hasArt ? "select" : "start")} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-black text-sm font-medium text-white hover:bg-neutral-800"><Pencil className="size-4" aria-hidden="true" />{hasArt ? "Edit my design" : "Open the design studio"}</button>
                {merch.art.surcharge > 0 && <p className="mt-2 text-xs text-neutral-500">Own designs add {sgd(merch.art.surcharge)} per piece.</p>}
                <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={nameOn} onChange={(e) => setNameOn(e.target.checked)} className="size-4 accent-black" />Also put my name at the top of the back</label>
              </div>
            )}

            {(mode === "name" || nameOn) && (
              <div className={`mt-3 rounded-lg ${mode === "name" ? "bg-neutral-50 p-4" : "border border-neutral-200 p-4"}`}>
                <label htmlFor="merch-name" className="flex items-baseline justify-between text-sm font-medium">Your name<span className={`font-mono text-xs font-normal ${shown.length > merch.name.max ? "text-red-600" : "text-neutral-500"}`} aria-live="polite">{shown.length}/{merch.name.max}</span></label>
                <input id="merch-name" value={d.name} onChange={(e) => set({ name: e.target.value.slice(0, 24) })} maxLength={24} autoComplete="off" spellCheck={false} placeholder="YOUR NAME"
                  aria-invalid={!!d.name && !nameCheck.ok} aria-describedby="name-help" className="mt-2 h-12 w-full rounded-md border border-neutral-300 bg-white px-3 font-mono text-base outline-none focus:border-black" />
                <p id="name-help" className={`mt-1 text-xs ${d.name && !nameCheck.ok ? "text-red-600" : "text-neutral-500"}`}>{d.name && !nameCheck.ok ? nameCheck.error : `Up to ${merch.name.max} letters, numbers, spaces or hyphens.`}</p>
                <p className="mt-3 text-xs font-medium">Lettering</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {merch.fonts.map((f) => <button key={f.id} type="button" aria-pressed={d.fontId === f.id} onClick={() => set({ fontId: f.id })} className={`h-9 rounded-full border px-3 text-xs ${d.fontId === f.id ? "border-black bg-black text-white" : "border-neutral-300 bg-white hover:border-black"}`}>{f.name}</button>)}
                  <label className="ml-auto inline-flex items-center gap-1.5 text-xs"><input type="checkbox" checked={d.nameCase === "upper"} onChange={(e) => set({ nameCase: e.target.checked ? "upper" : "as-typed" })} className="accent-black" />ALL CAPS</label>
                </div>
                <p className="mt-3 text-xs font-medium">Colour <span className="font-normal text-neutral-500">· {ink?.name}</span></p>
                <div className="mt-1.5 flex gap-2">
                  {merch.inks.map((i) => { const ok = inks.some((x) => x.id === i.id); return <button key={i.id} type="button" disabled={!ok} title={ok ? i.name : `${i.name} won’t show on ${colour.name.toLowerCase()}`} aria-label={`Name colour ${i.name}${ok ? "" : ", not available on this colour"}`} aria-pressed={ink?.id === i.id} onClick={() => set({ inkId: i.id })} className={`size-8 rounded-full border border-neutral-400 disabled:opacity-25 ${ink?.id === i.id ? "ring-2 ring-black ring-offset-2" : ""}`} style={{ background: i.hex }} />; })}
                </div>
              </div>
            )}
          </section>

          {/* 4. buy */}
          <section className="mt-7" aria-labelledby="st4">
            <Step n={4} id="st4" title="Buy" />
            <div className="mt-3 flex items-end gap-3">
              <label className="text-sm"><span className="font-medium">Quantity</span>
                <select value={d.qty} onChange={(e) => set({ qty: Number(e.target.value) })} className="mt-2 block h-12 w-24 rounded-md border border-neutral-300 bg-white px-3 text-base">
                  {Array.from({ length: merch.qty.max - merch.qty.min + 1 }, (_, i) => i + merch.qty.min).map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <div className="ml-auto text-right"><p className="text-xs text-neutral-500">Total</p><p className="text-xl font-bold" aria-live="polite">{sgd(q.total)}</p></div>
            </div>
            <button ref={buyRef} type="button" onClick={buy} disabled={!me} className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-black text-base font-medium text-white hover:bg-uv transition-colors hover:bg-neutral-800 disabled:opacity-60">
              {!me ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : !me.signedIn && <LogIn className="size-4" aria-hidden="true" />}
              {me && !me.signedIn ? "Sign in to buy" : "Buy now"}
            </button>
          </section>
          <p role="alert" className="mt-2 min-h-5 text-sm text-red-600">{err}</p>
          <p className="flex items-center gap-1.5 text-xs text-neutral-500"><Lock className="size-3.5" aria-hidden="true" />Secure payment with Stripe. Made to order in {merch.leadTime}.</p>

          <div className="mt-6 border-t border-neutral-200">
            <Accordion title="Description">{product.blurb} The GIIS Robotics Club logo is printed {merch.print.front.widthCm} cm wide on the left chest of every piece. The back is yours: a name, your own drawing or an uploaded image, printed in full colour up to {merch.print.area.widthCm} × {merch.print.area.heightCm} cm.</Accordion>
            <Accordion title="Your artwork">Add text, shapes, drawings or your own images on the back and both sleeves in the design studio. Uploads can be PNG or JPG (a transparent PNG looks best). Big images print sharpest: aim for at least {merch.art.goodWidthPx} px wide. Please only use art you made or have the right to use; the crew checks every design before it’s printed and may contact you if something can’t be printed.</Accordion>
            <Accordion title="Pickup and timing">Printed by {merch.printer} in {merch.leadTime} after payment, then ready to collect at {merch.fulfilment.pickupLocation}. We email you when it’s ready.</Accordion>
            <Accordion title="Returns">Each piece is made just for you, so there are no refunds once it has gone to the printer. {merch.gstNote}</Accordion>
          </div>
          <AskRc className="mt-6" />
        </section>
      </div>

      {/* phones: the price and the buy button stay in reach (above the site's bottom dock) */}
      {!buyVisible && !studio && (
        <div className="fixed inset-x-3 bottom-[84px] z-40 flex items-center gap-3 rounded-full border border-neutral-200 bg-white/95 py-2 pl-5 pr-2 shadow-lg backdrop-blur lg:hidden">
          <div className="min-w-0 flex-1 text-sm"><p className="truncate font-medium">{product.short} · {colour.name} · {d.size}</p><p className="font-bold">{sgd(q.total)}</p></div>
          <button type="button" onClick={buy} className="h-11 rounded-full bg-black px-5 text-sm font-medium text-white">{me && !me.signedIn ? "Sign in to buy" : "Buy now"}</button>
        </div>
      )}

      <Studio open={!!studio} startTool={studio ?? undefined} onClose={() => setStudio(null)} kind={product.kind} garment={colour.hex} ink={ink?.hex ?? "#fff"} name={mode === "name" || nameOn ? outline : null} layers={d.layers} setLayers={(l) => set({ layers: l })} uploads={uploads} addUpload={addUpload} />


      <BuyDetails open={details} onClose={() => setDetails(false)} me={me} order={order} total={q.total} summary={`${d.qty} × ${product.name} · ${colour.name} · ${d.size}`} />

      <Dialog open={chart} onOpenChange={setChart}>
        <DialogContent className="max-w-lg bg-white text-black">
          <DialogHeader>
            <DialogTitle>Size chart: {product.kind === "hoodie" ? "hoodie" : "tees"}</DialogTitle>
            <DialogDescription>Garment measured flat, in centimetres. Between sizes? Go up one.</DialogDescription>
          </DialogHeader>
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-black"><th className="py-2 font-semibold">Size</th><th className="py-2 font-semibold">Chest (pit to pit)</th><th className="py-2 font-semibold">Length</th></tr></thead>
            <tbody>{SIZES.map((s) => { const [c, l] = merch.sizeChart[product.kind][s]; return <tr key={s} className={`border-b border-neutral-200 ${s === d.size ? "bg-neutral-100 font-medium" : ""}`}><td className="py-2">{s}</td><td className="py-2 font-mono">{c}</td><td className="py-2 font-mono">{l}</td></tr>; })}</tbody>
          </table>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BuyDetails({ open, onClose, me, order, total, summary }: { open: boolean; onClose: () => void; me: Me | null; order: Draft; total: number; summary: string }) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [grade, setGrade] = useState("");
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!open || !me?.signedIn) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFullName((v) => v || [me.first, me.last].filter(Boolean).join(" "));
    setGrade((v) => v || (me.grade ? `Grade ${me.grade}` : ""));
  }, [open, me]);
  const phoneOk = SG_PHONE.test(phone.trim());

  async function go(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (fullName.trim().length < 2) return setErr("Add your full name.");
    if (!phoneOk) return setErr("Use a Singapore mobile number, like 9123 4567.");
    if (!grade.trim()) return setErr("Add your class or grade.");
    if (!terms) return setErr("Tick the box to agree to the terms.");
    setBusy(true);
    try {
      const c = colourById(order.colourId)!;
      const ink = inksFor(c.hex).find((i) => i.id === order.inkId) ?? inksFor(c.hex)[0];
      const design = { ...order, inkId: ink?.id ?? order.inkId, layers: order.layers.filter((l) => l.t !== "text" || l.text.trim()) };
      const r = await fetch("/api/merch/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ design, customer: { fullName, phone, grade }, fulfilment: "pickup", terms }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok || !j.payUrl) { setErr(j.error || "Something went wrong. Try again."); setBusy(false); return; }
      clearDraft();
      location.assign(j.payUrl);
    } catch { setErr("No connection. Check your internet and try again."); setBusy(false); }
  }

  const field = "mt-1.5 h-11 w-full rounded-md border border-neutral-300 px-3 text-base font-normal outline-none focus:border-black";
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DialogContent className="max-w-md bg-white text-black">
        <DialogHeader>
          <DialogTitle>Almost done</DialogTitle>
          <DialogDescription>{summary} · {sgd(total)}. Next you pay {usd(usdFor(total))} by card on the club’s Hack Club (HCB) page.</DialogDescription>
        </DialogHeader>
        <form onSubmit={go} noValidate className="flex flex-col gap-3">
          <label className="text-sm font-medium">Full name<input className={field} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium">Mobile number<input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="9123 4567" aria-invalid={!!phone && !phoneOk} /></label>
            <label className="text-sm font-medium">Class or grade<input className={field} value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Grade 9" /></label>
          </div>
          <p className="text-xs text-neutral-600">Collect at school, free: {merch.fulfilment.pickupLocation}. Ready in {merch.leadTime} after payment.</p>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-black" />
            <span>Made to order: <b>no refunds once it goes to the printer</b>. Any artwork is mine or I can use it, and the crew may decline a design that can’t be printed.</span>
          </label>
          <p role="alert" className="min-h-5 text-sm text-red-600">{err}</p>
          <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-black text-base font-medium text-white hover:bg-uv disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}Continue to payment
          </button>
          <p className="text-center text-xs text-neutral-500">You’ll go to hcb.hackclub.com, already filled in with your order. Keep the order number in the message.</p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
