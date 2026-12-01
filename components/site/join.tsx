"use client";

import { useEffect, useState } from "react";
import { site } from "@/lib/site";
import { merch, enabledProducts, sgd } from "@/lib/merch/config";
import { MagneticButton } from "@/components/unlumen-ui/magnetic-button";
import { Shine } from "@/components/unlumen-ui/primitives/effects/shine";
import { ProgressiveBlur } from "@/components/unlumen-ui/progressive-blur";

const apply = () => window.open(site.membership.url, "_blank", "noopener");

// The member application button: pulled toward the cursor, with a light sweep every few seconds.
export function ApplyButton({ label = "Apply to join", className = "" }: { label?: string; className?: string }) {
  if (!site.membership.open) return null;
  return (
    <Shine color="#ffffff" opacity={0.45} loop loopDelay={2600} duration={900} className="inline-block">
      <MagneticButton onClick={apply} strength={0.35} radius={90} className={`btn btn-uv ${className}`} aria-label={`${label} (opens the application form)`}>
        {label} <span aria-hidden="true">↗</span>
      </MagneticButton>
    </Shine>
  );
}

// A thin announcement strip that scrolls above the menu. Each line is true and links somewhere.
export function Ticker() {
  const items = [
    { text: "RWCC Circuit Cruisers is on 1 December", href: "/events#rwcc-circuit-cruisers" },
    ...(merch.tickerDrop ? [{ text: `Merch drop: club hoodies and tees with your name on the back, from ${sgd(Math.min(...enabledProducts().map((p) => p.price + merch.name.surcharge)))}`, href: "/merch" }] : []),
    ...(site.membership.open ? [{ text: "Member applications for 2026–27 are open. Apply now", href: site.membership.url }] : []),
    { text: "New: RC-OS, the club terminal. Type help", href: "/" },
    { text: `Follow ${site.instagram.handle} for event news`, href: site.instagram.url },
  ];
  const row = (k: number) => (
    <div key={k} className="flex shrink-0 items-center" aria-hidden={k > 0}>
      {items.map((it) => (
        <a key={it.text} href={it.href} {...(it.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})} tabIndex={k > 0 ? -1 : undefined} className="flex items-center gap-3 whitespace-nowrap px-6 font-mono text-[12.5px] hover:underline">
          <span className="size-1.5 bg-paper" aria-hidden="true" />{it.text}
        </a>
      ))}
    </div>
  );
  return (
    <div className="ticker relative overflow-hidden bg-ink py-1.5 text-paper" role="region" aria-label="Announcements">
      <div className="ticker-track flex w-max">{[0, 1].map(row)}</div>
      <ProgressiveBlur side="left" size="72px" strength={6} tint className="pointer-events-none z-10 [--background:var(--ink)]" />
      <ProgressiveBlur side="right" size="72px" strength={6} tint className="pointer-events-none z-10 [--background:var(--ink)]" />
    </div>
  );
}

// A small live terminal on the homepage that types real RC-OS commands, then sends you there.
const SCRIPT = [
  { c: "neofetch", o: ["club      GIIS Robotics Club", "season    2026 – 27", "crew      15 humans", "kernel    Build. Break. Obsess. Repeat."] },
  { c: "rwcc score", o: ["finish the maze: 50 · design: 15", "no wall hits: 15 · viva: 15 · black spots: 5"] },
  { c: "how do I join?", o: ["REV › Member applications are open.", "No experience needed. Opening the form…"] },
  { c: "snake", o: ["bolts: 7 · arrows to steer"] },
];
export function TerminalTeaser() {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [reduce, setReduce] = useState(false);
  useEffect(() => { setReduce(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const cur = SCRIPT[i];
  useEffect(() => {
    if (reduce) { setN(cur.c.length + 1); return; }
    if (n <= cur.c.length) { const t = setTimeout(() => setN((v) => v + 1), 70); return () => clearTimeout(t); }
    const t = setTimeout(() => { setI((v) => (v + 1) % SCRIPT.length); setN(0); }, 2600);
    return () => clearTimeout(t);
  }, [n, cur, reduce]);
  return (
    <a href="/" className="teaser group block overflow-hidden border-[1.5px] border-ink bg-[#100d17] font-mono text-[13px] text-[#ece8f4] shadow-[6px_6px_0_var(--uv)] transition-transform duration-200 hover:-translate-y-1" aria-label="Open RC-OS, the club terminal">
      <span className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
        <i className="size-2.5 rounded-full bg-[#ff7a8a]" /><i className="size-2.5 rounded-full bg-[#ffc857]" /><i className="size-2.5 rounded-full bg-[#5ee6a8]" />
        <span className="ml-2 text-[#9a94aa]">rc-os · guest@giis-robotics</span>
      </span>
      <span className="block min-h-[11.5rem] p-4">
        <span className="block"><span className="text-[#5ee6a8]">guest</span><span className="text-[#9a94aa]">@</span><span className="text-[#7dd3fc]">giis-robotics</span> <span className="text-[#a78bfa]">❯</span> {cur.c.slice(0, n)}<span className="t-caret-mini" /></span>
        {n > cur.c.length && cur.o.map((l) => <span key={l} className="block text-[#c9c3d6]">{l}</span>)}
      </span>
      <span className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-[#a78bfa]">
        <span>Open the terminal</span><span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">→</span>
      </span>
    </a>
  );
}
