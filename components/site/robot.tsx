"use client";

import { useEffect, useRef, useState } from "react";
import { Click } from "@/components/unlumen-ui/primitives/effects/click";
import { ScrambleText } from "@/components/unlumen-ui/scramble-text";

// The homepage robot, drawn as an exploded-view technical drawing. The motto drives it:
// Build assembles it, Break blows it apart, Obsess inspects it, Repeat does both forever.
// Its eyes follow the pointer. Every part moves with a CSS transition, so a click mid-move
// just retargets instead of restarting.

export type Mode = "build" | "break" | "obsess" | "repeat";
export const VERBS: { mode: Mode; word: string }[] = [
  { mode: "build", word: "Build." },
  { mode: "break", word: "Break." },
  { mode: "obsess", word: "Obsess." },
  { mode: "repeat", word: "Repeat." },
];

type Part = { id: string; off: [number, number, number]; label?: string; at?: [number, number]; side?: "l" | "r" };
// off = exploded offset [dx, dy, rotate°]; at = where the part sits when assembled (for its label)
const PARTS: Record<string, Part> = {
  antenna: { id: "antenna", off: [-30, -78, -24], label: "Antenna. Mostly for looks.", at: [320, 84], side: "r" },
  head: { id: "head", off: [0, -62, -7], label: "Head unit. The eyes follow you.", at: [420, 170], side: "r" },
  earL: { id: "earL", off: [-92, -46, -32] },
  earR: { id: "earR", off: [92, -40, 28] },
  neck: { id: "neck", off: [48, -14, 50] },
  torso: { id: "torso", off: [0, 4, 3], label: "Chassis. Cut, re-cut, re-cut again.", at: [410, 330], side: "r" },
  armL: { id: "armL", off: [-112, -18, -34], label: "Shoulder servo. Stalls at the worst moment.", at: [150, 330], side: "l" },
  armR: { id: "armR", off: [112, 14, 30] },
  battery: { id: "battery", off: [-36, 70, -14], label: "Battery. Charge it the night before.", at: [262, 466], side: "l" },
  base: { id: "base", off: [0, 76, 2], label: "Tracks. Will find every cable on the floor.", at: [440, 520], side: "r" },
  bolts: { id: "bolts", off: [-170, 120, 0], label: "Bolts. One is always left over.", at: [244, 438], side: "l" },
};
const BOLTS: { x: number; y: number; off: [number, number, number] }[] = [
  { x: 244, y: 316, off: [-150, -150, 140] },
  { x: 396, y: 316, off: [168, -120, 220] },
  { x: 244, y: 438, off: [-170, 120, -120] },
  { x: 396, y: 438, off: [160, 150, 80] },
];

const LABELLED = Object.values(PARTS).filter((p) => p.label);

function useStored(key: string) {
  const [n, setN] = useState(0);
  useEffect(() => { try { setN(+(localStorage.getItem(key) || 0)); } catch {} }, [key]);
  const bump = () => setN((v) => { const nv = v + 1; try { localStorage.setItem(key, String(nv)); } catch {} return nv; });
  return [n, bump] as const;
}

