"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, RotateCcw, ChevronDown, Plus, X, PanelRight, Sparkles, ExternalLink, Mail, Check } from "lucide-react";
import { site, year, reels, nextOpens, nextEvent } from "@/lib/content";
import { COMMANDS, byName, commandNames, THEMES, type Ctx } from "@/components/term/commands";
import { TermCtx, Rich } from "@/components/term/widgets";
import { complete as completePath } from "@/components/term/vfs";
import { LedCountdown } from "@/components/site/led";
import { Logo } from "@/components/site/logo";
import { openReel } from "@/components/site/reel";
import { CommandMenu, type CommandMenuGroupDef } from "@/components/unlumen-ui/command-menu";

// RC-OS: the club's terminal. Output comes in blocks (copy, rerun, collapse), real site
// components render inside them, Tab completes commands, names and paths, Ctrl+R searches
// history, Ctrl+K opens a palette, tabs keep separate sessions, and anything that is not
// a command goes to REV, the club's AI, which can run commands back.

type Block = { id: number; cmd: string; cwd: string; at: number; node: React.ReactNode; kind: "cmd" | "rev" | "boot" | "err"; collapsed?: boolean };
type Session = { id: number; title: string; blocks: Block[]; cwd: string[] };
type Act = { type: "run"; command: string } | { type: "open"; label: string; href: string } | { type: "email"; to: string; subject: string; body: string } | { type: "copy"; text: string };

let uid = 1;
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch {} },
};

