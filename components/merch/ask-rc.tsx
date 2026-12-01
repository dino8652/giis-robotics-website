"use client";

import { Bot } from "lucide-react";
import { guide } from "@/components/site/command";

// Quick merch questions answered by RC-01, the site's robot guide (it asks REV, which knows the
// prices, sizes and timing straight from lib/merch/config.ts).
const QUESTIONS = ["Which size should I get?", "When will my order be ready?", "Can I put my own drawing on the back?", "How do I pay?"];

export function AskRc({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="ask-rc" className={`border border-ink/15 bg-sheet p-4 ${className}`}>
      <h2 id="ask-rc" className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[.14em] text-uv"><Bot className="size-4" aria-hidden="true" />Ask RC-01</h2>
      <p className="mt-1.5 text-sm text-ink-2">Questions about sizes, timing or your design? The club’s robot answers in seconds.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {QUESTIONS.map((q) => (
          <button key={q} type="button" onClick={() => guide(`ask:${q}`)} className="min-h-9 rounded-full border border-ink/20 bg-white px-3 text-left text-xs transition-colors hover:border-uv hover:text-uv">{q}</button>
        ))}
        <button type="button" onClick={() => guide("ask")} className="min-h-9 rounded-full bg-ink px-3 text-xs font-medium text-paper transition-colors hover:bg-uv">Ask something else</button>
      </div>
    </section>
  );
}
