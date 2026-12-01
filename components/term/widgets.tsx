"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AnimateDigits } from "@/components/unlumen-ui/animate-digits";

// Output building blocks. Anything here can sit inside a terminal block.

export const TermCtx = createContext<{ run: (cmd: string) => void; prefill: (cmd: string) => void }>({ run: () => {}, prefill: () => {} });

// A command you can click to run.
export function C({ c, children }: { c: string; children?: React.ReactNode }) {
  const { run } = useContext(TermCtx);
  return <button type="button" className="t-cmd" onClick={() => run(c)}>{children ?? c}</button>;
}

// Inline `code` in text becomes a clickable command.
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|https?:\/\/\S+)/g);
  return <>{parts.map((p, i) => p.startsWith("`") ? <C key={i} c={p.slice(1, -1)} /> : /^https?:\/\//.test(p) ? <a key={i} className="t-link" href={p.replace(/[).,]+$/, "")} target="_blank" rel="noopener">{p}</a> : <span key={i}>{p}</span>)}</>;
}

// A light "document" panel so site components (drawn for paper) render true to themselves.
export function Paper({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`t-paper ${className}`}>{children}</div>;
}

export function Table({ head, rows, onRow }: { head: string[]; rows: React.ReactNode[][]; onRow?: (i: number) => void }) {
  return (
    <div className="t-table-wrap">
      <table className="t-table">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} onClick={onRow ? () => onRow(i) : undefined} className={onRow ? "t-row-link" : ""}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

// Horizontal bar chart, drawn with block characters' modern cousin: divs.
export function Bars({ data, max, unit = "" }: { data: { k: string; v: number }[]; max?: number; unit?: string }) {
  const m = max ?? Math.max(...data.map((d) => d.v));
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 60); return () => clearTimeout(t); }, []);
  return (
    <div className="t-bars">
      {data.map((d) => (
        <div key={d.k} className="t-bar-row">
          <span className="t-bar-k">{d.k}</span>
          <span className="t-bar-track"><span className="t-bar-fill" style={{ transform: `scaleX(${on ? d.v / m : 0})` }} /></span>
          <div className="t-bar-v"><AnimateDigits value={String(on ? d.v : 0)} />{unit}</div>
        </div>
      ))}
    </div>
  );
}

// Markdown-ish file view: headings, lists, quotes, inline commands.
export function FileView({ name, body }: { name: string; body: string }) {
  if (name.endsWith(".csv")) {
    const [h, ...r] = body.split("\n").map((l) => l.match(/("[^"]*"|[^,]+)/g)!.map((c) => c.replace(/^"|"$/g, "")));
    return <Table head={h} rows={r} />;
  }
  return (
    <div className="t-file">
      {body.split("\n").map((l, i) => {
        if (l.startsWith("# ")) return <p key={i} className="t-h1">{l.slice(2)}</p>;
        if (l.startsWith("## ")) return <p key={i} className="t-h2">{l.slice(3)}</p>;
        if (l.startsWith("> ")) return <p key={i} className="t-quote">{l.slice(2)}</p>;
        if (l.startsWith("- ")) return <p key={i} className="t-li"><span className="t-acc">▸</span> <Rich text={l.slice(2)} /></p>;
        const kv = l.match(/^([a-z]+): (.*)$/);
        if (kv) return <p key={i}><span className="t-key">{kv[1]}</span> <Rich text={kv[2]} /></p>;
        return <p key={i} className={l ? "" : "t-gap"}><Rich text={l} /></p>;
      })}
    </div>
  );
}

// A robot that says things (the club's answer to cowsay).
export function RobotSay({ text }: { text: string }) {
  const w = Math.min(46, Math.max(10, text.length));
  const lines = text.match(new RegExp(`.{1,${w}}(\\s|$)`, "g")) || [text];
  const top = " " + "_".repeat(w + 2);
  const body = lines.map((l, i) => `${lines.length === 1 ? "<" : i === 0 ? "/" : i === lines.length - 1 ? "\\" : "|"} ${l.trimEnd().padEnd(w)} ${lines.length === 1 ? ">" : i === 0 ? "\\" : i === lines.length - 1 ? "/" : "|"}`).join("\n");
  const bot = `\n ${"-".repeat(w + 2)}\n        \\   o\n         \\  |\n          [o_o]\n          /|=|\\\n           ⊏ ⊐`;
  return <pre className="t-pre">{top}{"\n"}{body}{bot}</pre>;
}

// Matrix rain over the terminal for a few seconds.
export function MatrixRain({ seconds = 6 }: { seconds?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext("2d")!;
    const fit = () => { c.width = c.offsetWidth; c.height = c.offsetHeight; };
    fit();
    const cols = Math.floor(c.width / 14), drops = Array(cols).fill(0).map(() => Math.random() * -40);
    const chars = "01ROBOTICSBUILDBREAK{}<>/\\=+*アイウエオカキクケコ";
    let raf = 0, last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 45) return;
      last = t;
      g.fillStyle = "rgba(16,13,23,.18)"; g.fillRect(0, 0, c.width, c.height);
      g.font = "14px var(--font-jbmono), monospace";
      drops.forEach((y, i) => {
        g.fillStyle = Math.random() > 0.96 ? "#ffffff" : "#a78bfa";
        g.fillText(chars[(Math.random() * chars.length) | 0], i * 14, y * 16);
        drops[i] = y * 16 > c.height && Math.random() > 0.975 ? 0 : y + 1;
      });
    };
    raf = requestAnimationFrame(tick);
    const t = setTimeout(() => { cancelAnimationFrame(raf); setDone(true); }, seconds * 1000);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [seconds]);
  return done ? <p className="t-dim">Wake up, builder. The matrix has you. (It ran for {seconds}s.)</p> : <canvas ref={ref} className="t-matrix" aria-label="Matrix rain animation" />;
}

