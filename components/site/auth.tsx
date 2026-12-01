"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Cpu, CalendarDays, PenTool, HelpCircle, Wrench, Code2, Camera, Plane, Box, Mail, GraduationCap, Users, BookOpen, Sparkles, UserRound, Loader2, LogOut, ChevronDown, Ticket, Bell, Settings, ShoppingBag } from "lucide-react";
import { site } from "@/lib/site";
import { Slider } from "@/components/unlumen-ui/slider";
import { Switch } from "@/components/unlumen-ui/switch";
import { GlowButton } from "@/components/unlumen-ui/glow";
import { ScrambleText } from "@/components/unlumen-ui/scramble-text";
import { Shine } from "@/components/unlumen-ui/primitives/effects/shine";
import { GlassPass } from "@/components/site/glass-pass";
import { FinishPicker, EmblemPicker, InvolvementPicker, EmailPrefPicker } from "@/components/site/personalize";
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from "@/components/ui/input-otp";

// Where to go after signing in: a same-site path from ?next= (e.g. /merch to finish an order), else the account.
function nextPath(fallback: string) {
  if (typeof window === "undefined") return fallback;
  const n = new URLSearchParams(window.location.search).get("next") || "";
  return /^\/(?![\/\\])[\w\-./#?=&%]*$/.test(n) ? n : fallback;
}

// ---------- shared data

export type Role = "student" | "parent" | "teacher" | "alumni" | "other";
export type Account = {
  email: string; firstName: string; lastName: string; role: Role | null; grade: number | null; interests: string[];
  experience: number; hours: number; firstEvent: string; events: string[]; newsletter: boolean; memberId: string; joinedAt: string; complete: boolean;
  passId: string; tier: "member" | "crew"; passIssued: string; checkins: string[]; finish: string; emblem: string; involvement: string[]; emailPref: "weekly" | "events" | "none"; pass?: string | null; cardNo?: string; auth?: string; validThru?: string;
};
export const ROLES: { id: Role; label: string; icon: typeof Cpu }[] = [
  { id: "student", label: "Student", icon: GraduationCap },
  { id: "parent", label: "Parent", icon: Users },
  { id: "teacher", label: "Teacher", icon: BookOpen },
  { id: "alumni", label: "Alumni", icon: Sparkles },
  { id: "other", label: "Just curious", icon: UserRound },
];
export const INTERESTS: { id: string; label: string; note: string; icon: typeof Cpu }[] = [
  { id: "builds", label: "Robot builds", note: "Motors, sensors, solder", icon: Wrench },
  { id: "electronics", label: "Electronics", note: "Arduino, circuits, sensors", icon: Cpu },
  { id: "code", label: "Code", note: "Programming robots and scoring", icon: Code2 },
  { id: "aero", label: "Gliders and flight", note: "Aerodynamics and flight", icon: Plane },
  { id: "cad", label: "CAD and 3D printing", note: "Design parts, print them", icon: Box },
  { id: "design", label: "Design", note: "Posters, brand, layouts", icon: PenTool },
  { id: "media", label: "Photo and video", note: "Reels, event coverage", icon: Camera },
  { id: "events", label: "Event days", note: "How a race day comes together", icon: CalendarDays },
  { id: "unsure", label: "A bit of everything", note: "Surprise me", icon: HelpCircle },
];
const EXP = ["Never touched a robot", "Tinkered a bit", "Built something that works", "Competed before"];
const GRADES = [6, 7, 8, 9, 10, 11, 12];
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

export function firstEventFor(role: Role | null, grade: number | null, exp: number) {
  const rwccOk = role === "student" && grade !== null && grade <= 10;
  return "RWCC Circuit Cruisers";
}

// ---------- the signed-in account, shared by every component on the page

let current: { loaded: boolean; account: Account | null; email: string | null } = { loaded: false, account: null, email: null };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export function setAccount(a: Account | null, email?: string | null) { current = { loaded: true, account: a, email: email ?? a?.email ?? null }; emit(); }
let inflight: Promise<void> | null = null;
export function refreshAccount() {
  inflight ||= fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()).then((j) => setAccount(j.signedIn ? j.account : null, j.email)).catch(() => setAccount(null)).finally(() => { inflight = null; });
  return inflight;
}
export function useAccount() {
  const snap = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current, () => current);
  useEffect(() => { if (!current.loaded) refreshAccount(); }, []);
  return snap;
}
export async function signOut() { await fetch("/api/auth/signout", { method: "POST" }); setAccount(null); }

