"use client";

import { useRef, useState } from "react";
import { ShimmerSkeleton } from "@/components/unlumen-ui/shimmer-skeleton";
import { ArrowUp } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string; sig?: string };

// Ask REV inline: the same agent as the terminal, answering in a sentence or two.
export function AskRev({ placeholder, intro, suggestions = [] }: { placeholder: string; intro: string; suggestions?: string[] }) {
  const [answer, setAnswer] = useState(intro);
  const [busy, setBusy] = useState(false);
  const [acted, setActed] = useState(false);
  const [q, setQ] = useState("");
  const history = useRef<Msg[]>([]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setBusy(true); setActed(false); setAnswer("REV is thinking…");
    try {
      const r = await fetch("/api/rev", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: text, history: history.current.slice(-6) }) });
      const j = await r.json().catch(() => ({}));
      const out = String(j.answer || (r.status === 429 ? "Too many questions. Try again in a few minutes." : "No signal. Try again.")).replace(/`([^`]+)`/g, "$1");
      history.current.push({ role: "user", content: text }, { role: "assistant", content: String(j.answer || out), sig: j.sig });
      setAnswer(out);
      setActed(Array.isArray(j.actions) && j.actions.length > 0);
    } catch { setAnswer("No signal. Check your connection and try again."); }
    setBusy(false);
  }

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); setQ(""); }} className="flex items-center gap-2 rounded-2xl border border-border bg-background/60 p-2 focus-within:border-ring">
        <label htmlFor="ask-q" className="sr-only">Ask REV a question</label>
        <input id="ask-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={280} placeholder={placeholder} autoComplete="off" className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base outline-none placeholder:text-muted-foreground" />
        <button type="submit" disabled={busy || !q.trim()} aria-label="Ask" className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground text-background transition active:scale-95 disabled:opacity-40">
          <ArrowUp className="size-5" />
        </button>
      </form>
      {suggestions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => ask(s)} className="border border-border px-3 py-1.5 text-sm text-muted-foreground transition hover:border-foreground/30 hover:text-foreground">{s}</button>
          ))}
        </div>
      )}
      <p className={`mt-4 min-h-[3.5rem] text-lg leading-relaxed ${busy ? "text-muted-foreground" : ""}`} aria-live="polite">
        {busy && !answer ? <span className="grid gap-2" aria-label="REV is thinking"><ShimmerSkeleton className="h-4 w-11/12" /><ShimmerSkeleton className="h-4 w-2/3" /></span> : answer}
        {acted && <> <a href="/" className="underline underline-offset-4">Open the terminal to see it.</a></>}
      </p>
    </div>
  );
}
