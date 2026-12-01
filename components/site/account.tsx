"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { Check, Loader2, Pencil, Download, Trash2 } from "lucide-react";
import { site } from "@/lib/site";
import { useAccount, setAccount, ClubPass, SignOutButton, INTERESTS, ROLES, type Account } from "@/components/site/auth";
import { FinishPicker, EmblemPicker, InvolvementPicker, EmailPrefPicker } from "@/components/site/personalize";
import { Switch } from "@/components/unlumen-ui/switch";
import { AnimateCount } from "@/components/unlumen-ui/animate-count";
import { MyOrders } from "@/components/merch/my-orders";
import { ShimmerSkeleton } from "@/components/unlumen-ui/shimmer-skeleton";
import { ScrambleText } from "@/components/unlumen-ui/scramble-text";

const EVENTS = [
  { key: "rwcc", name: "RWCC Circuit Cruisers", when: "1 Dec", note: "The autonomous maze robot, Grades 6–10.", href: "/events#rwcc-circuit-cruisers" },
  { key: "pinnacle", name: "The Pinnacle Event", when: "TBC", note: "The flagship the whole year builds toward.", href: "/events" },
  { key: "workshops", name: "Workshops", when: "Through the year", note: "Build sessions, from basics up.", href: "/events" },
];

async function patch(body: object): Promise<Account | null> {
  const r = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  return r.ok && j.ok ? j.account : null;
}

