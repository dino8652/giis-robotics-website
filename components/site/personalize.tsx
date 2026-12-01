"use client";

import { Check, Trophy, Wrench, Handshake, BookOpen, Eye, Mail, CalendarCheck, BellOff } from "lucide-react";
import { FINISH_OPTIONS, EMBLEM_OPTIONS } from "@/components/site/glass-pass";

// Pickers shared by the sign-up flow and the account page, so both look and behave the same.

export const INVOLVEMENT_OPTIONS = [
  { id: "compete", label: "Compete", note: "Enter events as a team", icon: Trophy },
  { id: "build", label: "Build", note: "Help make robots and gliders", icon: Wrench },
  { id: "volunteer", label: "Volunteer", note: "Help run an event on the day", icon: Handshake },
  { id: "workshops", label: "Workshops", note: "Learn the basics, hands on", icon: BookOpen },
  { id: "watch", label: "Watch", note: "Come and see what we build", icon: Eye },
] as const;

export const EMAIL_PREF_OPTIONS = [
  { id: "weekly", label: "Weekly newsletter and event alerts", note: "One short email every Monday, plus a note when sign-ups open for events you picked.", icon: Mail },
  { id: "events", label: "Event alerts only", note: "Nothing weekly. Only emails when sign-ups open for events you picked.", icon: CalendarCheck },
  { id: "none", label: "No emails", note: "Sign-in codes only. You can change this any time.", icon: BellOff },
] as const;

export function FinishPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="font-medium">Card finish</legend>
      <div className="mt-3 flex flex-wrap gap-3">
        {FINISH_OPTIONS.map((f) => {
          const on = value === f.id;
          return (
            <button key={f.id} type="button" aria-pressed={on} aria-label={f.label} onClick={() => onChange(f.id)} className="press group grid justify-items-center gap-1.5">
              <span className={`relative grid size-14 place-items-center rounded-xl transition-shadow ${on ? "shadow-[0_0_0_2px_var(--paper),0_0_0_4px_var(--uv)]" : "shadow-[inset_0_0_0_1px_rgb(0_0_0/.25)] group-hover:shadow-[0_0_0_2px_var(--paper),0_0_0_3px_var(--ink)]"}`} style={{ background: f.swatch }}>
                {on && <Check className="size-5 text-white drop-shadow" aria-hidden="true" />}
              </span>
              <span className={`text-xs ${on ? "font-semibold text-ink" : "text-ink-3"}`}>{f.label}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function EmblemPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="font-medium">Emblem</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {EMBLEM_OPTIONS.map(({ id, label, Icon }) => {
          const on = value === id;
          return (
            <button key={id} type="button" aria-pressed={on} aria-label={label} title={label} onClick={() => onChange(id)} className={`press grid size-12 place-items-center border transition-colors ${on ? "border-uv bg-uv text-uv-ink" : "border-ink/25 bg-paper hover:border-ink"}`}>
              <Icon className="size-5" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function InvolvementPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {INVOLVEMENT_OPTIONS.map((x) => {
        const on = value.includes(x.id);
        const Icon = x.icon;
        return (
          <button key={x.id} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((i) => i !== x.id) : [...value, x.id])} className={`press flex items-start gap-3 border p-3.5 text-left transition-colors ${on ? "border-uv bg-uv-soft" : "border-ink/25 bg-paper hover:border-ink"}`}>
            <Icon className={`mt-0.5 size-5 shrink-0 ${on ? "text-uv" : "text-ink-2"}`} aria-hidden="true" />
            <span className="min-w-0"><span className="block font-semibold">{x.label}</span><span className="block text-sm text-ink-3">{x.note}</span></span>
            <span className={`ml-auto grid size-5 shrink-0 place-items-center border ${on ? "border-uv bg-uv text-uv-ink" : "border-ink/30"}`} aria-hidden="true">{on && <Check className="size-3.5" />}</span>
          </button>
        );
      })}
    </div>
  );
}

export function EmailPrefPicker({ value, onChange, hideNone = false }: { value: string; onChange: (id: "weekly" | "events" | "none") => void; hideNone?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Which emails you get" className="grid gap-2">
      {EMAIL_PREF_OPTIONS.filter((o) => !(hideNone && o.id === "none")).map((o) => {
        const on = value === o.id;
        const Icon = o.icon;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.id)} className={`press flex items-start gap-3 border p-3.5 text-left transition-colors ${on ? "border-uv bg-uv-soft" : "border-ink/25 bg-paper hover:border-ink"}`}>
            <Icon className={`mt-0.5 size-5 shrink-0 ${on ? "text-uv" : "text-ink-2"}`} aria-hidden="true" />
            <span className="min-w-0"><span className="block font-semibold">{o.label}</span><span className="block text-sm text-ink-3">{o.note}</span></span>
            <span className={`ml-auto mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${on ? "border-uv" : "border-ink/30"}`} aria-hidden="true">{on && <span className="size-2.5 rounded-full bg-uv" />}</span>
          </button>
        );
      })}
    </div>
  );
}