// ---------- the Club Pass (the glass card lives in glass-pass.tsx)

export function ClubPass({ name, role, grade, memberId, since, live = false, token, tier = "member", className, cardNo, auth, validThru, bare, finish, emblem }: { name: string; role: Role | null; grade: number | null; finish?: string; emblem?: string; memberId?: string; since?: string; interests?: string[]; live?: boolean; token?: string | null; tier?: "member" | "crew"; className?: string; cardNo?: string; auth?: string; validThru?: string; bare?: boolean }) {
  const roleLabel = tier === "crew" ? "Club crew" : ROLES.find((r) => r.id === role)?.label || "Reader";
  return <GlassPass name={name} tier={tier} roleLine={`${roleLabel}${role === "student" && grade ? ` · Grade ${grade}` : ""}`} passId={live ? undefined : memberId} token={live ? null : token} since={since} finish={finish} emblem={emblem} live={live} className={className} cardNo={live ? undefined : cardNo} auth={live ? undefined : auth} validThru={validThru} bare={bare} />;
}

// ---------- the sign-in / sign-up flow

type Step = "email" | "code" | "you" | "grade" | "interests" | "involve" | "style" | "confirm";
export type Draft = { firstName: string; lastName: string; role: Role | null; grade: number | null; exp: number; hours: number; interests: string[]; involvement: string[]; finish: string; emblem: string; emailPref: "weekly" | "events" | "none"; consent: boolean; guardian: boolean };
const blank: Draft = { firstName: "", lastName: "", role: null, grade: null, exp: 0, hours: 2, interests: [], involvement: [], finish: "titanium", emblem: "bot", emailPref: "weekly", consent: false, guardian: false };