export function AccountDashboard() {
  const { account, email, loaded } = useAccount();
  const router = useRouter();
  const welcome = useSearchParams().get("welcome") === "1";
  const reduce = useReducedMotion();
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [pf, setPf] = useState({ first: "", last: "", role: "other", grade: null as number | null, guardian: false });
  const [pfErr, setPfErr] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [delText, setDelText] = useState("");
  const [delErr, setDelErr] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { if (loaded && !email) router.replace("/join"); else if (loaded && account && !account.complete) router.replace("/join"); }, [loaded, email, account, router]);
  if (!loaded || !account) return (
    <div className="mx-auto grid max-w-[1320px] gap-10 px-[clamp(16px,3vw,40px)] pb-24 pt-14 lg:grid-cols-[1fr_auto]" aria-busy="true" aria-label="Loading your account">
      <div className="grid content-start gap-4"><ShimmerSkeleton className="h-4 w-40" /><ShimmerSkeleton className="h-20 w-3/4" /><ShimmerSkeleton className="h-5 w-1/2" /></div>
      <ShimmerSkeleton rounded="lg" className="aspect-[1.586] w-[min(520px,90vw)]" />
      <ShimmerSkeleton className="h-80 lg:col-span-2" />
    </div>
  );

  const a = account;
  const save = async (key: string, body: object) => {
    setSaving(key);
    const next = await patch(body);
    setSaving(null);
    if (next) { setAccount(next); setSaved(key); setTimeout(() => setSaved((k) => (k === key ? null : k)), 1600); }
  };
  const toggleEvent = (k: string, on: boolean) => { const events = on ? [...new Set([...a.events, k])] : a.events.filter((e) => e !== k); setAccount({ ...a, events }); save(k, { events }); };
  const change = (key: string, local: Partial<Account>, body: object) => { setAccount({ ...a, ...local }); save(key, body); };
  const startEdit = () => { setPf({ first: a.firstName, last: a.lastName, role: a.role || "other", grade: a.grade, guardian: false }); setPfErr(""); setEditing(true); };
  const saveProfile = async () => {
    if (!pf.first.trim()) return setPfErr("Your first name can’t be empty.");
    if (pf.role === "student" && pf.grade === null) return setPfErr("Pick your grade.");
    setSaving("profile"); setPfErr("");
    const r = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ firstName: pf.first.trim(), lastName: pf.last.trim(), role: pf.role, grade: pf.role === "student" ? pf.grade : null, guardian: pf.guardian }) });
    const j = await r.json().catch(() => ({}));
    setSaving(null);
    if (!r.ok || !j.ok) return setPfErr(j.error || "We couldn’t save that. Try again.");
    setAccount(j.account); setEditing(false);
  };
  const deleteMe = async () => {
    setDeleting(true); setDelErr("");
    const r = await fetch("/api/account", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: delText }) });
    const j = await r.json().catch(() => ({}));
    setDeleting(false);
    if (!r.ok || !j.ok) return setDelErr(j.error || "We couldn’t delete it just now. Try again.");
    setAccount(null); router.push("/join");
  };
  const since = a.joinedAt ? new Date(a.joinedAt).toLocaleDateString("en-SG", { month: "short", year: "numeric" }).toUpperCase() : undefined;

  return (
    <div className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)] pb-24 pt-14">
      {/* header: the pass */}
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="font-mono text-xs uppercase tracking-[.08em] text-uv"><ScrambleText text={welcome ? "pass printed · welcome kit sent" : `member ${a.memberId}`} scrambleSpeed={30} /></p>
          <h1 className="mt-3 font-display text-[clamp(2.8rem,7vw,6.5rem)] font-black leading-[0.88] tracking-[-0.045em]">{welcome ? `You’re in, ${a.firstName}.` : `Hey, ${a.firstName}.`}</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">{welcome ? <>Your welcome kit is on its way to <b className="text-ink">{a.email}</b>. Can’t see it? Check Promotions or Spam. Now pick the events you want to hear about.</> : <>Signed in as <b className="text-ink">{a.email}</b>.</>}</p>
        </div>
        <motion.div initial={reduce || !welcome ? false : { opacity: 0, y: 40, rotate: -6, scale: 0.92 }} animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }} transition={{ type: "spring", duration: 0.9, bounce: 0.35, delay: 0.15 }} className="w-full max-w-[520px] justify-self-center">
          <ClubPass name={`${a.firstName} ${a.lastName}`.trim()} role={a.role} grade={a.grade} finish={a.finish} emblem={a.emblem} memberId={a.passId || a.memberId} since={since} token={a.pass} tier={a.tier} cardNo={a.cardNo} auth={a.auth} validThru={a.validThru} />
          <p className="mt-3 text-center text-sm text-ink-3">Show this QR at any club event to check in.</p>
        </motion.div>
      </div>

      <div className="mt-16"><MyOrders /></div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        {/* events */}
        <section id="notify" className="scroll-mt-24 border border-ink bg-sheet" aria-labelledby="ev-h">
          <div className="flex items-end justify-between gap-4 border-b border-ink p-6">
            <div><h2 id="ev-h" className="font-display text-3xl font-black tracking-[-0.03em]">Notify me about</h2><p className="mt-1 text-ink-2">We’ll email you when sign-ups open. That’s it.</p></div>
            <div className="font-numeral text-3xl font-black text-uv tabular-nums"><AnimateCount>{a.events.length}</AnimateCount></div>
          </div>
          <ul className="divide-y divide-ink/15">
            {EVENTS.map((e) => {
              const on = a.events.includes(e.key);
              const blocked = e.key === "rwcc" && a.role === "student" && !!a.grade && a.grade > 10;
              return (
                <li key={e.key} className={`flex items-center gap-4 p-5 transition-colors ${on ? "bg-uv-soft" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-3"><Link href={e.href} className="font-display text-xl font-black tracking-[-0.02em] hover:text-uv">{e.name}</Link><span className="font-mono text-xs text-ink-3">{e.when}</span></p>
                    <p className="mt-1 text-sm text-ink-2">{blocked ? "Grades 6–10 only, but we’ll tell you how to help run it." : e.note}</p>
                  </div>
                  <span className="w-5 text-uv" aria-hidden="true">{saving === e.key ? <Loader2 className="size-4 animate-spin" /> : saved === e.key ? <Check className="size-4" /> : null}</span>
                  <Switch checked={on} onCheckedChange={(v) => toggleEvent(e.key, v)} aria-label={`Notify me about ${e.name}`} />
                </li>
              );
            })}
          </ul>
        </section>

        <div className="grid content-start gap-8">
          {/* make the card yours: changes show on the card above straight away */}
          <section id="card" className="scroll-mt-24 border border-ink bg-paper p-6" aria-labelledby="style-h">
            <div className="flex items-center justify-between"><h2 id="style-h" className="font-display text-2xl font-black tracking-[-0.02em]">Your card</h2><span className="w-5 text-uv" aria-hidden="true">{saving === "finish" || saving === "emblem" ? <Loader2 className="size-4 animate-spin" /> : saved === "finish" || saved === "emblem" ? <Check className="size-4" /> : null}</span></div>
            <p className="mt-1 text-sm text-ink-2">{a.tier === "crew" ? "Crew cards keep their gold foil. Pick any finish under it." : "Pick a finish and an emblem. It changes on your card above."}</p>
            <div className="mt-5 grid gap-6">
              <FinishPicker value={a.finish} onChange={(v) => change("finish", { finish: v }, { finish: v })} />
              <EmblemPicker value={a.emblem} onChange={(v) => change("emblem", { emblem: v }, { emblem: v })} />
            </div>
          </section>

          <section className="border border-ink bg-paper p-6" aria-labelledby="take-h">
            <div className="flex items-center justify-between"><h2 id="take-h" className="font-display text-2xl font-black tracking-[-0.02em]">How you take part</h2><span className="w-5 text-uv" aria-hidden="true">{saving === "involvement" ? <Loader2 className="size-4 animate-spin" /> : saved === "involvement" ? <Check className="size-4" /> : null}</span></div>
            <p className="mt-1 mb-4 text-sm text-ink-2">We use this to decide who to tell about team sign-ups and volunteer calls.</p>
            <InvolvementPicker value={a.involvement} onChange={(v) => change("involvement", { involvement: v }, { involvement: v })} />
          </section>

          {/* email settings */}
          <section id="email" className="scroll-mt-24 border border-ink bg-paper p-6" aria-labelledby="mail-h">
            <div className="flex items-center justify-between"><h2 id="mail-h" className="font-display text-2xl font-black tracking-[-0.02em]">Email</h2><span className="w-5 text-uv" aria-hidden="true">{saving === "emailPref" ? <Loader2 className="size-4 animate-spin" /> : saved === "emailPref" ? <Check className="size-4" /> : null}</span></div>
            <div className="mt-4"><EmailPrefPicker value={a.emailPref} onChange={(v) => change("emailPref", { emailPref: v, newsletter: v === "weekly" }, { emailPref: v })} /></div>
          </section>

          {/* profile */}
          <section id="profile" className="scroll-mt-24 border border-ink bg-paper p-6" aria-labelledby="me-h">
            <div className="flex items-center justify-between"><h2 id="me-h" className="font-display text-2xl font-black tracking-[-0.02em]">Profile</h2>{!editing && <button type="button" onClick={startEdit} className="inline-flex items-center gap-1.5 text-sm font-medium text-uv"><Pencil className="size-3.5" aria-hidden="true" />Edit</button>}</div>
            {!editing ? (
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div><dt className="text-ink-3">Name</dt><dd className="font-semibold">{`${a.firstName} ${a.lastName}`.trim()}</dd></div>
                <div><dt className="text-ink-3">Reading as</dt><dd className="font-semibold">{ROLES.find((r) => r.id === a.role)?.label}{a.role === "student" && a.grade ? ` · Grade ${a.grade}` : ""}</dd></div>
                <div className="col-span-2"><dt className="text-ink-3">Email</dt><dd className="font-semibold">{a.email}</dd></div>
                <div className="col-span-2"><dt className="text-ink-3">Interests</dt><dd className="font-semibold">{a.interests.map((i) => INTERESTS.find((x) => x.id === i)?.label).filter(Boolean).join(", ") || "None yet"}</dd></div>
              </dl>
            ) : (
              <form className="mt-4 grid gap-5" onSubmit={(e) => { e.preventDefault(); saveProfile(); }}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm font-medium">First name<input value={pf.first} onChange={(e) => setPf({ ...pf, first: e.target.value.slice(0, 40) })} autoComplete="given-name" className="h-11 border border-ink bg-sheet px-3 text-base outline-none focus-visible:shadow-[0_0_0_3px_var(--uv)]" /></label>
                  <label className="grid gap-1.5 text-sm font-medium">Last name<input value={pf.last} onChange={(e) => setPf({ ...pf, last: e.target.value.slice(0, 40) })} autoComplete="family-name" className="h-11 border border-ink bg-sheet px-3 text-base outline-none focus-visible:shadow-[0_0_0_3px_var(--uv)]" /></label>
                </div>
                <fieldset><legend className="text-sm font-medium">Reading as</legend>
                  <div className="mt-2 flex flex-wrap gap-2">{ROLES.map((r) => <button key={r.id} type="button" aria-pressed={pf.role === r.id} onClick={() => setPf({ ...pf, role: r.id })} className={`press border px-3 py-2 text-sm font-semibold ${pf.role === r.id ? "border-uv bg-uv text-uv-ink" : "border-ink/30 hover:border-ink"}`}>{r.label}</button>)}</div>
                </fieldset>
                {pf.role === "student" && (
                  <fieldset><legend className="text-sm font-medium">Grade</legend>
                    <div className="mt-2 flex flex-wrap gap-2">{[6, 7, 8, 9, 10, 11, 12].map((g) => <button key={g} type="button" aria-pressed={pf.grade === g} onClick={() => setPf({ ...pf, grade: g })} className={`press h-10 min-w-11 border px-3 text-sm font-semibold ${pf.grade === g ? "border-uv bg-uv text-uv-ink" : "border-ink/30 hover:border-ink"}`}>{g}</button>)}</div>
                    {pf.grade !== null && pf.grade <= 7 && !(a.grade && a.grade <= 7) && <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm"><Switch checked={pf.guardian} onCheckedChange={(v) => setPf({ ...pf, guardian: v })} className="mt-0.5" /><span>A parent or guardian said yes (needed under 13).</span></label>}
                  </fieldset>
                )}
                <fieldset><legend className="text-sm font-medium">Interests</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {INTERESTS.map((x) => {
                      const on = a.interests.includes(x.id);
                      return <button key={x.id} type="button" aria-pressed={on} onClick={() => { const interests = on ? a.interests.filter((i) => i !== x.id) : [...a.interests, x.id]; if (!interests.length) return; change("interests", { interests }, { interests }); }} className={`press border px-3 py-2 text-sm font-semibold ${on ? "border-uv bg-uv text-uv-ink" : "border-ink/30 hover:border-ink"}`}>{x.label}</button>;
                    })}
                  </div>
                </fieldset>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="submit" disabled={saving === "profile"} className="btn btn-uv">{saving === "profile" ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Saving…</> : "Save profile"}</button>
                  <button type="button" onClick={() => { setEditing(false); setPfErr(""); }} className="btn btn-line">Cancel</button>
                </div>
                <p role="alert" className="min-h-5 text-sm font-medium text-[#c0262d]">{pfErr}</p>
              </form>
            )}
          </section>

          {/* sign out, your data, deletion */}
          <section id="manage" className="scroll-mt-24 border border-ink bg-paper p-6" aria-labelledby="manage-h">
            <h2 id="manage-h" className="font-display text-2xl font-black tracking-[-0.02em]">Your account</h2>
            <p className="mt-1 text-sm text-ink-2">Signed in as <b className="text-ink">{a.email}</b>. No password: we email you a code when you sign in.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <SignOutButton />
              <a href="/api/account/export" className="btn btn-line"><Download className="size-4" aria-hidden="true" /> Download my data</a>
            </div>
            <div className="mt-6 border-t border-ink/15 pt-5">
              <h3 className="font-semibold text-[#9c1c22]">Delete my account</h3>
              <p className="mt-1 text-sm text-ink-2">Removes your details, your card and your event choices, and stops all emails. Your card stops working. This can’t be undone.</p>
              {!confirmDel ? (
                <button type="button" onClick={() => setConfirmDel(true)} className="btn btn-line mt-4 !border-[#c0262d] !text-[#9c1c22]"><Trash2 className="size-4" aria-hidden="true" /> Delete my account</button>
              ) : (
                <form className="mt-4 grid gap-3" onSubmit={(e) => { e.preventDefault(); deleteMe(); }}>
                  <label className="grid gap-1.5 text-sm font-medium"><span>Type <b>DELETE</b> to confirm</span><input value={delText} onChange={(e) => setDelText(e.target.value)} autoComplete="off" autoFocus className="h-11 border border-[#c0262d] bg-sheet px-3 text-base outline-none focus-visible:shadow-[0_0_0_3px_#c0262d55]" /></label>
                  <div className="flex flex-wrap gap-3">
                    <button type="submit" disabled={delText !== "DELETE" || deleting} className="btn !bg-[#c0262d] !text-white disabled:opacity-40">{deleting ? <><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Deleting…</> : "Delete for good"}</button>
                    <button type="button" onClick={() => { setConfirmDel(false); setDelText(""); setDelErr(""); }} className="btn btn-line">Keep my account</button>
                  </div>
                  <p role="alert" className="min-h-5 text-sm font-medium text-[#c0262d]">{delErr}</p>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