// htop for the club: "processes" are crew members, CPU is pure vibes.
export function Htop({ people }: { people: { name: string; role: string; dept: string }[] }) {
  const [tick, setTick] = useState(0);
  const [live, setLive] = useState(true);
  useEffect(() => { if (!live) return; const t = setInterval(() => setTick((n) => n + 1), 900); const s = setTimeout(() => setLive(false), 20000); return () => { clearInterval(t); clearTimeout(s); }; }, [live]);
  const tasks = ["soldering", "CAD", "debugging", "rebuilding", "sleeping", "planning", "designing", "emailing", "testing", "breaking"];
  const rows = people.map((p, i) => {
    const seed = Math.sin((i + 1) * 9301 + tick * 49297) * 233280;
    const r = seed - Math.floor(seed);
    return { ...p, cpu: Math.round(8 + r * 90), task: tasks[(i + tick) % tasks.length] };
  });
  const load = (rows.reduce((a, r) => a + r.cpu, 0) / rows.length / 100 * 4).toFixed(2);
  return (
    <div className="t-htop">
      <p className="t-dim">Tasks: {rows.length} humans, 1 robot · Load average: {load} · {live ? <span className="t-ok">live</span> : <span>paused (run htop again)</span>}</p>
      <div className="t-htop-grid">
        <span className="t-th">PID</span><span className="t-th">USER</span><span className="t-th">TEAM</span><span className="t-th">CPU</span><span className="t-th">TASK</span>
        {rows.map((r, i) => (
          <div key={r.name} className="contents">
            <span className="t-dim">{1000 + i * 7}</span>
            <span>{r.name.split(" ")[0].toLowerCase()}</span>
            <span className="t-acc">{r.dept}</span>
            <span className="t-meter"><span style={{ transform: `scaleX(${r.cpu / 100})` }} /><b>{r.cpu}%</b></span>
            <span className="t-dim">{r.task}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Snake. Arrow keys or WASD. Eat bolts, avoid yourself.
export function Snake({ onExit }: { onExit?: (score: number) => void }) {
  const N = 18;
  const [snake, setSnake] = useState([[8, 9], [7, 9], [6, 9]]);
  const [bolt, setBolt] = useState([13, 9]);
  const [dead, setDead] = useState(false);
  const dir = useRef([1, 0]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.focus(); }, []);
  useEffect(() => {
    if (dead) { onExit?.(snake.length - 3); return; }
    const t = setInterval(() => {
      setSnake((s) => {
        const h = [s[0][0] + dir.current[0], s[0][1] + dir.current[1]];
        if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || s.some(([x, y]) => x === h[0] && y === h[1])) { setDead(true); return s; }
        const ate = h[0] === bolt[0] && h[1] === bolt[1];
        if (ate) setBolt([(Math.random() * N) | 0, (Math.random() * N) | 0]);
        return [h, ...(ate ? s : s.slice(0, -1))];
      });
    }, 150);
    return () => clearInterval(t);
  }, [bolt, dead]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = (e: React.KeyboardEvent) => {
    const m: Record<string, number[]> = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
    const v = m[e.key];
    if (!v) return;
    e.preventDefault();
    if (v[0] === -dir.current[0] && v[1] === -dir.current[1]) return;
    dir.current = v;
  };
  return (
    <div>
      <div ref={box} tabIndex={0} onKeyDown={key} className="t-snake" style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }} aria-label="Snake game. Use the arrow keys.">
        {Array.from({ length: N * N }).map((_, i) => {
          const x = i % N, y = Math.floor(i / N);
          const on = snake.findIndex(([a, b]) => a === x && b === y);
          return <span key={i} className={on === 0 ? "t-s-head" : on > 0 ? "t-s-body" : bolt[0] === x && bolt[1] === y ? "t-s-bolt" : ""} />;
        })}
      </div>
      <p className="t-dim mt-2">{dead ? `Crashed. ${snake.length - 3} bolts collected. Run snake to rebuild.` : `Bolts: ${snake.length - 3} · arrows or WASD · click the board if keys don’t respond`}</p>
    </div>
  );
}

// A progress bar that fills, for fake installs.
export function Install({ pkg, then }: { pkg: string; then: string }) {
  const [p, setP] = useState(0);
  useEffect(() => { const t = setInterval(() => setP((v) => Math.min(100, v + 4 + Math.random() * 10)), 90); return () => clearInterval(t); }, []);
  const n = Math.round(p / 4);
  return (
    <div>
      <pre className="t-pre">{`fetching ${pkg} … [${"█".repeat(n)}${"░".repeat(25 - n)}] ${Math.round(p)}%`}</pre>
      {p >= 100 && <p className="t-ok">✓ {then}</p>}
    </div>
  );
}