export function AuthFlow({ onDraft }: { onDraft?: (d: Draft) => void }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { account, loaded } = useAccount();
  const [step, setStep] = useState<Step>("email");
  const [dir, setDir] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [d, setD] = useState<Draft>(blank);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);
  const honey = useRef<HTMLInputElement>(null);
  const finishing = useRef(false);

  useEffect(() => { onDraft?.(d); }, [d, onDraft]);
  useEffect(() => { if (resendIn <= 0) return; const t = setTimeout(() => setResendIn((n) => n - 1), 1000); return () => clearTimeout(t); }, [resendIn]);
  // Already signed in with a finished profile: go to the account. Signed in but unfinished: continue the profile.
  useEffect(() => {
    if (!loaded || !account || finishing.current) return;
    if (account.complete) router.replace(nextPath("/account"));
    else if (step === "email" || step === "code") { setEmail(account.email); setD((x) => ({ ...x, firstName: account.firstName || x.firstName })); setStep("you"); }
  }, [loaded, account, router, step]);

  const set = (p: Partial<Draft>) => { setErr(""); setD((x) => ({ ...x, ...p })); };
  const student = d.role === "student";
  const under13 = student && d.grade !== null && d.grade <= 7;
  const profile: Step[] = ["you", ...(student ? (["grade"] as Step[]) : []), "interests", "involve", "style", "confirm"];
  const go = (s: Step, back = false) => { setErr(""); setDir(back ? -1 : 1); setStep(s); };
  const nextProfile = () => go(profile[profile.indexOf(step) + 1]);
  const prevProfile = () => go(profile[profile.indexOf(step) - 1], true);

  async function post(url: string, body: object, method = "POST") {
    setBusy(true); setErr("");
    try {
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (j.reauth) { await signOut(); setEmail(""); setStep("email"); }
      if (!r.ok || !j.ok) { setErr(j.error || "Something went wrong. Try again."); return null; }
      return j;
    } catch { setErr("No connection. Check your internet and try again."); return null; } finally { setBusy(false); }
  }
  async function sendCode() {
    if (!EMAIL.test(email.trim())) return setErr("Enter a working email.");
    const j = await post("/api/auth/start", { email: email.trim(), company: honey.current?.value || "" });
    if (j) { setDevCode(j.devCode || null); setCode(""); setResendIn(30); go("code"); }
  }
  async function verify(c = code) {
    const j = await post("/api/auth/verify", { code: c });
    if (!j) { setCode(""); return; }
    setAccount(j.account, j.email);
    if (!j.isNew) { finishing.current = true; router.push(nextPath("/account")); }
    else { if (j.account?.firstName) set({ firstName: j.account.firstName }); go("you"); }
  }
  async function finish() {
    if (!d.consent) return setErr("Tick the box to say it’s OK for us to email you.");
    if (under13 && !d.guardian) return setErr("Ask a parent, then tick the parent box.");
    const j = await post("/api/account", {
      firstName: d.firstName.trim(), lastName: d.lastName.trim(), role: d.role, grade: student ? d.grade : null, experience: student ? d.exp : 0, hours: student ? d.hours : 0,
      interests: d.interests, involvement: d.involvement, finish: d.finish, emblem: d.emblem, emailPref: d.emailPref, firstEvent: firstEventFor(d.role, d.grade, d.exp), consent: true, guardian: d.guardian,
    }, "PATCH");
    if (j) { finishing.current = true; setAccount(j.account); router.push(nextPath("/account?welcome=1")); }
  }

  const fade = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, x: dir * 32, filter: "blur(4px)" },
    animate: { opacity: 1, x: 0, filter: "blur(0px)" },
    exit: reduce ? { opacity: 0 } : { opacity: 0, x: dir * -32, filter: "blur(4px)" },
    transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] as const },
  };
  const inProfile = profile.includes(step);
  const input = "h-12 w-full border border-ink bg-paper px-4 text-lg outline-none transition-shadow focus-visible:shadow-[0_0_0_3px_var(--uv)]";

  return (
    <div className="w-full">
      {inProfile && (
        <ol className="mb-6 flex gap-2" aria-label="Profile progress">
          {profile.map((s, i) => <li key={s} className="h-1 flex-1 overflow-hidden bg-rule" aria-current={s === step ? "step" : undefined}><motion.div className="h-full bg-uv" initial={false} animate={{ scaleX: i <= profile.indexOf(step) ? 1 : 0 }} style={{ originX: 0 }} /></li>)}
        </ol>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.form key={step} {...fade} method="post" action="/join" noValidate onSubmit={(e) => {
          e.preventDefault();
          if (step === "email") sendCode();
          else if (step === "code") verify();
          else if (step === "you") (d.firstName.trim() && d.role ? nextProfile() : setErr(d.firstName.trim() ? "Pick one." : "Add your first name."));
          else if (step === "grade") (d.grade !== null ? nextProfile() : setErr("Pick your grade."));
          else if (step === "interests") (d.interests.length ? nextProfile() : setErr("Pick at least one."));
          else if (step === "involve" || step === "style") nextProfile();
          else finish();
        }}>
          <input ref={honey} name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />

          {step === "email" && (<>
            <h1 className="font-display text-[clamp(2.1rem,3.6vw,3.1rem)] font-black leading-[0.95] tracking-[-0.04em] text-balance">Sign in or join.</h1>
            <p className="mt-3 text-lg text-ink-2">No password. We email you a 6-digit code.</p>
            <label htmlFor="auth-email" className="mt-8 block font-medium">Email</label>
            <div className="relative mt-2">
              <Mail className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-3" aria-hidden="true" />
              <input id="auth-email" type="email" inputMode="email" autoComplete="email" autoFocus value={email} onChange={(e) => { setErr(""); setEmail(e.target.value.slice(0, 254)); }} placeholder="you@example.com" className={`${input} h-14 pl-12`} />
            </div>
            <GlowButton type="submit" disabled={busy} mode="breathe" colors={["#5b21f0", "#8b5cf6", "#c4b5fd"]} blur="medium" duration={4} wrapperClassName="mt-5 w-full" className="h-14 w-full rounded-none bg-uv text-base font-semibold text-uv-ink hover:bg-ink">
              {busy ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Sending your code…</> : <>Email me a code <ArrowRight className="size-4" aria-hidden="true" /></>}
            </GlowButton>
            <p className="mt-5 text-sm text-ink-3">New here? The same button creates your account. By continuing you agree we can email you about sign-in; the newsletter is your choice on the next screens.</p>
          </>)}

          {step === "code" && (<>
            <button type="button" onClick={() => go("email", true)} className="mb-6 inline-flex items-center gap-2 text-sm text-ink-2 hover:text-uv"><ArrowLeft className="size-4" aria-hidden="true" /> Use a different email</button>
            <h1 className="font-display text-[clamp(2.2rem,4.6vw,3.6rem)] font-black leading-[0.92] tracking-[-0.04em]">Check your email.</h1>
            <p className="mt-3 text-lg text-ink-2">We sent a 6-digit code to <b className="text-ink">{email.trim()}</b>. It works for 10 minutes.</p>
            <div className="mt-8">
              <InputOTP maxLength={6} value={code} onChange={(v) => { setErr(""); setCode(v); if (v.length === 6) verify(v); }} autoFocus inputMode="numeric" pattern="^[0-9]*$" aria-label="6-digit code" containerClassName="gap-3">
                <InputOTPGroup className="gap-2">{[0, 1, 2].map((i) => <InputOTPSlot key={i} index={i} className="size-14 rounded-none! border border-ink bg-paper font-mono text-2xl font-bold first:rounded-none! last:rounded-none! data-[active=true]:border-uv data-[active=true]:ring-[3px] data-[active=true]:ring-uv/40" />)}</InputOTPGroup>
                <InputOTPSeparator />
                <InputOTPGroup className="gap-2">{[3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className="size-14 rounded-none! border border-ink bg-paper font-mono text-2xl font-bold first:rounded-none! last:rounded-none! data-[active=true]:border-uv data-[active=true]:ring-[3px] data-[active=true]:ring-uv/40" />)}</InputOTPGroup>
              </InputOTP>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button type="submit" disabled={busy || code.length < 6} className="btn btn-uv disabled:opacity-50">{busy ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Checking…</> : <>Continue <ArrowRight className="size-4" aria-hidden="true" /></>}</button>
              <button type="button" disabled={resendIn > 0 || busy} onClick={sendCode} className="text-sm font-medium text-uv disabled:text-ink-3">{resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}</button>
            </div>
            <p className="mt-4 text-sm text-ink-3">Can’t find it? Check Spam or Promotions.</p>
            {devCode && <p className="mt-4 border border-dashed border-uv bg-uv-soft p-3 font-mono text-sm">Dev mode: the email couldn’t be sent (domain not verified yet). Your code is <b className="tracking-[.2em]">{devCode}</b>.</p>}
          </>)}

          {step === "you" && (<>
            <p className="font-mono text-xs uppercase tracking-[.08em] text-uv"><ScrambleText text="signed in · set up your pass" scrambleSpeed={30} /></p>
            <h1 className="mt-2 font-display text-[clamp(2rem,4.2vw,3.2rem)] font-black leading-[0.92] tracking-[-0.04em]">Who’s joining?</h1>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2"><span className="font-medium">First name</span><input value={d.firstName} onChange={(e) => set({ firstName: e.target.value.slice(0, 40) })} autoComplete="given-name" autoFocus className={input} /></label>
              <label className="grid gap-2"><span className="font-medium">Last name <span className="text-ink-3">(optional)</span></span><input value={d.lastName} onChange={(e) => set({ lastName: e.target.value.slice(0, 40) })} autoComplete="family-name" className={input} /></label>
            </div>
            <fieldset className="mt-8"><legend className="font-medium">I’m a…</legend>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {ROLES.map((r) => { const on = d.role === r.id; const Icon = r.icon; return <button key={r.id} type="button" aria-pressed={on} onClick={() => set({ role: r.id })} className={`press flex h-20 flex-col items-center justify-center gap-1.5 border text-sm font-semibold transition-colors ${on ? "border-uv bg-uv text-uv-ink" : "border-ink/25 bg-paper hover:border-ink"}`}><Icon className="size-5" aria-hidden="true" />{r.label}</button>; })}
              </div>
            </fieldset>
          </>)}

          {step === "grade" && (<>
            <h1 className="font-display text-[clamp(2rem,4.2vw,3.2rem)] font-black leading-[0.92] tracking-[-0.04em]">Where you’re at.</h1>
            <fieldset className="mt-8"><legend className="font-medium">Grade this year</legend>
              <div className="mt-3 flex flex-wrap gap-2">{GRADES.map((g) => <button key={g} type="button" onClick={() => set({ grade: g })} aria-pressed={d.grade === g} className={`press h-12 min-w-14 border px-4 text-lg font-semibold transition-colors ${d.grade === g ? "border-uv bg-uv text-uv-ink" : "border-ink bg-paper hover:bg-uv-soft"}`}>{g}</button>)}</div>
              {d.grade !== null && <p className="mt-3 text-sm text-ink-3">{d.grade <= 10 ? "You can enter RWCC Circuit Cruisers (Grades 6–10)." : "RWCC Circuit Cruisers is Grades 6–10, so you’d come along and help run it."}</p>}
            </fieldset>
            <div className="mt-10 max-w-xl"><Slider value={d.exp} onChange={(v) => set({ exp: v as number })} min={0} max={3} step={1} showSteps label="Experience" formatValue={(v) => EXP[v]} /></div>
            <div className="mt-8 max-w-xl"><Slider value={d.hours} onChange={(v) => set({ hours: v as number })} min={1} max={6} step={1} showSteps label="Hours a week for the club" formatValue={(v) => `${v}${v === 6 ? "+" : ""} h`} /></div>
          </>)}

          {step === "interests" && (<>
            <h1 className="font-display text-[clamp(2rem,4.2vw,3.2rem)] font-black leading-[0.92] tracking-[-0.04em]">What pulls you in?</h1>
            <p className="mt-3 text-ink-2">Pick as many as you like. It helps us choose which events to tell you about.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {INTERESTS.map((x) => { const on = d.interests.includes(x.id); const Icon = x.icon; return (
                <button key={x.id} type="button" aria-pressed={on} onClick={() => set({ interests: on ? d.interests.filter((i) => i !== x.id) : [...d.interests, x.id] })} className={`press flex items-start gap-3 border p-3.5 text-left transition-colors ${on ? "border-uv bg-uv-soft" : "border-ink/25 bg-paper hover:border-ink"}`}>
                  <Icon className={`mt-0.5 size-5 shrink-0 ${on ? "text-uv" : "text-ink-2"}`} aria-hidden="true" />
                  <span className="min-w-0"><span className="block font-semibold">{x.label}</span><span className="block text-sm text-ink-3">{x.note}</span></span>
                  <span className={`ml-auto grid size-5 shrink-0 place-items-center border ${on ? "border-uv bg-uv text-uv-ink" : "border-ink/30"}`} aria-hidden="true">{on && <Check className="size-3.5" />}</span>
                </button>); })}
            </div>
          </>)}

          {step === "involve" && (<>
            <h1 className="font-display text-[clamp(2rem,4.2vw,3.2rem)] font-black leading-[0.92] tracking-[-0.04em]">How do you want to take part?</h1>
            <p className="mt-3 text-ink-2">Pick any that sound like you, or skip. You can change it any time.</p>
            <div className="mt-6"><InvolvementPicker value={d.involvement} onChange={(v) => set({ involvement: v })} /></div>
          </>)}

          {step === "style" && (<>
            <h1 className="font-display text-[clamp(2rem,4.2vw,3.2rem)] font-black leading-[0.92] tracking-[-0.04em]">Make the card yours.</h1>
            <p className="mt-3 text-ink-2">Watch it change on the left.</p>
            <div className="mt-8 grid gap-8"><FinishPicker value={d.finish} onChange={(v) => set({ finish: v })} /><EmblemPicker value={d.emblem} onChange={(v) => set({ emblem: v })} /></div>
          </>)}

          {step === "confirm" && (<>
            <h1 className="font-display text-[clamp(2rem,4.2vw,3.2rem)] font-black leading-[0.92] tracking-[-0.04em]">Last thing.</h1>
            <p className="mt-3 text-ink-2">Which emails would you like?</p>
            <div className="mt-4"><EmailPrefPicker value={d.emailPref} onChange={(v) => set({ emailPref: v })} hideNone /></div>
            <label className="mt-8 flex cursor-pointer items-start gap-4">
              <Switch checked={d.consent} onCheckedChange={(v) => set({ consent: v })} className="mt-0.5" />
              <span><span className="font-semibold">Yes, you can email me what I picked above.</span>
                <span className="mt-1 block text-sm text-ink-3">We use your answers to tell you about the right events, nothing else, and never sell or share them. Turn emails off any time from your account, or write to {site.email} to delete it.</span></span>
            </label>
            {under13 && (
              <label className="mt-5 flex cursor-pointer items-start gap-4 border border-uv bg-uv-soft p-4">
                <Switch checked={d.guardian} onCheckedChange={(v) => set({ guardian: v })} className="mt-0.5" />
                <span><span className="font-semibold">A parent or guardian said yes.</span><span className="mt-1 block text-sm text-ink-2">If you’re under 13, ask them first.</span></span>
              </label>
            )}
          </>)}

          {inProfile && (
            <div className="mt-10 flex flex-wrap items-center gap-3">
              {step !== "you" && <button type="button" onClick={prevProfile} className="btn btn-line"><ArrowLeft className="size-4" aria-hidden="true" /> Back</button>}
              {step === "confirm"
                ? <GlowButton type="submit" disabled={busy} mode="breathe" colors={["#5b21f0", "#8b5cf6", "#c4b5fd"]} blur="medium" duration={4} className="h-12 rounded-none bg-uv px-6 text-base font-semibold text-uv-ink hover:bg-ink">{busy ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Printing your pass…</> : <>Get my Club Pass <ArrowRight className="size-4" aria-hidden="true" /></>}</GlowButton>
                : <button type="submit" className="btn btn-uv">Continue <ArrowRight className="size-4" aria-hidden="true" /></button>}
            </div>
          )}
          <p role="alert" aria-live="assertive" className="mt-3 min-h-6 font-medium text-[#c0262d]">{err}</p>
        </motion.form>
      </AnimatePresence>
    </div>
  );
}

// ---------- the nav button: "Sign in", or your initials once signed in

export function AccountButton() {
  const { account, email, loaded } = useAccount();
  if (!loaded) return <span className="hidden h-9 w-20 md:inline-block" aria-hidden="true" />;
  if (!email) return (
    <Shine color="#ffffff" opacity={0.4} loop loopDelay={3200} duration={900} className="hidden md:inline-block">
      <Link href="/join" className="press inline-flex h-9 items-center gap-1.5 bg-uv px-4 text-sm font-semibold text-uv-ink shadow-[3px_3px_0_var(--ink)] transition-[background-color,box-shadow,transform] hover:bg-ink hover:shadow-[3px_3px_0_var(--uv)]">Sign in <ArrowRight className="size-3.5" aria-hidden="true" /></Link>
    </Shine>
  );
  return <AccountMenu name={account?.firstName || email} />;
}

// The signed-in nav button opens a small menu: account, card, notifications and sign out.
function AccountMenu({ name }: { name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  const items = [
    { href: "/account", label: "Your account", icon: UserRound },
    { href: "/account#card", label: "Your card", icon: Ticket },
    { href: "/account#orders", label: "My orders", icon: ShoppingBag },
    { href: "/account#notify", label: "Notifications", icon: Bell },
    { href: "/account#manage", label: "Data and deletion", icon: Settings },
  ];
  return (
    <div ref={box} className="relative hidden md:block">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label={`Account menu for ${name}`} className="press group inline-flex h-9 items-center gap-2 border border-ink pl-1 pr-2.5 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper">
        <span className="grid size-7 place-items-center bg-uv text-xs font-black text-uv-ink">{name.slice(0, 1).toUpperCase()}</span>
        <span className="max-w-24 truncate">{name}</span>
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.98 }} transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }} style={{ transformOrigin: "top right" }} className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 border border-ink bg-sheet p-1 shadow-[4px_4px_0_var(--ink)]">
            {items.map(({ href, label, icon: Icon }) => (
              <Link key={href} role="menuitem" href={href} onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors hover:bg-uv-soft"><Icon className="size-4 text-uv" aria-hidden="true" />{label}</Link>
            ))}
            <hr className="my-1 border-ink/15" />
            <button type="button" role="menuitem" onClick={async () => { setOpen(false); await signOut(); router.push("/join"); }} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-uv-soft"><LogOut className="size-4 text-uv" aria-hidden="true" />Sign out</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SignOutButton() {
  const router = useRouter();
  return <button type="button" onClick={async () => { await signOut(); router.push("/join"); }} className="btn btn-line"><LogOut className="size-4" aria-hidden="true" /> Sign out</button>;
}
