"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, X, Volume2, VolumeX } from "lucide-react";
import type { ReelPerson } from "@/lib/content";
import { ReelIntro } from "@/components/site/reel-intro";

export type { ReelPerson };

// Opens someone's intro reel. Pass a slug ("prahaaladh-v") or, for the terminal, an index.
export function openReel(who: number | string) {
  window.dispatchEvent(new CustomEvent("giis:reel", { detail: who }));
}

export function ReelButton({ who, className, children, ariaLabel }: { who: number | string; className?: string; children: React.ReactNode; ariaLabel?: string }) {
  return (
    <button type="button" className={className} aria-label={ariaLabel} onClick={() => openReel(who)}>
      {children}
    </button>
  );
}

const ease = [0.23, 1, 0.32, 1] as const;
const pad = (n: number) => String(n).padStart(2, "0");

// Stand-in for members whose photo is still in the workshop.
export function NoPhoto({ name, className = "" }: { name: string; className?: string }) {
  return (
    <div className={`circuit-grid grid place-items-center ${className}`} role="img" aria-label={`${name}: photo coming soon`}>
      <svg viewBox="0 0 100 92" className="w-2/5 max-w-[160px]" aria-hidden="true">
        <path d="M50 16 V6" stroke="var(--ink)" strokeWidth="3.5" />
        <circle cx="50" cy="6" r="5.5" fill="var(--uv)" stroke="var(--ink)" strokeWidth="2.5" />
        <rect x="17" y="15" width="66" height="47" rx="9" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3.5" strokeDasharray="6 5" />
        <text x="50" y="45" textAnchor="middle" className="fill-ink font-display text-[22px]" style={{ fontWeight: 900 }}>?</text>
        <rect x="29" y="66" width="42" height="24" rx="4" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3.5" strokeDasharray="6 5" />
      </svg>
    </div>
  );
}

