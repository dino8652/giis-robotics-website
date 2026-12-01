"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUp, X } from "lucide-react";
import { TOUR, type Stop } from "@/lib/tour";
import { ScrambleText } from "@/components/unlumen-ui/scramble-text";

// RC-01, the site guide. It lives in the corner, hops and comments when you reach a section,
// and on a tour it jumps across the screen from stop to stop, page to page.
// It also: answers questions (through REV), tells true club facts, dances, can be dragged
// and dropped (it falls back to the floor), dozes off when you go quiet, and flinches when
// the big robot on the homepage gets broken.
// Movement is the Web Animations API: the outer box slides, the inner box does the hop
// (crouch, arc, squash), so the two add up to a parabola.

type Kind = "idle" | "tour" | "menu" | "ask" | "answer";
type Bubble = { text: string; kind: Kind } | null;
const KEY_HIDDEN = "giis:guide-hidden";
const KEY_TOUR = "giis:tour";

// Every fact here comes from lib/site.js.
const FACTS = [
  "The club started in 2017. This is season ten.",
  "RWCC Circuit Cruisers robots have to find their own way out of a 1.5 m maze. No remote control allowed.",
  "A Circuit Cruisers robot has to fit inside 200 × 150 × 100 mm.",
  "You get three manual touches in Circuit Cruisers. The fourth one disqualifies you.",
  "Hold 5 seconds on each black spot in the maze for bonus points.",
  "Damage a maze wall in Circuit Cruisers and you lose 5 points.",
  "Teams that finish the maze face a viva on their design.",
  "Four departments run the club: Tech & Hardware, Event Management, Finance & Logistics, Design & Marketing.",
  "Last season’s big event was Blueprint.",
  "OT applications are closed for now. Follow @giis.roboticsclub to hear about the next intake.",
];
const BREAK_LINES = ["Ouch. He’s going to need those bolts.", "Again? Bolt 7 never comes back.", "Don’t worry, “Build.” fixes him.", "That’s the tagline, not a bug."];
const DROP_LINES = ["Wheee!", "Put me down gently next time.", "Fine, I live here now.", "Ten out of ten landing."];

export function startTour() { window.dispatchEvent(new Event("giis:tour")); }

export function TourButton({ className = "btn btn-line" }: { className?: string }) {
  return <button type="button" className={className} onClick={startTour}>Take the tour</button>;
}

const store = {
  get(k: string, s: "local" | "session" = "local") { try { return (s === "local" ? localStorage : sessionStorage).getItem(k); } catch { return null; } },
  set(k: string, v: string | null, s: "local" | "session" = "local") { try { const st = s === "local" ? localStorage : sessionStorage; if (v === null) st.removeItem(k); else st.setItem(k, v); } catch {} },
};
const pick = <T,>(a: T[], not?: T) => { let v = a[Math.floor(Math.random() * a.length)]; if (a.length > 1 && v === not) v = a[(a.indexOf(v) + 1) % a.length]; return v; };

// Remount on every page so each page starts its own stops fresh.
export function Guide() {
  const path = usePathname();
  return <GuideOnPage key={path} path={path} />;
}