function RevAnswer({ q, history, onActs }: { q: string; history: { role: string; content: string; sig?: string }[]; onActs: (a: Act[], answer: string, sig?: string) => void }) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(0);
  const [acts, setActs] = useState<Act[]>([]);
  const [busy, setBusy] = useState(true);
  const [src, setSrc] = useState("");
  const [copied, setCopied] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const r = await fetch("/api/rev", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q, history: history.slice(-6) }) });
        const j = await r.json().catch(() => ({}));
        const answer = String(j.answer || (r.status === 429 ? "Too many questions. Try again in a few minutes." : "No signal. Try again."));
        setText(answer);
        setSrc(j.source || "");
        const a = Array.isArray(j.actions) ? (j.actions as Act[]) : [];
        setActs(a);
        onActs(a, String(j.answer || answer), j.sig);
      } catch { setText("No signal. Check your connection and try again."); }
      setBusy(false);
    })();
  }, [q, history, onActs]);
  useEffect(() => {
    if (!text || shown >= text.length) return;
    const t = setTimeout(() => setShown((n) => Math.min(text.length, n + 3)), 12);
    return () => clearTimeout(t);
  }, [text, shown]);
  return (
    <div className="t-rev">
      <span className="t-rev-tag"><Sparkles className="size-3.5" aria-hidden="true" /> REV</span>
      {busy ? <p className="t-dim"><span className="t-spin" aria-hidden="true" /> thinking…</p> : (
        <>
          <p aria-live="polite"><Rich text={text.slice(0, shown)} />{shown < text.length && <span className="t-caret" />}</p>
          {shown >= text.length && (
            <div className="t-acts">
              {acts.map((a, i) => a.type === "open" ? (
                <a key={i} className="t-btn" href={a.href} {...(a.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}><ExternalLink className="size-3.5" /> Open {a.label}</a>
              ) : a.type === "email" ? (
                <a key={i} className="t-btn" href={`mailto:${a.to}?subject=${encodeURIComponent(a.subject)}&body=${encodeURIComponent(a.body)}`}><Mail className="size-3.5" /> Email draft: {a.subject}</a>
              ) : a.type === "copy" ? (
                <button key={i} type="button" className="t-btn" onClick={() => { navigator.clipboard?.writeText(a.text); setCopied(true); }}>{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? "Copied" : "Copy"}</button>
              ) : null)}
              {src && <span className="t-dim t-src">{src === "offline" ? "offline brain" : "live"}</span>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

const BOOT = [
  ["RC-OS 2.0 · booting season " + year.label, ""],
  ["servo bus", "ok"], ["sensors", "ok"], ["REV uplink", "ok"], ["crew database", `${reels.length} humans`], ["rwcc", "1 Dec"],
];

export function Terminal() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([{ id: 1, title: "main", blocks: [], cwd: [] }]);
  const [active, setActive] = useState(1);
  const [input, setInput] = useState("");
  const [hist, setHist] = useState<string[]>([]);
  const [hIdx, setHIdx] = useState<number | null>(null);
  const [sel, setSel] = useState(0);
  const [search, setSearch] = useState<string | null>(null);
  const [theme, setThemeState] = useState("ink");
  const [side, setSide] = useState(true);
  const [booting, setBooting] = useState(true);
  const [now, setNow] = useState<Date | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const revHistory = useRef<{ role: string; content: string; sig?: string }[]>([]);
  const runRef = useRef<(cmd: string, opts?: { silent?: boolean }) => void>(() => {});

  const ses = sessions.find((s) => s.id === active)!;
  const cwdStr = "~" + (ses.cwd.length ? "/" + ses.cwd.join("/") : "");

  const patch = useCallback((id: number, f: (s: Session) => Session) => setSessions((all) => all.map((s) => (s.id === id ? f(s) : s))), []);
  const push = useCallback((b: Omit<Block, "id" | "at" | "cwd"> & { cwd?: string }, sid = active) => {
    patch(sid, (s) => ({ ...s, blocks: [...s.blocks, { ...b, cwd: b.cwd ?? ("~" + (s.cwd.length ? "/" + s.cwd.join("/") : "")), id: uid++, at: Date.now() }] }));
  }, [active, patch]);

  const setTheme = useCallback((t: string) => { setThemeState(t); store.set("rc-os:theme", t); }, []);

  // run one line
  const run = useCallback((line: string, opts: { silent?: boolean } = {}) => {
    const raw = line.trim();
    if (!raw) return;
    if (!opts.silent) {
      setHist((h) => { const n = [...h.filter((x) => x !== raw), raw].slice(-200); store.set("rc-os:history", JSON.stringify(n)); return n; });
    }
    setHIdx(null);
    const [head, ...args] = raw.split(/\s+/);
    const cmd = byName.get(head.toLowerCase());
    // not a command, or "rev …": ask REV
    if (!cmd || cmd.name === "rev") {
      const q = cmd ? args.join(" ") : raw;
      if (!q) { push({ cmd: raw, kind: "rev", node: <p className="t-dim">Ask REV anything, e.g. <Rich text="`rev who runs the club?`" /></p> }); return; }
      const looksLikeTypo = !cmd && args.length === 0 && /^[a-z-]+$/.test(head) && head.length < 12;
      const near = looksLikeTypo ? commandNames().find((n) => n.startsWith(head.slice(0, 2))) : null;
      const past = revHistory.current.slice(-6);
      const onActs = (acts: Act[], answer: string, sig?: string) => {
        revHistory.current.push({ role: "user", content: q }, { role: "assistant", content: answer, sig });
        acts.forEach((a, i) => { if (a.type === "run") setTimeout(() => runRef.current(a.command, { silent: true }), 700 + i * 400); });
      };
      push({ cmd: raw, kind: "rev", node: (
        <div>
          {near && <p className="t-dim">Not a command{near ? <>; did you mean <Rich text={`\`${near}\``} />?</> : "."} Asking REV instead.</p>}
          <RevAnswer q={q} history={past} onActs={onActs} />
        </div>
      ) });
      return;
    }
    const ctx: Ctx = {
      args, argStr: args.join(" "), cwd: ses.cwd,
      setCwd: (p) => patch(active, (s) => ({ ...s, cwd: p })),
      run: (c) => runRef.current(c, { silent: true }),
      clear: () => patch(active, (s) => ({ ...s, blocks: [] })),
      setTheme, theme, history: hist,
      go: (href) => router.push(href),
    };
    try {
      const node = cmd.run(ctx);
      if (cmd.name === "clear") return;
      if (node === null && (cmd.name === "cd")) { push({ cmd: raw, kind: "cmd", node: null }); return; }
      if (node === null) return;
      push({ cmd: raw, kind: "cmd", node });
    } catch (e) {
      push({ cmd: raw, kind: "err", node: <p className="t-err">{head}: crashed ({String((e as Error).message)}). That’s the tagline, not a bug.</p> });
    }
  }, [active, hist, patch, push, router, ses.cwd, setTheme, theme]);
  runRef.current = run;

  // suggestions for what is being typed
  const suggestions = useMemo(() => {
    const v = input.replace(/^\s+/, "");
    if (!v || search !== null) return [];
    const [head, ...rest] = v.split(/\s+/);
    if (rest.length === 0 && !v.endsWith(" ")) {
      return COMMANDS.filter((c) => c.name.startsWith(head.toLowerCase()) && c.name !== head).slice(0, 7).map((c) => ({ value: c.name + (c.usage && c.usage !== c.name ? " " : ""), label: c.usage || c.name, desc: c.desc }));
    }
    const cmd = byName.get(head.toLowerCase());
    if (!cmd?.complete) return [];
    const partial = v.endsWith(" ") ? "" : rest.at(-1) || "";
    const before = v.slice(0, v.length - partial.length);
    const ctx = { cwd: ses.cwd } as Ctx;
    return cmd.complete(ctx, partial).slice(0, 7).map((x) => ({ value: before + x, label: x, desc: "" }));
  }, [input, search, ses.cwd]);
  useEffect(() => setSel(0), [input]);
  const ghost = suggestions[sel] && suggestions[sel].value.startsWith(input) ? suggestions[sel].value.slice(input.length) : "";
  const searchHit = search !== null ? [...hist].reverse().find((h) => h.includes(search)) || "" : "";

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const k = e.key;
    if (e.ctrlKey && k.toLowerCase() === "l") { e.preventDefault(); patch(active, (s) => ({ ...s, blocks: [] })); return; }
    if (e.ctrlKey && k.toLowerCase() === "c") { if (!window.getSelection()?.toString()) { e.preventDefault(); if (input) push({ cmd: input + "^C", kind: "cmd", node: null }); setInput(""); setSearch(null); } return; }
    if (e.ctrlKey && k.toLowerCase() === "r") { e.preventDefault(); setSearch((s) => (s === null ? "" : s)); return; }
    if (e.altKey && k.toLowerCase() === "t") { e.preventDefault(); newTab(); return; }
    if (search !== null) {
      if (k === "Enter") { e.preventDefault(); const h = searchHit; setSearch(null); setInput(""); if (h) run(h); return; }
      if (k === "Escape") { e.preventDefault(); setSearch(null); return; }
      if (k === "Backspace") { e.preventDefault(); setSearch((s) => (s || "").slice(0, -1)); return; }
      if (k.length === 1) { e.preventDefault(); setSearch((s) => (s || "") + k); return; }
      if (k === "ArrowRight" || k === "Tab") { e.preventDefault(); setInput(searchHit); setSearch(null); return; }
      return;
    }
    if (k === "Tab") {
      e.preventDefault();
      if (suggestions.length === 1 || ghost) { setInput(suggestions[sel].value); return; }
      if (suggestions.length > 1) {
        // complete the longest shared prefix, then cycle
        const vals = suggestions.map((s) => s.value);
        let p = vals[0];
        for (const v of vals) while (!v.startsWith(p)) p = p.slice(0, -1);
        if (p.length > input.length) setInput(p); else setSel((s) => (s + 1) % suggestions.length);
      }
      return;
    }
    if (k === "ArrowRight" && ghost && inputRef.current?.selectionStart === input.length) { e.preventDefault(); setInput(input + ghost); return; }
    if ((k === "ArrowUp" || k === "ArrowDown") && suggestions.length > 1 && input) {
      e.preventDefault(); setSel((s) => (s + (k === "ArrowDown" ? 1 : suggestions.length - 1)) % suggestions.length); return;
    }
    if (k === "ArrowUp") { e.preventDefault(); if (!hist.length) return; const i = hIdx === null ? hist.length - 1 : Math.max(0, hIdx - 1); setHIdx(i); setInput(hist[i]); return; }
    if (k === "ArrowDown") { e.preventDefault(); if (hIdx === null) return; const i = hIdx + 1; if (i >= hist.length) { setHIdx(null); setInput(""); } else { setHIdx(i); setInput(hist[i]); } return; }
    if (k === "Enter") { e.preventDefault(); const v = input; setInput(""); run(v); return; }
    if (k === "Escape") { setInput(""); }
  };

  function newTab() {
    const id = uid++;
    setSessions((all) => [...all, { id, title: `tab ${all.length + 1}`, blocks: [], cwd: [] }]);
    setActive(id);
    setTimeout(() => runRef.current("neofetch", { silent: true }), 50);
  }
  const closeTab = (id: number) => setSessions((all) => {
    if (all.length === 1) return all;
    const rest = all.filter((s) => s.id !== id);
    if (id === active) setActive(rest[rest.length - 1].id);
    return rest;
  });

  // boot, restore history + theme, clock
  useEffect(() => {
    try { setHist(JSON.parse(store.get("rc-os:history") || "[]")); } catch {}
    const t = store.get("rc-os:theme"); if (t && THEMES.includes(t)) setThemeState(t);
    setNow(new Date());
    const clock = setInterval(() => setNow(new Date()), 1000);
    const fast = matchMedia("(prefers-reduced-motion: reduce)").matches || sessionStorage.getItem("rc-os:booted") === "1";
    const lines = BOOT.map((b, i) => <p key={i}>{b[1] ? <><span className="t-dim">[{(0.06 * i).toFixed(3)}]</span> {b[0]} <span className="t-ok">{b[1]}</span></> : <span className="t-acc t-b">{b[0]}</span>}</p>);
    const show = (n: number) => patch(1, (s) => ({ ...s, blocks: [{ id: 0, cmd: "", cwd: "~", at: Date.now(), kind: "boot", node: <div>{lines.slice(0, n)}</div> }] }));
    let i = 0;
    const finish = () => {
      try { sessionStorage.setItem("rc-os:booted", "1"); } catch {}
      setBooting(false);
      runRef.current("neofetch", { silent: true });
      const hash = location.hash.match(/^#cmd=(.+)$/);
      if (hash) setTimeout(() => runRef.current(decodeURIComponent(hash[1])), 200);
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 50);
    };
    let t2: ReturnType<typeof setInterval> | undefined;
    if (fast) { show(BOOT.length); finish(); }
    else t2 = setInterval(() => { i++; show(i); if (i >= BOOT.length) { clearInterval(t2); setTimeout(finish, 220); } }, 110);
    return () => { clearInterval(clock); if (t2) clearInterval(t2); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // keep the newest block in view
  const count = ses.blocks.length;
  useEffect(() => {
    const el = screen.current;
    if (!el) return;
    requestAnimationFrame(() => {
      const last = el.querySelector<HTMLElement>(".t-block:last-of-type");
      if (last && last.offsetHeight > el.clientHeight * 0.8) last.scrollIntoView({ block: "start", behavior: "smooth" });
      else el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
  }, [count, active]);

  const ctxValue = useMemo(() => ({ run: (c: string) => runRef.current(c), prefill: (c: string) => { setInput(c); inputRef.current?.focus(); } }), []);
  const palette: CommandMenuGroupDef[] = ["Club", "Crew", "RWCC", "Season", "Files", "Fun", "System"].map((g) => ({
    heading: g,
    items: COMMANDS.filter((c) => c.group === g).map((c) => ({ label: `${c.usage || c.name} · ${c.desc}`, action: () => (c.usage && c.usage.includes("<") ? ctxValue.prefill(c.name + " ") : runRef.current(c.name)), keywords: [c.name, ...(c.aliases || [])] })),
  }));
  const chips = ["help", "rwcc", "crew", "apply", "htop", "snake", "matrix", "theme", "tree"];

  return (
    <TermCtx.Provider value={ctxValue}>
      <div className="rc-term" data-theme={theme}>
        <h1 className="sr-only">GIIS Robotics Club: RC-OS terminal. Type help, or ask REV a question.</h1>
        <div className="t-window">
          {/* title bar with session tabs */}
          <div className="t-titlebar">
            <span className="t-lights" aria-hidden="true"><i /><i /><i /></span>
            <div className="t-tabs" role="tablist" aria-label="Terminal sessions">
              {sessions.map((s) => (
                <div key={s.id} className={`t-tab ${s.id === active ? "is-on" : ""}`}>
                  <button type="button" role="tab" aria-selected={s.id === active} onClick={() => setActive(s.id)}>{s.title}</button>
                  {sessions.length > 1 && <button type="button" className="t-tab-x" aria-label={`Close ${s.title}`} onClick={() => closeTab(s.id)}><X className="size-3" /></button>}
                </div>
              ))}
              <button type="button" className="t-tab-new" onClick={newTab} aria-label="New tab (Alt+T)"><Plus className="size-3.5" /></button>
            </div>
            <div className="t-title-r">
              <button type="button" className="t-icon hidden xl:grid" onClick={() => setSide((v) => !v)} aria-pressed={side} aria-label="Toggle the side panel"><PanelRight className="size-4" /></button>
              <a className="t-gui" href="/gui"><Logo className="size-4" label={null} /> Website</a>
            </div>
          </div>

          <div className={`t-body ${side ? "has-side" : ""}`}>
            {/* the stream */}
            <div className="t-main" onMouseUp={() => { if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true }); }}>
              <div ref={screen} className="t-screen" role="log" aria-live="polite" aria-label="Terminal output">
                {ses.blocks.map((b) => (
                  <section key={b.id} className={`t-block t-k-${b.kind} ${b.collapsed ? "is-collapsed" : ""}`}>
                    {b.kind !== "boot" && (
                      <header className="t-bhead">
                        <span className="t-ps"><span className="t-u">guest</span><span className="t-dim">@</span><span className="t-h">giis-robotics</span> <span className="t-p">{b.cwd}</span> <span className="t-acc">❯</span></span>
                        <span className="t-bcmd">{b.cmd}</span>
                        <span className="t-btools">
                          <time className="t-dim">{new Date(b.at).toLocaleTimeString("en-SG", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}</time>
                          <button type="button" aria-label="Copy output" onClick={(e) => { const t = (e.currentTarget.closest("section")?.querySelector(".t-bbody") as HTMLElement)?.innerText || ""; navigator.clipboard?.writeText(t); }}><Copy className="size-3.5" /></button>
                          <button type="button" aria-label="Run again" onClick={() => run(b.cmd.replace(/\^C$/, ""))}><RotateCcw className="size-3.5" /></button>
                          <button type="button" aria-label={b.collapsed ? "Expand" : "Collapse"} aria-expanded={!b.collapsed} onClick={() => patch(active, (s) => ({ ...s, blocks: s.blocks.map((x) => (x.id === b.id ? { ...x, collapsed: !x.collapsed } : x)) }))}><ChevronDown className="size-3.5" /></button>
                        </span>
                      </header>
                    )}
                    {b.node && !b.collapsed && <div className="t-bbody">{b.node}</div>}
                  </section>
                ))}
              </div>

              {/* input */}
              <div className="t-inputbar">
                {suggestions.length > 0 && (
                  <ul className="t-suggest" role="listbox" aria-label="Suggestions">
                    {suggestions.map((s, i) => (
                      <li key={s.value} role="option" aria-selected={i === sel}>
                        <button type="button" onMouseDown={(e) => { e.preventDefault(); setInput(s.value); inputRef.current?.focus(); }} className={i === sel ? "is-on" : ""}>
                          <span>{s.label}</span>{s.desc && <span className="t-dim">{s.desc}</span>}
                        </button>
                      </li>
                    ))}
                    <li className="t-suggest-hint t-dim">Tab completes · ↑↓ choose · → accepts</li>
                  </ul>
                )}
                <form className="t-line" onSubmit={(e) => { e.preventDefault(); }} autoComplete="off">
                  <label htmlFor="cmd" className="t-ps">
                    {search !== null ? <span className="t-warn">(history search) `{search}`:</span> : <><span className="t-u">guest</span><span className="t-dim">@</span><span className="t-h">giis-robotics</span> <span className="t-p">{cwdStr}</span> <span className="t-acc">❯</span></>}
                  </label>
                  <div className="t-input-wrap">
                    <input
                      ref={inputRef} id="cmd" value={search !== null ? searchHit : input} onChange={(e) => { if (search === null) { setInput(e.target.value); setHIdx(null); } }}
                      onKeyDown={onKey} spellCheck={false} autoCapitalize="off" autoComplete="off" enterKeyHint="go"
                      placeholder={booting ? "booting…" : "type a command, or ask REV anything"} aria-label="Command" disabled={booting}
                    />
                    {ghost && <span className="t-ghost" aria-hidden="true"><span className="invisible">{input}</span>{ghost}</span>}
                  </div>
                  <button type="button" className="t-run" onClick={() => { const v = input; setInput(""); run(v); }} aria-label="Run">↵</button>
                </form>
                <div className="t-chips" aria-label="Quick commands">
                  {chips.map((c) => <button key={c} type="button" className="t-chip" onClick={() => run(c)}>{c}</button>)}
                </div>
              </div>
            </div>

            {/* side panel: live widgets */}
            {side && (
              <aside className="t-side" aria-label="Live panel">
                <div className="t-widget">
                  <p className="t-wh">{nextEvent.name} · 1 Dec</p>
                  <LedCountdown to={nextOpens} label="until RWCC Circuit Cruisers" on="var(--t-acc)" off="var(--t-led-off)" maxSize={6} short />
                  <button type="button" className="t-chip mt-3" onClick={() => run("rwcc")}>see the rules</button>
                </div>
                <div className="t-widget">
                  <p className="t-wh">Singapore</p>
                  <p className="t-clock">{now ? new Intl.DateTimeFormat("en-SG", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "Asia/Singapore" }).format(now) : "--:--:--"}</p>
                  <p className="t-dim">{now ? new Intl.DateTimeFormat("en-SG", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Singapore" }).format(now) : ""}</p>
                </div>
                {site.membership.open && (
                  <div className="t-widget t-widget-hot">
                    <p className="t-wh">Join the club</p>
                    <p>Member applications for {year.label.replace(" – ", "–")} are open.</p>
                    <a className="t-btn mt-3" href={site.membership.url} target="_blank" rel="noopener">Apply now ↗</a>
                  </div>
                )}
                <div className="t-widget">
                  <p className="t-wh">Crew online <span className="t-ok">●</span></p>
                  <div className="t-mini-crew">
                    {reels.filter((p) => p.photo).map((p) => (
                      <button key={p.slug} type="button" onClick={() => openReel(p.slug)} aria-label={`${p.name}: open reel`} title={p.name}><img src={p.photo!.replace(/\.jpg$/, "-640.jpg")} alt="" /></button>
                    ))}
                  </div>
                </div>
                <div className="t-widget">
                  <p className="t-wh">Try</p>
                  {["rwcc score", "whois karthik", "cat rwcc/rules.md", "robot", "fortune", "theme phosphor"].map((c) => <button key={c} type="button" className="t-cmd block" onClick={() => run(c)}>{c}</button>)}
                </div>
              </aside>
            )}
          </div>

          {/* status bar */}
          <footer className="t-status">
            <span className="t-mode">RC-OS</span>
            <span>{cwdStr}</span>
            <span className="t-dim hidden sm:inline">{sessions.length} {sessions.length === 1 ? "session" : "sessions"}</span>
            <span className="hidden sm:inline"><span className="t-ok">●</span> REV</span>
            <span className="ml-auto hidden md:inline t-dim">Tab completes · Ctrl+R history · Ctrl+K palette · Alt+T new tab</span>
            <span>{theme}</span>
            <span>{now ? new Intl.DateTimeFormat("en-SG", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Singapore" }).format(now) : ""} SGT</span>
          </footer>
        </div>
        <CommandMenu hideTrigger openEvent="rc-os:palette" groups={palette} showThemeGroup={false} placeholder="Run a command…" className="cmd-sheet" />
      </div>
    </TermCtx.Provider>
  );
}