export function Robot({ mode, onBreak }: { mode: Mode; onBreak?: () => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const pupils = useRef<SVGGElement>(null);
  const [phase, setPhase] = useState(false); // repeat mode: false = built, true = broken
  const [blink, setBlink] = useState(false);
  const [reduce, setReduce] = useState(false);

  useEffect(() => { setReduce(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);

  // Repeat: build, break, build, break.
  useEffect(() => {
    if (mode !== "repeat") { setPhase(false); return; }
    setPhase(true);
    const t = setInterval(() => setPhase((p) => !p), 1700);
    return () => clearInterval(t);
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (mode === "repeat" && phase) onBreak?.(); }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Eyes follow the pointer (rAF-throttled), blink now and then.
  useEffect(() => {
    let raf = 0, x = 0, y = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const s = svg.current, p = pupils.current;
        if (!s || !p) return;
        const r = s.getBoundingClientRect();
        const cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.32;
        const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 300) * 7;
        p.style.transform = `translate(${(dx / d) * k}px, ${(dy / d) * k}px)`;
      });
    };
    addEventListener("pointermove", move, { passive: true });
    let bt: ReturnType<typeof setTimeout>;
    const loop = () => { bt = setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 140); loop(); }, 2600 + Math.random() * 2600); };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) loop();
    return () => { removeEventListener("pointermove", move); cancelAnimationFrame(raf); clearTimeout(bt); };
  }, []);

  const broken = mode === "break" || (mode === "repeat" && phase);
  const labels = broken || mode === "obsess";
  const ease = "cubic-bezier(0.23, 1, 0.32, 1)";
  const tr = (i: number) => (reduce ? "transform 1ms" : `transform ${broken ? 620 : 520}ms ${ease} ${broken ? i * 18 : (10 - i) * 22}ms`);
  const at = (p: Part, i: number) => ({
    transform: broken ? `translate(${p.off[0]}px, ${p.off[1]}px) rotate(${p.off[2]}deg)` : "none",
    transition: tr(i),
    transformBox: "fill-box" as const,
    transformOrigin: "center",
  });
  const ink = "var(--ink)", paper = "var(--paper)", uv = "var(--uv)";
  const S = { stroke: ink, strokeWidth: 4, strokeLinejoin: "round" as const };

  return (
    <svg ref={svg} viewBox="40 -10 560 650" className="block h-auto w-full overflow-visible" role="img" aria-label={broken ? "The club robot, blown apart into its parts" : mode === "obsess" ? "The club robot, with every part labelled" : "The club robot, assembled and looking at you"}>
      {/* assembly outline stays behind as a dashed ghost when it breaks */}
      <g style={{ opacity: broken ? 1 : 0, transition: "opacity 300ms ease" }} fill="none" stroke="var(--ink-3)" strokeWidth="1.5" strokeDasharray="5 6">
        <rect x="220" y="140" width="200" height="140" rx="18" />
        <rect x="230" y="302" width="180" height="150" rx="10" />
        <rect x="200" y="478" width="240" height="72" rx="36" />
      </g>

      <g className={broken || reduce ? "" : "robot-bob"}>
        {/* tracks */}
        <g style={at(PARTS.base, 0)}>
          <rect x="200" y="478" width="240" height="72" rx="36" fill={paper} {...S} />
          {[240, 293, 347, 400].map((x) => (
            <g key={x}><circle cx={x} cy="514" r="21" fill={paper} {...S} /><circle cx={x} cy="514" r="6" fill={ink} /></g>
          ))}
        </g>
        {/* battery */}
        <g style={at(PARTS.battery, 1)}>
          <rect x="262" y="452" width="116" height="28" fill="var(--uv-soft)" {...S} strokeWidth={3} />
          <text x="278" y="472" className="fill-ink font-mono text-[16px]" style={{ fontWeight: 700 }}>+</text>
          <text x="352" y="472" className="fill-ink font-mono text-[16px]" style={{ fontWeight: 700 }}>−</text>
        </g>
        {/* arms */}
        <g style={at(PARTS.armL, 2)}>
          <rect x="164" y="320" width="60" height="26" rx="13" fill={paper} {...S} />
          <rect x="156" y="320" width="28" height="104" rx="14" fill={paper} {...S} />
          <path d="M158 424 l-12 26 l10 6 M182 424 l12 26 l-10 6" fill="none" {...S} strokeLinecap="round" />
          <circle cx="224" cy="333" r="15" fill={uv} stroke={ink} strokeWidth="4" />
        </g>
        <g style={at(PARTS.armR, 3)}>
          <rect x="416" y="320" width="60" height="26" rx="13" fill={paper} {...S} />
          <rect x="456" y="320" width="28" height="104" rx="14" fill={paper} {...S} />
          <path d="M458 424 l-12 26 l10 6 M482 424 l12 26 l-10 6" fill="none" {...S} strokeLinecap="round" />
          <circle cx="416" cy="333" r="15" fill={uv} stroke={ink} strokeWidth="4" />
        </g>
        {/* torso */}
        <g style={at(PARTS.torso, 4)}>
          <rect x="230" y="302" width="180" height="150" rx="10" fill={paper} {...S} />
          <rect x="254" y="324" width="132" height="62" fill="var(--sheet)" stroke={ink} strokeWidth="2.5" />
          {Array.from({ length: 24 }).map((_, i) => (
            <circle key={i} cx={268 + (i % 8) * 15} cy={340 + Math.floor(i / 8) * 15} r="4.5" className="robot-led" style={{ animationDelay: `${(i * 137) % 1000}ms` }} fill={i % 3 === 0 ? uv : "rgb(21 18 29 / .12)"} />
          ))}
          <text x="256" y="428" className="fill-ink font-mono text-[18px]" style={{ fontWeight: 700 }}>RC-01</text>
          <circle cx="372" cy="420" r="16" fill={paper} stroke={ink} strokeWidth="3" />
          <path d="M372 420 l8 -9" stroke={uv} strokeWidth="3" strokeLinecap="round" />
        </g>
        {/* bolts */}
        {BOLTS.map((b, i) => (
          <g key={i} style={{ transform: broken ? `translate(${b.off[0]}px, ${b.off[1]}px) rotate(${b.off[2]}deg)` : "none", transition: tr(5 + i), transformBox: "fill-box", transformOrigin: "center" }}>
            <circle cx={b.x} cy={b.y} r="7" fill={paper} stroke={ink} strokeWidth="2.5" />
            <path d={`M${b.x - 4} ${b.y} h8 M${b.x} ${b.y - 4} v8`} stroke={ink} strokeWidth="2" />
          </g>
        ))}
        {/* neck */}
        <g style={at(PARTS.neck, 5)}>
          <rect x="298" y="278" width="44" height="26" fill={paper} {...S} />
          <path d="M298 287 h44 M298 295 h44" stroke={ink} strokeWidth="2" />
        </g>
        {/* ears */}
        <g style={at(PARTS.earL, 6)}><rect x="202" y="186" width="20" height="48" rx="6" fill={uv} {...S} /></g>
        <g style={at(PARTS.earR, 6)}><rect x="418" y="186" width="20" height="48" rx="6" fill={uv} {...S} /></g>
        {/* head */}
        <g style={at(PARTS.head, 7)}>
          <rect x="220" y="140" width="200" height="140" rx="18" fill={paper} {...S} />
          <rect x="240" y="160" width="160" height="100" rx="12" fill={ink} />
          {broken ? (
            <g stroke={paper} strokeWidth="6" strokeLinecap="round">
              <path d="M272 194 l22 22 M294 194 l-22 22" /><path d="M346 194 l22 22 M368 194 l-22 22" />
            </g>
          ) : (
            <g style={{ transform: `scaleY(${blink ? 0.08 : 1})`, transformBox: "fill-box", transformOrigin: "center", transition: "transform 90ms ease" }}>
              <circle cx="284" cy="206" r="20" fill={paper} />
              <circle cx="356" cy="206" r="20" fill={paper} />
              <g ref={pupils} style={{ transition: "transform 120ms ease-out" }}>
                <circle cx="284" cy="206" r="9" fill={uv} />
                <circle cx="356" cy="206" r="9" fill={uv} />
              </g>
              {/* Obsess: lids drop, eyes narrow */}
              <rect x="262" y="184" width="44" height="18" fill={ink} style={{ transform: mode === "obsess" ? "none" : "translateY(-20px)", opacity: mode === "obsess" ? 1 : 0, transition: "transform 200ms ease-out, opacity 200ms ease" }} />
              <rect x="334" y="184" width="44" height="18" fill={ink} style={{ transform: mode === "obsess" ? "none" : "translateY(-20px)", opacity: mode === "obsess" ? 1 : 0, transition: "transform 200ms ease-out, opacity 200ms ease" }} />
            </g>
          )}
          <path d={broken ? "M296 246 q24 -10 48 0" : mode === "obsess" ? "M300 244 h40" : "M296 238 q24 14 48 0"} fill="none" stroke={paper} strokeWidth="5" strokeLinecap="round" />
        </g>
        {/* antenna */}
        <g style={at(PARTS.antenna, 8)}>
          <path d="M320 140 V100" {...S} />
          <circle cx="320" cy="88" r="13" fill={uv} stroke={ink} strokeWidth="4" className="robot-ping" />
        </g>
      </g>

      {/* numbered balloons, like an assembly manual; the parts list sits under the drawing */}
      <g style={{ opacity: labels ? 1 : 0, transition: `opacity ${labels ? 300 : 120}ms ease ${labels ? 260 : 0}ms` }} aria-hidden="true">
        {LABELLED.map((p, i) => {
          const [x, y] = p.at!;
          const bx = p.side === "r" ? x + 46 : x - 46, by = y - 26;
          return (
            <g key={p.id} style={{ transform: broken ? `translate(${p.off[0]}px, ${p.off[1]}px)` : "none", transition: tr(i) }}>
              <circle cx={x} cy={y} r="4.5" fill={uv} />
              <path d={`M${x} ${y} L${bx} ${by}`} stroke={ink} strokeWidth="1.5" />
              <circle cx={bx} cy={by} r="17" fill={ink} />
              <text x={bx} y={by + 6} textAnchor="middle" className="fill-paper font-mono text-[17px]" style={{ fontWeight: 700 }}>{i + 1}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

// The motto as the robot's control panel, plus the robot itself.
export function RobotHero({ lead, actions }: { lead: React.ReactNode; actions: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("build");
  const [count, bump] = useStored("giis:broken");
  const panel = useRef<HTMLHeadingElement>(null);
  const pick = (m: Mode) => { setMode(m); if (m === "break") { bump(); window.dispatchEvent(new Event("giis:break")); } };

  return (
    <div className="grid items-center gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] [&>*]:min-w-0">
      <div>
        {/* sparks fly wherever a verb is pressed */}
        <Click scope={panel} variant="burst" color="#5b21f0" size={90} duration={520} />
        <h1 ref={panel} className="font-display text-[clamp(3rem,7.6vw,8.2rem)] font-black leading-[0.88] tracking-[-0.045em]">
          {VERBS.map((v, i) => (
            <span key={v.mode} className="rise block" style={{ ["--i" as string]: i }}>
              <span>
                <button
                  type="button"
                  onClick={() => pick(v.mode)}
                  aria-pressed={mode === v.mode}
                  className={`verb-btn ${mode === v.mode ? "is-on" : ""} ${v.mode === "break" ? "crack" : ""}`}
                  data-broken={v.mode === "break" && (mode === "break" || mode === "repeat") ? "" : undefined}
                >
                  {v.mode === "break" ? (<><span>{v.word}</span><span aria-hidden="true">{v.word}</span></>) : v.word}
                </button>
              </span>
            </span>
          ))}
        </h1>
        <p className="mt-5 flex items-center gap-3 text-sm text-ink-2">
          <span className="inline-block size-2 bg-uv robot-ping" aria-hidden="true" />
          Tap a verb. The robot does it.
          <span className="font-mono" aria-live="polite">{count > 0 ? `Broken ${count} ${count === 1 ? "time" : "times"} here.` : ""}</span>
        </p>
        <div className="mt-8 max-w-[34rem]">{lead}</div>
        <div className="mt-6 flex flex-wrap gap-3">{actions}</div>
      </div>
      <figure className="relative border border-ink circuit-grid">
        {["left-2 top-1", "right-2 top-1", "left-2 bottom-1", "right-2 bottom-1"].map((p) => (
          <span key={p} aria-hidden="true" className={`absolute ${p} font-mono text-sm text-ink-3`}>+</span>
        ))}
        <div className="px-[10%] pb-1 pt-4"><Robot mode={mode} onBreak={mode === "repeat" ? bump : undefined} /></div>
        <ol className="grid gap-x-6 gap-y-1.5 border-t border-ink px-4 py-3 text-sm sm:grid-cols-2" aria-label="Parts list">
          {LABELLED.map((p, i) => (
            <li key={p.id} className="flex gap-2.5">
              <span className={`grid size-5 shrink-0 place-items-center font-mono text-[11px] font-bold transition-colors ${mode === "build" ? "bg-rule text-ink" : "bg-ink text-paper"}`}>{i + 1}</span>
              <span className="text-ink-2">{p.label}</span>
            </li>
          ))}
        </ol>
        <figcaption className="flex flex-wrap justify-between gap-2 border-t border-ink px-4 py-3 text-sm text-ink-2">
          <span>Fig. 1. RC-01, the club robot. Exploded view on request.</span>
          <span className="font-mono"><ScrambleText key={mode} text={mode === "build" ? "status: assembled" : mode === "break" ? "status: in pieces" : mode === "obsess" ? "status: inspecting" : "status: looping"} scrambleSpeed={30} /></span>
        </figcaption>
      </figure>
    </div>
  );
}