export function Reel({ people }: { people: ReelPerson[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const [muted, setMuted] = useState(true);
  const [intro, setIntro] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const current = useRef<number | null>(null);

  const show = useCallback((who: number | string, d = 1) => {
    const i = typeof who === "number" ? who : people.findIndex((p) => p.slug === who);
    if (!people[i]) return;
    if (current.current === null) lastFocus.current = document.activeElement as HTMLElement;
    current.current = i;
    setDir(d);
    setIndex(i);
    setIntro(!people[i].video && !matchMedia("(prefers-reduced-motion: reduce)").matches);
    document.documentElement.style.overflow = "hidden";
    history.replaceState(null, "", `#reel-${people[i].slug}`);
  }, [people]);

  const close = useCallback(() => {
    current.current = null;
    setIndex(null);
    document.documentElement.style.overflow = "";
    history.replaceState(null, "", location.pathname + location.search);
    lastFocus.current?.focus({ preventScroll: true });
  }, []);

  const step = useCallback((d: number) => {
    if (current.current === null) return;
    show((current.current + d + people.length) % people.length, d);
  }, [people.length, show]);

  useEffect(() => {
    const onReel = (e: Event) => show((e as CustomEvent<number | string>).detail);
    addEventListener("giis:reel", onReel);
    const m = location.hash.match(/^#reel-(.+)$/);
    if (m) show(/^\d+$/.test(m[1]) ? +m[1] : m[1]);
    return () => removeEventListener("giis:reel", onReel);
  }, [show]);

  useEffect(() => {
    if (index === null) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { close(); return; }
      if (e.key === "ArrowRight") { step(1); return; }
      if (e.key === "ArrowLeft") { step(-1); return; }
      if (e.key !== "Tab" || !root.current) return;
      const f = [...root.current.querySelectorAll<HTMLElement>("button, a[href], video[controls]")];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [index, close, step]);

  const m = index === null ? null : people[index];

  return (
    <AnimatePresence>
      {m && (
        <motion.div
          ref={root}
          role="dialog"
          aria-modal="true"
          aria-label={`Intro reel: ${m.name}`}
          className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-paper"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* top bar: where you are in the crew, flick through, close */}
          <div className="flex items-center gap-3 border-b border-ink px-[clamp(16px,3vw,40px)] py-3">
            <p className="font-mono text-sm">Intro reel <span className="text-ink-2">{pad(m.no)} / {pad(people.length)}</span></p>
            <div className="ml-auto flex items-center gap-2">
              <button type="button" onClick={() => step(-1)} className="press grid size-11 place-items-center border border-ink hover:bg-ink hover:text-paper" aria-label="Previous person"><ArrowLeft className="size-4" /></button>
              <button type="button" onClick={() => step(1)} className="press grid size-11 place-items-center border border-ink hover:bg-ink hover:text-paper" aria-label="Next person"><ArrowRight className="size-4" /></button>
              <button ref={closeRef} type="button" onClick={close} className="press inline-flex h-11 items-center gap-2 bg-ink px-4 text-sm font-medium text-paper hover:bg-uv"><X className="size-4" /> Close</button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 flex-col">
          {intro && <ReelIntro key={`intro-${m.slug}`} m={m} total={people.length} onDone={() => setIntro(false)} />}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={m.slug}
              className="grid min-h-0 flex-1 overflow-y-auto overscroll-contain md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:overflow-hidden"
              initial={{ opacity: 0, x: 40 * dir }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 * dir }}
              transition={{ duration: 0.26, ease }}
            >
              {/* the picture: video when the reel exists, else the portrait */}
              <motion.div className="relative h-[52svh] shrink-0 overflow-hidden border-b border-ink bg-ink md:h-full md:border-b-0 md:border-r" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 0.7, ease }}>
                {m.video ? (
                  <>
                    <video key={m.video} src={m.video} poster={m.photo || undefined} autoPlay muted={muted} loop playsInline controls className="size-full object-cover" />
                    <button type="button" onClick={() => setMuted((v) => !v)} className="press absolute left-4 top-4 inline-flex h-10 items-center gap-2 bg-paper px-3 text-sm font-medium" aria-pressed={!muted}>
                      {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />} {muted ? "Sound off" : "Sound on"}
                    </button>
                  </>
                ) : m.photo ? (
                  <img src={m.photo} alt={`Portrait of ${m.name}`} className="size-full object-cover object-[center_28%]" />
                ) : (
                  <NoPhoto name={m.name} className="size-full bg-paper" />
                )}
                <p aria-hidden="true" className="pointer-events-none absolute bottom-3 right-4 font-display text-[clamp(4rem,12vw,10rem)] font-black leading-none tracking-[-0.05em] text-paper [-webkit-text-stroke:2px_var(--ink)] [paint-order:stroke_fill]">{pad(m.no)}</p>
              </motion.div>

              {/* the card */}
              <div className="flex flex-col gap-6 p-[clamp(20px,4vw,56px)] md:overflow-y-auto">
                {[
                  <div key="tag" className="flex flex-wrap items-center gap-2">
                    <span className="tag">{m.dept === "Core" ? "The Core" : m.dept}</span>
                    {m.dept !== "Core" && <span className="text-sm text-ink-2">{m.deptName}{m.head ? ", head of department" : ""}</span>}
                  </div>,
                  <h2 key="n" className="font-display text-[clamp(2.6rem,6vw,5.8rem)] font-black leading-[0.9] tracking-[-0.045em]">{m.name}</h2>,
                  <p key="r" className="text-2xl text-ink-2">{m.role}</p>,
                ].map((el, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 + i * 0.07, ease }}>{el}</motion.div>
                ))}

                {m.bio && (
                  <motion.p
                    className="max-w-[60ch] text-[clamp(1.1rem,1.6vw,1.35rem)] leading-[1.55]"
                    initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.36, ease }}
                  >
                    {m.bio}
                  </motion.p>
                )}

                {!m.video && (
                  <motion.div className="mt-2 flex flex-wrap items-center gap-3" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.5, ease }}>
                    <button type="button" onClick={() => setIntro(true)} className="btn btn-uv">▶ Replay the intro reel</button>
                    <span className="text-sm text-ink-2">Use the arrows to meet the rest of the crew.</span>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