function GuideOnPage({ path }: { path: string }) {
  const router = useRouter();
  const stops: Stop[] = TOUR[path] || [];
  const outer = useRef<HTMLDivElement>(null);
  const hopper = useRef<HTMLDivElement>(null);
  const pupils = useRef<SVGGElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const askInput = useRef<HTMLInputElement>(null);
  const pos = useRef({ x: -200, y: -200 });
  const tourRef = useRef(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const said = useRef(new Set<string>());
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  const pokes = useRef<number[]>([]);
  const lastFact = useRef<string>("");
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [tour, setTour] = useState(false);
  const [step, setStep] = useState(0);
  const [bubble, setBubble] = useState<Bubble>(null);
  const [side, setSide] = useState<"l" | "r">("r");
  const [typed, setTyped] = useState(0);
  const [flying, setFlying] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState("");

  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = () => matchMedia("(max-width: 640px)").matches;
  const size = () => (small() ? 60 : 84);
  const floorY = () => innerHeight - size() - (small() ? 110 : 28);
  const corner = () => ({ x: innerWidth - size() - (small() ? 14 : 28), y: floorY() });
  const tf = (x: number, y: number) => `translate3d(${x}px, ${y}px, 0)`;

  const hop = useCallback((lift = 34, d = 520, tilt = 0) => {
    if (reduced() || !hopper.current) return;
    hopper.current.animate([
      { transform: "translateY(0) scale(1,1) rotate(0deg)" },
      { offset: 0.12, transform: "translateY(0) scale(1.12,.84) rotate(0deg)", easing: "cubic-bezier(.2,.7,.4,1)" },
      { offset: 0.5, transform: `translateY(${-lift}px) scale(.94,1.08) rotate(${tilt}deg)`, easing: "cubic-bezier(.6,0,.85,.45)" },
      { offset: 0.88, transform: "translateY(0) scale(1.14,.82) rotate(0deg)", easing: "cubic-bezier(.2,.7,.4,1)" },
      { transform: "translateY(0) scale(1,1) rotate(0deg)" },
    ], { duration: d });
  }, []);

  const dance = useCallback(() => {
    if (reduced() || !hopper.current) return;
    hopper.current.animate([
      { transform: "none" },
      { offset: 0.15, transform: "translateY(-26px) rotate(-18deg)" },
      { offset: 0.3, transform: "translateY(0) scale(1.12,.86)" },
      { offset: 0.45, transform: "translateY(-26px) rotate(18deg)" },
      { offset: 0.6, transform: "translateY(0) scale(1.12,.86)" },
      { offset: 0.82, transform: "translateY(-60px) rotate(360deg)" },
      { offset: 0.94, transform: "translateY(0) rotate(360deg) scale(1.14,.82)" },
      { transform: "rotate(360deg)" },
    ], { duration: 1500, easing: "ease-in-out" });
  }, []);

  const move = useCallback((x: number, y: number, jump = true) => {
    const o = outer.current;
    if (!o) return 0;
    const { x: x0, y: y0 } = pos.current;
    pos.current = { x, y };
    o.style.transform = tf(x, y);
    if (!jump || reduced() || x0 < -100) return 0;
    const dist = Math.hypot(x - x0, y - y0);
    if (dist < 4) { hop(); return 0; }
    const d = Math.min(1000, 620 + dist * 0.35);
    o.animate([{ transform: tf(x0, y0) }, { transform: tf(x, y) }],
      { duration: d * 0.76, delay: d * 0.12, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "backwards" });
    hop(Math.min(240, 80 + dist * 0.28), d, x > x0 ? 14 : -14);
    return d;
  }, [hop]);

  // dropped after a drag: falls straight down to the floor under gravity, then squashes
  const fall = useCallback((xIn: number) => {
    const o = outer.current;
    if (!o) return;
    const { y: y0 } = pos.current;
    const x = Math.max(8, Math.min(innerWidth - size() - 8, xIn)), y = floorY();
    pos.current = { x, y };
    o.style.transform = tf(x, y);
    if (reduced()) return;
    const d = Math.max(240, Math.sqrt(Math.max(0, y - y0)) * 30);
    o.animate([{ transform: tf(x, y0) }, { transform: tf(x, y) }], { duration: d, easing: "cubic-bezier(.55,0,1,.45)" });
    setTimeout(() => hop(22, 420), d);
  }, [hop]); // eslint-disable-line react-hooks/exhaustive-deps

  const say = useCallback((text: string, kind: Kind, ms = 7000) => {
    clearTimeout(idleTimer.current);
    if (!tourRef.current) setSide(pos.current.x + size() / 2 < innerWidth / 2 ? "l" : "r");
    setSleeping(false);
    setBubble({ text, kind });
    setTyped(reduced() ? text.length : 0);
    if (kind === "idle") idleTimer.current = setTimeout(() => setBubble(null), ms);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // type the line out; screen readers get the whole line at once through the live region
  useEffect(() => {
    if (!bubble || typed >= bubble.text.length) return;
    const t = setTimeout(() => setTyped((n) => n + 2), 18);
    return () => clearTimeout(t);
  }, [bubble, typed]);

  const go = useCallback((i: number) => {
    const s = stops[i];
    if (!s) return;
    setStep(i);
    const el = document.querySelector(s.sel);
    if (el) scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - 96), behavior: reduced() ? "auto" : "smooth" });
    const sd = i % 2 === 0 ? "r" : "l";
    setFlying(true);
    setTimeout(() => {
      const m = small() ? 14 : 32;
      const x = sd === "r" ? innerWidth - size() - m : m;
      const y = small() ? floorY() : Math.round(innerHeight * 0.6);
      const d = move(x, y) || 0;
      // the bubble waits until it lands, then pops out on the new side
      setTimeout(() => {
        setSide(sd);
        setFlying(false);
        say(s.say, "tour");
        setTimeout(() => nextBtn.current?.focus({ preventScroll: true }), 30);
      }, d * 0.9);
    }, 260);
  }, [stops, say, move]); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = useCallback(() => {
    if (!stops.length) return;
    setHidden(false); store.set(KEY_HIDDEN, null);
    tourRef.current = true; setTour(true);
    go(0);
  }, [stops, go]);

  const end = useCallback((line?: string) => {
    tourRef.current = false; setTour(false);
    store.set(KEY_TOUR, null, "session");
    setFlying(false);
    const c = corner(); move(c.x, c.y);
    if (line) say(line, "idle"); else setBubble(null);
  }, [move, say]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    const s = stops[step];
    if (s?.end) { end("Bye for now. Tap me any time."); return; }
    if (s?.next) { store.set(KEY_TOUR, "1", "session"); router.push(s.next); return; }
    if (step + 1 < stops.length) go(step + 1); else end();
  };

  const surprise = useCallback(() => { const f = pick(FACTS, lastFact.current); lastFact.current = f; say(`Fact: ${f}`, "idle", 10000); hop(30); }, [say, hop]);
  const openAsk = useCallback(() => { setQuestion(""); say("Ask me anything about the club. I’ll check with REV.", "ask"); setTimeout(() => askInput.current?.focus(), 60); }, [say]);
  const hide = useCallback(() => { setBubble(null); setHidden(true); store.set(KEY_HIDDEN, "1"); }, []);

  // a question sent from elsewhere on the page ("ask:<question>"), asked once the bubble is ready
  const [queued, setQueued] = useState<string | null>(null);
  useEffect(() => {
    if (!queued) return;
    const q = queued;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQueued(null);
    void ask(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queued]);

  async function ask(q: string) {
    const text = q.trim();
    if (!text || busy) return;
    setBusy(true);
    say("Thinking. My antenna is doing its best.", "answer");
    try {
      const r = await fetch("/api/rev", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: text, history: [] }) });
      const j = await r.json().catch(() => ({}));
      const out = String(j.answer || (r.status === 429 ? "Too many questions at once. Try again in a few minutes." : "No signal. Try again.")).replace(/`([^`]+)`/g, "$1");
      say(out, "answer");
    } catch { say("No signal. Check your connection and try again.", "answer"); }
    setBusy(false);
  }

  // keep the latest handlers reachable from window listeners without re-binding them
  const api = useRef({ begin, end, surprise, openAsk, dance, hide, say, hop, show: () => {} });
  api.current = {
    begin, end, surprise, openAsk, dance, hide, say, hop,
    show: () => { setHidden(false); store.set(KEY_HIDDEN, null); say("Back on duty.", "idle"); },
  };

  // place in the corner, follow resizes, listen for outside requests, pick up a carried-over tour
  useEffect(() => {
    setHidden(store.get(KEY_HIDDEN) === "1");
    const c = corner(); move(c.x, c.y, false);
    setReady(true);
    const onResize = () => { if (!tourRef.current) { const k = corner(); move(k.x, k.y, false); } };
    const onTour = () => api.current.begin();
    const onGuide = (e: Event) => {
      const what = (e as CustomEvent<string>).detail;
      if (what === "hide") { if (store.get(KEY_HIDDEN) === "1") api.current.show(); else api.current.hide(); return; }
      if (store.get(KEY_HIDDEN) === "1") api.current.show();
      if (what === "ask") api.current.openAsk();
      // "ask:<question>" asks straight away (used by the quick questions on the merch pages)
      if (what.startsWith("ask:")) { setQuestion(what.slice(4)); setQueued(what.slice(4)); }
      if (what === "surprise") api.current.surprise();
      if (what === "dance") { api.current.say("Beep. Boop. Beep-beep boop.", "idle"); api.current.dance(); }
    };
    const onBreak = () => { if (!tourRef.current) { api.current.say(pick(BREAK_LINES), "idle"); api.current.hop(40); } };
    // ↑ ↑ ↓ ↓ ← → ← → B A
    const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let k = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && tourRef.current) api.current.end();
      k = e.key.toLowerCase() === KONAMI[k].toLowerCase() ? k + 1 : e.key === KONAMI[0] ? 1 : 0;
      if (k === KONAMI.length) { k = 0; if (store.get(KEY_HIDDEN) === "1") api.current.show(); api.current.say("Cheat code accepted. Unlimited rebuilds unlocked.", "idle", 5000); api.current.dance(); window.dispatchEvent(new Event("giis:break")); }
    };
    addEventListener("resize", onResize);
    addEventListener("giis:tour", onTour);
    addEventListener("giis:guide", onGuide);
    addEventListener("giis:break", onBreak);
    addEventListener("keydown", onKey);
    let t: ReturnType<typeof setTimeout> | undefined;
    if (store.get(KEY_TOUR, "session") === "1") t = setTimeout(() => api.current.begin(), 700);
    return () => {
      removeEventListener("resize", onResize); removeEventListener("giis:tour", onTour); removeEventListener("giis:guide", onGuide);
      removeEventListener("giis:break", onBreak); removeEventListener("keydown", onKey); clearTimeout(t);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // between tours: hop and say something when a new section reaches the middle of the screen
  useEffect(() => {
    if (hidden) return;
    const targets = [...new Set(stops.map((s) => s.sel))].map((sel) => [sel, document.querySelector(sel)] as const).filter(([, el]) => el);
    let armed = false;
    const arm = setTimeout(() => { armed = true; }, 900);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || !armed || tourRef.current) continue;
        const sel = targets.find(([, el]) => el === e.target)?.[0];
        if (!sel || said.current.has(sel)) continue;
        said.current.add(sel);
        const s = stops.find((x) => x.sel === sel && !x.next && !x.end);
        if (s) { api.current.say(s.say, "idle"); api.current.hop(); }
      }
    }, { rootMargin: "-38% 0px -52% 0px" });
    targets.forEach(([, el]) => io.observe(el!));
    const hello = setTimeout(() => { if (!tourRef.current && stops[0]) { said.current.add(stops[0].sel); api.current.say(stops[0].say, "idle"); api.current.hop(40); } }, 1100);
    return () => { io.disconnect(); clearTimeout(arm); clearTimeout(hello); };
  }, [stops, hidden]);

  // eyes follow the pointer; doze off after 30 quiet seconds; complain about frantic scrolling
  useEffect(() => {
    let raf = 0, px = 0, py = 0, nap: ReturnType<typeof setTimeout>, lastY = scrollY, lastT = performance.now(), cool = 0, asleep = false, lastHand = 0;
    const hand = () => { lastHand = performance.now(); };
    const rest = () => { clearTimeout(nap); nap = setTimeout(() => { if (!tourRef.current) { asleep = true; setSleeping(true); setBubble(null); } }, 30000); };
    const wake = () => { if (asleep) { asleep = false; setSleeping(false); api.current.say("I’m up. I wasn’t asleep. I was charging.", "idle", 4000); api.current.hop(30); } rest(); };
    const onMove = (e: PointerEvent) => {
      px = e.clientX; py = e.clientY; wake();
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const { x, y } = pos.current, s = size();
        const dx = px - (x + s / 2), dy = py - (y + s * 0.3), d = Math.hypot(dx, dy) || 1;
        if (pupils.current) pupils.current.style.transform = `translate(${(dx / d) * 2.6}px, ${(dy / d) * 2.6}px)`;
      });
    };
    const onScroll = () => {
      wake();
      const now = performance.now(), v = (Math.abs(scrollY - lastY) / Math.max(1, now - lastT)) * 1000;
      lastY = scrollY; lastT = now;
      // only when a person is flinging the page, not when the site scrolls itself
      if (v > 7000 && now - lastHand < 250 && now > cool && !tourRef.current && store.get(KEY_HIDDEN) !== "1") { cool = now + 25000; api.current.say("Whoa, slow down! I can’t read that fast.", "idle", 3500); api.current.hop(50); }
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("keydown", wake);
    addEventListener("wheel", hand, { passive: true });
    addEventListener("touchmove", hand, { passive: true });
    rest();
    return () => { removeEventListener("pointermove", onMove); removeEventListener("scroll", onScroll); removeEventListener("keydown", wake); removeEventListener("wheel", hand); removeEventListener("touchmove", hand); cancelAnimationFrame(raf); clearTimeout(nap); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!stops.length) return null;
  const talking = !!bubble && typed < bubble.text.length;
  const s = stops[step];

  if (hidden) {
    return (
      <button type="button" onClick={() => api.current.show()} className="press fixed bottom-24 right-0 z-[60] border border-r-0 border-ink bg-sheet px-3 py-2 font-mono text-sm shadow-[3px_3px_0_var(--ink)] md:bottom-6">
        RC-01
      </button>
    );
  }

  const tapRobot = () => {
    if (justDragged.current) { justDragged.current = false; return; }
    if (tour) return;
    const now = Date.now();
    pokes.current = [...pokes.current.filter((t) => now - t < 2500), now];
    if (pokes.current.length >= 5) { pokes.current = []; say("Okay, okay! Stop poking me. Here, have a dance.", "idle"); dance(); return; }
    if (bubble?.kind === "menu") setBubble(null);
    else { say("I’m RC-01. I know this site inside out. What do you need?", "menu"); hop(26); }
  };

  return (
    <div ref={outer} className="guide pointer-events-none fixed left-0 top-0 z-[60]" style={{ transform: "translate3d(-200px,-200px,0)", visibility: ready ? "visible" : "hidden" }}>
      {/* speech bubble */}
      {bubble && !flying && !dragging && (
        <div
          className={`guide-bubble pointer-events-auto absolute bottom-[calc(100%+14px)] w-[min(340px,calc(100vw-28px))] border-[1.5px] border-ink bg-sheet p-4 shadow-[4px_4px_0_var(--ink)] ${side === "r" ? "right-0" : "left-0"}`}
          role={bubble.kind === "tour" ? "dialog" : undefined}
          aria-label={bubble.kind === "tour" ? `Site tour, stop ${step + 1} of ${stops.length}` : undefined}
        >
          <span aria-hidden="true" className={`absolute -bottom-[9px] size-4 rotate-45 border-b-[1.5px] border-r-[1.5px] border-ink bg-sheet ${side === "r" ? "right-8" : "left-8"}`} />
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-xs text-ink-2">
              <ScrambleText key={bubble.text} text={bubble.kind === "tour" ? `RC-01 // stop ${step + 1} of ${stops.length}` : bubble.kind === "answer" || bubble.kind === "ask" ? "RC-01 // relaying REV" : "RC-01 // site guide"} scrambleSpeed={28} />
            </p>
            <button type="button" onClick={() => (tour ? end() : setBubble(null))} aria-label={tour ? "End the tour" : "Close"} className="press -m-2 grid size-9 place-items-center hover:text-uv"><X className="size-4" /></button>
          </div>
          <p className="mt-1 text-[15px] leading-snug text-ink">
            <span aria-hidden="true">{bubble.text.slice(0, typed)}</span>
            <span aria-hidden="true" className="opacity-0">{bubble.text.slice(typed)}</span>
          </p>
          <p className="sr-only" aria-live="polite">{bubble.text}</p>

          {bubble.kind === "tour" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {step > 0 && <button type="button" onClick={() => go(step - 1)} className="btn btn-line min-h-10 px-3 text-sm">Back</button>}
              <button ref={nextBtn} type="button" onClick={next} className="btn min-h-10 px-3 text-sm">{s?.end ? "Finish" : s?.next ? s.nextLabel : "Next"}</button>
            </div>
          )}

          {bubble.kind === "menu" && (
            <>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={begin} className="btn min-h-10 justify-center px-3 text-sm">Take the tour</button>
                <button type="button" onClick={openAsk} className="btn btn-line min-h-10 justify-center px-3 text-sm">Ask me</button>
                <button type="button" onClick={surprise} className="btn btn-line min-h-10 justify-center px-3 text-sm">Surprise me</button>
                <button type="button" onClick={() => { setBubble(null); window.dispatchEvent(new Event("giis:command")); }} className="btn btn-line min-h-10 justify-center px-3 text-sm">Jump to…</button>
                <button type="button" onClick={() => { say("Beep. Boop. Beep-beep boop.", "idle"); dance(); }} className="btn btn-line min-h-10 justify-center px-3 text-sm">Dance</button>
                <button type="button" onClick={hide} className="btn btn-line min-h-10 justify-center px-3 text-sm">Hide me</button>
              </div>
              <p className="mt-3 text-xs text-ink-2">Tip: drag me anywhere, or press <kbd className="border border-rule px-1 font-mono">/</kbd> to jump around the site.</p>
            </>
          )}

          {bubble.kind === "ask" && (
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(question); }}>
              <label htmlFor="rc-ask" className="sr-only">Your question</label>
              <input ref={askInput} id="rc-ask" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={280} autoComplete="off" placeholder="How do I join?" className="min-h-10 min-w-0 flex-1 border-[1.5px] border-ink bg-paper px-3 text-sm outline-none focus:border-uv" />
              <button type="submit" disabled={busy || !question.trim()} aria-label="Send" className="press grid size-10 place-items-center bg-uv text-uv-ink disabled:opacity-40"><ArrowUp className="size-4" /></button>
            </form>
          )}

          {bubble.kind === "answer" && !busy && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={openAsk} className="btn min-h-10 px-3 text-sm">Ask another</button>
              <button type="button" onClick={() => setBubble(null)} className="btn btn-line min-h-10 px-3 text-sm">Thanks</button>
            </div>
          )}
        </div>
      )}

      {/* zzz while dozing */}
      {sleeping && (
        <span aria-hidden="true" className="guide-zzz pointer-events-none absolute -top-6 right-0 font-display text-xl font-black text-uv">z<span>z</span><span>z</span></span>
      )}

      {/* the robot */}
      <div ref={hopper} className="origin-bottom">
        <button
          type="button"
          onClick={tapRobot}
          onPointerDown={(e) => {
            if (tour || e.button !== 0) return;
            drag.current = { sx: e.clientX, sy: e.clientY, ox: e.clientX - pos.current.x, oy: e.clientY - pos.current.y, moved: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
            if (!d.moved) { d.moved = true; setDragging(true); setSleeping(false); }
            const x = e.clientX - d.ox, y = Math.max(64, Math.min(floorY(), e.clientY - d.oy));
            pos.current = { x, y };
            if (outer.current) outer.current.style.transform = tf(x, y);
          }}
          onPointerUp={() => {
            const d = drag.current;
            drag.current = null;
            if (!d?.moved) return;
            justDragged.current = true;
            setDragging(false);
            fall(pos.current.x);
            setTimeout(() => say(pick(DROP_LINES), "idle", 3500), 300);
          }}
          onPointerCancel={() => { drag.current = null; setDragging(false); }}
          aria-label="RC-01, the site guide. Opens its menu."
          className={`guide-bot pointer-events-auto block touch-none ${dragging ? "is-dragging" : ""}`}
          style={{ width: "var(--bot)", height: "calc(var(--bot) * 1.1)" }}
        >
          <svg viewBox="0 0 100 110" className="size-full overflow-visible" aria-hidden="true">
            <path d="M50 16 V6" stroke="var(--ink)" strokeWidth="3.5" />
            <circle cx="50" cy="6" r="5.5" fill={sleeping ? "var(--ink-3)" : "var(--uv)"} stroke="var(--ink)" strokeWidth="2.5" className={sleeping ? "" : "robot-ping"} />
            <rect x="11" y="28" width="8" height="18" rx="2" fill="var(--uv)" stroke="var(--ink)" strokeWidth="2.5" />
            <rect x="81" y="28" width="8" height="18" rx="2" fill="var(--uv)" stroke="var(--ink)" strokeWidth="2.5" />
            <rect x="17" y="15" width="66" height="47" rx="9" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3.5" />
            <rect x="24" y="22" width="52" height="33" rx="6" fill="var(--ink)" />
            {sleeping ? (
              <g stroke="var(--paper)" strokeWidth="3" strokeLinecap="round" fill="none"><path d="M34 37 q6 4 12 0" /><path d="M54 37 q6 4 12 0" /></g>
            ) : (
              <>
                <circle cx="40" cy="36" r={dragging ? 8 : 6.5} fill="var(--paper)" />
                <circle cx="60" cy="36" r={dragging ? 8 : 6.5} fill="var(--paper)" />
                <g ref={pupils} style={{ transition: "transform 120ms ease-out" }}>
                  <circle cx="40" cy="36" r={dragging ? 2.4 : 3.2} fill="var(--uv)" />
                  <circle cx="60" cy="36" r={dragging ? 2.4 : 3.2} fill="var(--uv)" />
                </g>
              </>
            )}
            {dragging ? <ellipse cx="50" cy="48" rx="4" ry="4" fill="var(--paper)" />
              : talking && typed % 4 < 2 ? <ellipse cx="50" cy="48" rx="5" ry="3.2" fill="var(--paper)" />
              : sleeping ? <path d="M45 48 h10" stroke="var(--paper)" strokeWidth="2.6" strokeLinecap="round" />
              : <path d="M43 46 q7 5 14 0" fill="none" stroke="var(--paper)" strokeWidth="2.6" strokeLinecap="round" />}
            <rect x="44" y="61" width="12" height="5" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.5" />
            <g className={talking || bubble?.kind === "menu" || dragging ? "guide-wave" : ""} style={{ transformBox: "fill-box", transformOrigin: "0% 100%" }}>
              <path d="M70 72 l12 -12" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
            </g>
            <g className={dragging ? "guide-wave" : ""} style={{ transformBox: "fill-box", transformOrigin: "100% 0%" }}>
              <path d="M30 72 l-10 12" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
            </g>
            <rect x="29" y="65" width="42" height="27" rx="4" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3.5" />
            <circle cx="50" cy="78" r="4" fill="var(--uv)" className={sleeping ? "" : "robot-led"} />
            <rect x="22" y="92" width="56" height="16" rx="8" fill="var(--ink)" />
            {[32, 44, 56, 68].map((x) => <circle key={x} cx={x} cy="100" r="3" fill="var(--paper)" />)}
          </svg>
        </button>
      </div>
    </div>
  );
}
