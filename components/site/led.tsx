"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Matrix, digits, type Frame } from "@/components/unlumen-ui/matrix";

// 5x7 glyphs for the few letters the club's displays need, alongside Unlumen's digits.
const letters: Record<string, Frame> = {
  D: [[1,1,1,1,0],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1],[1,1,1,1,0]],
  H: [[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1],[1,1,1,1,1],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1]],
  M: [[1,0,0,0,1],[1,1,0,1,1],[1,0,1,0,1],[1,0,1,0,1],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1]],
  " ": Array.from({ length: 7 }, () => [0, 0, 0, 0, 0]).map((r) => r.slice(0, 2)),
};

function glyph(ch: string): Frame {
  if (/[0-9]/.test(ch)) return digits[+ch];
  return letters[ch] || letters[" "];
}

// Lays characters side by side with one blank column between them.
export function textFrame(text: string): Frame {
  const rows: number[][] = Array.from({ length: 7 }, () => []);
  [...text.toUpperCase()].forEach((ch, i) => {
    const g = glyph(ch);
    for (let r = 0; r < 7; r++) {
      if (i > 0) rows[r].push(0);
      rows[r].push(...g[r]);
    }
  });
  return rows;
}

// A row of LED dots that fills its container's width.
export function LedText({ text, label, on = "currentColor", off = "rgba(243,238,252,.12)", maxSize = 14 }: { text: string; label: string; on?: string; off?: string; maxSize?: number }) {
  const frame = useMemo(() => textFrame(text), [text]);
  const cols = frame[0]?.length || 1;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(8);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setSize(Math.max(3, Math.min(maxSize, Math.floor(el.clientWidth / cols) - 2)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cols, maxSize]);

  return (
    <div ref={box} className="led">
      <Matrix rows={7} cols={cols} pattern={frame} size={size} gap={2} palette={{ on, off }} ariaLabel={label} />
    </div>
  );
}

// Days, hours and minutes until a moment, shown on the LED matrix. Ticks every 20 seconds.
export function LedCountdown({ to, label, on, off, maxSize, short = false }: { to: string; label: string; on?: string; off?: string; maxSize?: number; short?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(t);
  }, []);
  const ms = now === null ? 0 : Math.max(0, new Date(to).getTime() - now);
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const text = now === null ? (short ? "00D 00H" : "00D 00H 00M") : short ? `${d}D ${pad(h)}H` : `${d}D ${pad(h)}H ${pad(m)}M`;
  return <LedText text={text} label={`${d} days, ${h} hours and ${m} minutes ${label}`} on={on} off={off} maxSize={maxSize} />;
}
