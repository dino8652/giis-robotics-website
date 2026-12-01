"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { useAccount } from "@/components/site/auth";

const EVENTS = [["rwcc", "RWCC Circuit Cruisers"], ["pinnacle", "Pinnacle Event"], ["workshop", "Workshop"]] as const;

// Shown only to signed-in crew: one tap checks the pass holder in to today's event.
export function CheckIn({ token, initial }: { token: string; initial: string[] }) {
  const { account } = useAccount();
  const [done, setDone] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  if (account?.tier !== "crew") return null;
  const today = new Date().toISOString().slice(0, 10);

  async function go(event: string) {
    setBusy(event); setMsg("");
    const r = await fetch("/api/pass/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, event }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (j.ok) { setDone(j.checkins); setMsg(j.already ? "Already checked in today." : "Checked in."); } else setMsg(j.error || "Something went wrong.");
  }
  return (
    <section className="mt-10 border border-uv bg-uv-soft p-5" aria-labelledby="ci-h">
      <h2 id="ci-h" className="font-display text-xl font-black tracking-[-0.02em]">Crew check-in</h2>
      <p className="mt-1 text-sm text-ink-2">Signed in as crew. Tap the event happening now.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {EVENTS.map(([k, label]) => {
          const on = done.includes(`${k}@${today}`);
          return <button key={k} type="button" disabled={!!busy || on} onClick={() => go(k)} className={`press flex h-14 items-center justify-center gap-2 border text-sm font-semibold ${on ? "border-uv bg-uv text-uv-ink" : "border-ink bg-paper hover:bg-ink hover:text-paper"}`}>{busy === k ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : on ? <Check className="size-4" aria-hidden="true" /> : null}{label}</button>;
        })}
      </div>
      <p aria-live="polite" className="mt-3 min-h-6 text-sm font-medium">{msg}</p>
    </section>
  );
}
