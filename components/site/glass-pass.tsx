"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import QRCode from "qrcode";
import { Lock, Bot, Plane, Cpu, Zap, Rocket, Wrench, Flame, Star } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { site } from "@/lib/site";

// The Club Pass: a black titanium card under a sheet of smoked glass. It tilts toward the pointer
// and a silver light band follows it. Crew passes carry gold foil. The QR opens /pass/<token>,
// and the AUTH code lets crew confirm a pass by eye when the QR won't scan.
export type PassProps = {
  name: string; tier?: "member" | "crew"; roleLine?: string; passId?: string; token?: string | null;
  since?: string; side?: string; live?: boolean; className?: string;
  cardNo?: string; auth?: string; validThru?: string; bare?: boolean;
  finish?: string; emblem?: string;
};

// What a member can pick. Crew passes keep their gold foil and border whatever finish they choose.
export const FINISH_OPTIONS = [
  { id: "titanium", label: "Titanium", swatch: "linear-gradient(140deg,#4a4a54,#0d0d11)" },
  { id: "midnight", label: "Midnight", swatch: "linear-gradient(140deg,#2a56a8,#070f26)" },
  { id: "ultraviolet", label: "Ultraviolet", swatch: "linear-gradient(140deg,#7a43ff,#12063a)" },
  { id: "ember", label: "Ember", swatch: "linear-gradient(140deg,#b0401f,#1c0804)" },
  { id: "forest", label: "Forest", swatch: "linear-gradient(140deg,#2a8062,#06150f)" },
  { id: "rose", label: "Rose", swatch: "linear-gradient(140deg,#b8417f,#1f0715)" },
] as const;
export const EMBLEM_OPTIONS = [
  { id: "bot", label: "Robot", Icon: Bot },
  { id: "plane", label: "Glider", Icon: Plane },
  { id: "chip", label: "Chip", Icon: Cpu },
  { id: "bolt", label: "Spark", Icon: Zap },
  { id: "rocket", label: "Rocket", Icon: Rocket },
  { id: "wrench", label: "Wrench", Icon: Wrench },
  { id: "flame", label: "Flame", Icon: Flame },
  { id: "star", label: "Star", Icon: Star },
] as const;

function useQr(token?: string | null) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    if (!token) { setSvg(null); return; }
    QRCode.toString(`${location.origin}/pass/${token}`, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0d0d10", light: "#0000" } }).then(setSvg).catch(() => setSvg(null));
  }, [token]);
  return svg;
}

