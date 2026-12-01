"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ReelPerson } from "@/lib/content";
import { Logo } from "@/components/site/logo";

// A generated intro reel, played live in the browser instead of a video file:
// title card → number slam → portrait with role → the name → the bio, sentence by sentence → motto.
// The photo sits in its own panel and nothing is ever drawn over a face.

const ease = [0.23, 1, 0.32, 1] as const;
const pad = (n: number) => String(n).padStart(2, "0");

export function ReelIntro({ m, total, onDone }: { m: ReelPerson; total: number; onDone: () => void }) {
  const lines = useMemo(() => (m.bio || "").split(/(?<=[.!?])\s+(?=[A-Z“"(])/).filter(Boolean).slice(0, 6), [m.bio]);
  // beats: 0 title, 1 number, 2 role, 3 name, 4.. bio lines, last motto
  const beats = useMemo(() => [1300, 1100, 1700, 1900, ...lines.map((l) => Math.min(5200, Math.max(2300, l.length * 52))), 2200], [lines]);
  const [beat, setBeat] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (beat >= beats.length) { onDone(); return; }
    const t = setTimeout(() => setBeat((b) => b + 1), beats[beat]);
    return () => clearTimeout(t);
  }, [beat, beats, paused, onDone]);

  const line = beat >= 4 && beat < 4 + lines.length ? lines[beat - 4] : null;
  const motto = beat === beats.length - 1;
  const progress = Math.min(1, beats.slice(0, beat).reduce((a, b) => a + b, 0) / beats.reduce((a, b) => a + b, 0));

  return (
    <div className="reel-intro absolute inset-0 z-20 grid bg-ink text-paper md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" onClick={() => setPaused((p) => !p)}>
      {/* portrait panel: slow push-in, appears on the role beat */}
      <div className="relative h-[46svh] overflow-hidden md:h-full">
        <AnimatePresence>
          {beat >= 2 && (
            <motion.div key="photo" className="absolute inset-0" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 0.8, ease }}>
              {m.photo
                ? <motion.img src={m.photo} alt={`Portrait of ${m.name}`} className="size-full object-cover object-[center_28%]" initial={{ scale: 1.18 }} animate={{ scale: 1.02 }} transition={{ duration: 14, ease: "linear" }} />
                : <div className="grid size-full place-items-center font-display text-[10rem] font-black text-paper/20">?</div>}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="reel-scan pointer-events-none absolute inset-0" aria-hidden="true" />
      </div>

      {/* text panel */}
      <div className="relative flex flex-col justify-center gap-4 overflow-hidden p-[clamp(20px,4vw,56px)]">
        <AnimatePresence mode="wait">
          {beat === 0 && (
            <motion.div key="title" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="font-mono text-sm tracking-[0.2em] text-paper/70">
              GIIS ROBOTICS · INTRO REEL · {pad(m.no)}/{pad(total)}
            </motion.div>
          )}
          {beat === 1 && (
            <motion.p key="num" className="font-display text-[clamp(8rem,22vw,18rem)] font-black leading-none tracking-[-0.06em] text-uv" initial={{ scale: 1.6, opacity: 0, filter: "blur(8px)" }} animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.45, ease }}>
              {pad(m.no)}
            </motion.p>
          )}
          {beat === 2 && (
            <motion.div key="role" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4, ease }}>
              <p className="font-mono text-sm text-uv">{m.dept === "Core" ? "THE CORE" : `${m.dept} · ${m.deptName.toUpperCase()}`}</p>
              <p className="mt-2 font-display text-[clamp(2rem,4vw,3.6rem)] font-black leading-none tracking-[-0.03em]">{m.role}</p>
            </motion.div>
          )}
          {beat === 3 && (
            <motion.h3 key="name" className="font-display text-[clamp(3rem,7vw,7rem)] font-black leading-[0.88] tracking-[-0.05em]" initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease }}>
              {m.name}
            </motion.h3>
          )}
          {line && (
            <motion.p key={`l${beat}`} className="max-w-[34ch] font-display text-[clamp(1.4rem,2.6vw,2.4rem)] font-black leading-[1.15] tracking-[-0.02em]" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.45, ease }}>
              {line}
            </motion.p>
          )}
          {motto && (
            <motion.div key="motto" className="flex items-center gap-5" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease }} style={{ ["--ink" as string]: "#eceef1", ["--paper" as string]: "#15121d" }}>
              <Logo className="size-20 shrink-0" label={null} />
              <p className="font-display text-[clamp(1.6rem,3vw,2.8rem)] font-black leading-[0.95] tracking-[-0.03em]">Build. Break.<br />Obsess. Repeat.</p>
            </motion.div>
          )}
        </AnimatePresence>
        {beat >= 3 && !motto && <p className="absolute bottom-6 left-[clamp(20px,4vw,56px)] font-mono text-xs text-paper/50">{m.name} · {m.role}</p>}
      </div>

      {/* controls + progress */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-3 p-3">
        <div className="h-[3px] flex-1 bg-paper/15"><div className="h-full bg-uv transition-[width] duration-700 ease-linear" style={{ width: `${progress * 100}%` }} /></div>
        <span className="font-mono text-xs text-paper/60">{paused ? "paused · click to play" : "click to pause"}</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); onDone(); }} className="press bg-paper px-3 py-1.5 text-sm font-semibold text-ink">Skip</button>
      </div>
    </div>
  );
}