export function GlassPass({ name, tier = "member", roleLine, passId, token, since, live, className = "", cardNo, auth, validThru = "08/27", bare = false, finish = "titanium", emblem = "bot" }: PassProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 150, damping: 20 }), sy = useSpring(py, { stiffness: 150, damping: 20 });
  const rotY = useTransform(sx, [0, 1], [-10, 10]), rotX = useTransform(sy, [0, 1], [8, -8]);
  const light = useTransform([sx, sy], ([x, y]: number[]) => `radial-gradient(60% 80% at ${x * 100}% ${y * 100}%, rgb(255 255 255 / .16), transparent 60%)`);
  const band = useTransform(sx, (v) => `${v * 140 - 20}% 50%`);
  const qr = useQr(token);
  const crew = tier === "crew";
  const foil = crew ? "pass-gold" : "pass-silver";
  const Emblem = (EMBLEM_OPTIONS.find((e) => e.id === emblem) || EMBLEM_OPTIONS[0]).Icon;

  const move = (e: React.PointerEvent) => {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height);
  };
  const leave = () => { px.set(0.5); py.set(0.5); };
  const number = cardNo || "2026 •••• •••• ••••";

  return (
    <div className={`${bare ? "" : "pass-stage overflow-hidden rounded-[28px] p-[clamp(18px,4vw,44px)]"} relative isolate grid place-items-center ${className}`}>
      {!bare && <div className="pass-spot" aria-hidden="true" />}
      <div style={{ perspective: 1200 }} className="w-full max-w-[460px]">
        <motion.div
          ref={ref}
          onPointerMove={move}
          onPointerLeave={leave}
          style={{ rotateX: reduce ? 0 : rotX, rotateY: reduce ? 0 : rotY, transformStyle: "preserve-3d" }}
          data-finish={finish}
          className={`pass-card relative aspect-[1.586] w-full overflow-hidden rounded-[20px] ${crew ? "pass-card-crew" : ""}`}
          role="img"
          aria-label={`GIIS Robotics Club Pass, ${site.sponsor.lineLower}, for ${name || "you"}, ${crew ? "crew" : "member"}${passId ? `, ${passId}` : ""}${cardNo ? `, card ${cardNo}` : ""}${auth ? `, auth code ${auth}` : ""}`}
        >
          <div className="pass-brushed absolute inset-0" aria-hidden="true" />
          <div className="pass-glass absolute inset-0" aria-hidden="true" />
          <motion.div className="pass-band absolute inset-0" style={{ backgroundPosition: band }} aria-hidden="true" />
          <motion.div className="absolute inset-0" style={{ background: light }} aria-hidden="true" />

          <div className="relative grid h-full grid-rows-[auto_1fr_auto_auto] p-[6%] text-[clamp(9px,2.3vw,12px)]" style={{ transform: "translateZ(28px)" }}>
            {/* brand and tier */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-[.7em]">
                <span className="pass-mark grid size-[2.5em] place-items-center rounded-[.7em]"><Logo className="size-[1.75em]" label={null} /></span>
                <div className="leading-[1.15]">
                  <p className={`${foil} font-display text-[1.25em] font-black tracking-[.02em]`}>GIIS ROBOTICS</p>
                  <p className="font-mono text-[.72em] tracking-[.28em] text-white/45">CLUB PASS · 2026–27</p>
                  <p className="mt-[.45em] flex items-center gap-[.7em] font-mono text-[.58em] tracking-[.2em] text-white/45">
                    <img src="/assets/brand/hcb-light.svg" alt="" aria-hidden="true" className="size-[2.2em] shrink-0" />
                    {site.sponsor.line.toUpperCase()}
                  </p>
                </div>
              </div>
              <p className={`${foil} font-mono text-[.85em] font-bold tracking-[.32em]`}>{crew ? "CREW" : "MEMBER"}</p>
            </div>

            {/* chip and QR */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-1 items-center gap-[1.4em]">
              <svg viewBox="0 0 46 34" className="w-[14%] min-w-8 drop-shadow-[0_2px_6px_rgb(0_0_0/.5)]" aria-hidden="true">
                <rect x="1" y="1" width="44" height="32" rx="6" fill={crew ? "url(#chip-gold)" : "url(#chip-silver)"} stroke="rgb(255 255 255 / .35)" />
                <path d="M1 12h13v-11M45 12H32V1M1 22h13v11M45 22H32v11M14 12h18v10H14z" fill="none" stroke="rgb(0 0 0 / .35)" strokeWidth="1.3" />
                <defs>
                  <linearGradient id="chip-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3e2b0" /><stop offset=".5" stopColor="#c9a24f" /><stop offset="1" stopColor="#efd794" /></linearGradient>
                  <linearGradient id="chip-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2f2f5" /><stop offset=".5" stopColor="#9c9ca6" /><stop offset="1" stopColor="#e3e3e9" /></linearGradient>
                </defs>
              </svg>
              <span className="pass-emblem grid size-[3.1em] place-items-center rounded-full" aria-hidden="true"><Emblem className={`size-[1.5em] ${crew ? "text-[#e3c27a]" : "text-white/90"}`} strokeWidth={1.6} /></span>
              </div>
              <div className="pass-qr grid aspect-square w-[23%] place-items-center rounded-[.8em] p-[2.6%]">
                {qr ? <div className="size-full [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} /> : (
                  <div className="grid size-full place-items-center text-center text-black/55"><Lock className="size-[34%]" aria-hidden="true" /><span className="font-mono text-[.55em] font-bold leading-tight tracking-[.08em]">ISSUED AT<br />SIGN-UP</span></div>
                )}
              </div>
            </div>

            {/* the number */}
            <p className={`${foil} pass-emboss mt-[3%] font-mono text-[1.85em] font-medium tracking-[.14em] tabular-nums`}>{number}</p>

            {/* holder, validity, auth */}
            <div className="mt-[3.5%] flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[.62em] tracking-[.26em] text-white/40">CARDHOLDER</p>
                <p className={`mt-[.2em] truncate font-display font-bold uppercase tracking-[.05em] text-white/95 ${(name || "").length > 14 ? "text-[1.02em]" : "text-[1.3em]"}`}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={name || "x"} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="inline-block">{name || "Your name"}</motion.span>
                  </AnimatePresence>
                </p>
                {roleLine && <p className="truncate font-mono text-[.66em] tracking-[.18em] text-white/50">{roleLine.toUpperCase()}{since ? ` · SINCE ${since}` : ""}</p>}
              </div>
              <div className="flex shrink-0 gap-[1.6em] text-right">
                <div><p className="font-mono text-[.62em] tracking-[.26em] text-white/40">VALID THRU</p><p className="mt-[.2em] font-mono text-[1.05em] tracking-[.12em] text-white/90">{validThru}</p></div>
                <div><p className="font-mono text-[.62em] tracking-[.26em] text-white/40">AUTH</p><p className={`${foil} mt-[.2em] font-mono text-[1.05em] font-bold tracking-[.16em]`}>{auth || (live ? "••••••" : "——")}</p></div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
      {passId && <p className="mt-4 font-mono text-[11px] tracking-[.22em] text-white/40">{passId}</p>}
    </div>
  );
}
