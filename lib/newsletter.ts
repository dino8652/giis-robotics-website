// The club newsletter, on Resend: sign-ups become Resend contacts (with custom properties), a
// personal welcome email goes out at once, and a weekly issue is built from lib/site.js and sent
// as a broadcast. Env (set these yourself in .env.local / the host, never in code):
//   RESEND_API_KEY         re_... (needs full access for contacts + broadcasts)
//   RESEND_SEGMENT_ID      the "Newsletter" segment (scripts/resend-setup.mjs creates it)
//   NEWSLETTER_FROM        e.g. "GIIS Robotics <news@your-verified-domain>"
//   NEWSLETTER_REPLY_TO    optional, e.g. the club email
//   SITE_URL               public origin, e.g. https://giisrobotics.com
//   CRON_SECRET            protects /api/newsletter/send
import { promises as fs } from "fs";
import path from "path";
import { site, parseEventDate, formatEventDate } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";

const API = "https://api.resend.com";
export const configured = () => !!process.env.RESEND_API_KEY;
const origin = () => siteUrl();
const from = () => process.env.NEWSLETTER_FROM || "GIIS Robotics <onboarding@resend.dev>";

async function resend(pathname: string, body?: unknown, method = body ? "POST" : "GET") {
  const res = await fetch(`${API}${pathname}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

// ---------- the subscriber

export const ROLES = ["student", "parent", "teacher", "alumni", "other"] as const;
export const INTERESTS = ["builds", "electronics", "code", "aero", "cad", "design", "media", "events", "unsure"] as const;
export type Subscriber = {
  email: string;
  firstName: string;
  lastName?: string;
  role: (typeof ROLES)[number];
  grade?: number | null;
  interests: string[];
  experience?: number; // 0–3
  hours?: number; // 1–6
  side?: string; // kept for old rows; not shown
  firstEvent?: string;
  source?: string;
};

const clean = (s: unknown, n: number) => (typeof s === "string" ? s.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n) : "");
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

export function parseSubscriber(b: Record<string, unknown>): { ok: true; s: Subscriber } | { ok: false; error: string } {
  const email = clean(b.email, 254).toLowerCase();
  if (!EMAIL.test(email)) return { ok: false, error: "That email doesn’t look right." };
  const firstName = clean(b.firstName, 40);
  if (!firstName) return { ok: false, error: "Add your first name so the newsletter knows who it’s for." };
  const role = ROLES.includes(b.role as never) ? (b.role as Subscriber["role"]) : "other";
  const g = Number(b.grade);
  const grade = role === "student" && g >= 1 && g <= 13 ? Math.round(g) : null;
  const interests = Array.isArray(b.interests) ? b.interests.filter((x): x is string => INTERESTS.includes(x as never)).slice(0, 8) : [];
  if (b.consent !== true) return { ok: false, error: "Tick the box to say it’s OK for us to email you." };
  if (role === "student" && grade !== null && grade <= 7 && b.guardian !== true) return { ok: false, error: "Under 13? Ask a parent first, then tick the parent box." };
  const n = (v: unknown, lo: number, hi: number) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : undefined);
  return {
    ok: true,
    s: {
      email, firstName, lastName: clean(b.lastName, 40) || undefined, role, grade, interests,
      experience: n(b.experience, 0, 3), hours: n(b.hours, 1, 6),
      side: clean(b.side, 40) || undefined, firstEvent: clean(b.firstEvent, 60) || undefined, source: clean(b.source, 40) || "site",
    },
  };
}

// Resend contact properties (created once by scripts/resend-setup.mjs). Strings and numbers only.
const props = (s: Subscriber) => ({
  role: s.role,
  grade: s.grade ?? 0,
  interests: s.interests.join(","),
  experience: s.experience ?? 0,
  hours: s.hours ?? 0,
  side: s.side || "",
  first_event: s.firstEvent || "",
  source: s.source || "site",
  joined_at: new Date().toISOString().slice(0, 10),
});

export async function saveSubscriber(s: Subscriber): Promise<{ ok: boolean; existing?: boolean; mode: "resend" | "local"; error?: string }> {
  if (!configured()) {
    // Development only: keep sign-ups in a git-ignored file so the flow can be tried without keys.
    if (process.env.NODE_ENV === "production") return { ok: false, mode: "local", error: "Newsletter sign-up isn’t switched on yet." };
    const file = path.join(process.cwd(), ".data", "subscribers.json");
    await fs.mkdir(path.dirname(file), { recursive: true });
    const list: Subscriber[] = JSON.parse(await fs.readFile(file, "utf8").catch(() => "[]"));
    const existing = list.some((x) => x.email === s.email);
    await fs.writeFile(file, JSON.stringify([...list.filter((x) => x.email !== s.email), { ...s, at: new Date().toISOString() }], null, 2));
    return { ok: true, existing, mode: "local" };
  }
  const segment = process.env.RESEND_SEGMENT_ID;
  const body = { email: s.email, first_name: s.firstName, last_name: s.lastName, unsubscribed: false, properties: props(s), ...(segment ? { segments: [{ id: segment }] } : {}) };
  const r = await resend("/contacts", body);
  if (r.ok) return { ok: true, mode: "resend" };
  // Already on the list: update their details instead (and resubscribe them, since they asked again).
  if (r.status === 409 || r.status === 422) {
    const u = await resend(`/contacts/${encodeURIComponent(s.email)}`, { first_name: s.firstName, last_name: s.lastName, unsubscribed: false, properties: props(s) }, "PATCH");
    if (u.ok) return { ok: true, existing: true, mode: "resend" };
  }
  console.error("Resend contact error", r.status, r.json);
  return { ok: false, mode: "resend", error: "We couldn’t add you just now. Try again in a minute." };
}

export async function sendWelcome(s: Subscriber) {
  if (!configured()) return { ok: false, skipped: true };
  const r = await resend("/emails", {
    from: from(), to: [s.email], subject: `Welcome aboard, ${s.firstName}. Your plan is inside.`,
    html: welcomeHtml(s), reply_to: process.env.NEWSLETTER_REPLY_TO || site.email,
  });
  if (!r.ok) console.error("Resend welcome error", r.status, r.json);
  return { ok: r.ok };
}

// ---------- email design: table layout, inline styles, the site's Test Sheet palette

const C = { paper: "#eceef1", sheet: "#f7f8fa", ink: "#15121d", ink2: "#4b4858", ink3: "#7d7a8a", uv: "#5b21f0", soft: "#ece6ff", rule: "#d9dbe1" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const font = `font-family:'Archivo','Helvetica Neue',Arial,sans-serif;`;
const mono = `font-family:'JetBrains Mono',Menlo,Consolas,monospace;`;

function shell(pre: string, inner: string, foot: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>GIIS Robotics</title>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..900&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:${C.paper};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper};"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:${C.sheet};border:1px solid ${C.ink};">
<tr><td style="padding:18px 28px;border-bottom:1px solid ${C.ink};${mono}font-size:12px;letter-spacing:.06em;color:${C.ink2};">
<a href="${origin()}/gui" style="color:${C.ink};text-decoration:none;${font}font-weight:900;font-size:16px;letter-spacing:-.01em;">GIIS Robotics</a>
<span style="float:right;color:${C.uv};">BUILD. BREAK. OBSESS. REPEAT.</span></td></tr>
${inner}
<tr><td style="padding:22px 28px;border-top:1px solid ${C.ink};${font}font-size:12px;line-height:1.6;color:${C.ink3};">${foot}<br><span style="color:${C.ink2};">GIIS Robotics Club is <a href="${site.sponsor.url}" style="color:${C.ink2};">fiscally sponsored by ${esc(site.sponsor.name)}</a>.</span></td></tr>
</table></td></tr></table></body></html>`;
}
const h1 = (t: string) => `<h1 style="margin:0;${font}font-weight:900;font-size:40px;line-height:.95;letter-spacing:-.035em;color:${C.ink};">${t}</h1>`;
const h2 = (t: string) => `<h2 style="margin:0 0 10px;${font}font-weight:900;font-size:24px;line-height:1;letter-spacing:-.02em;color:${C.ink};">${t}</h2>`;
const p = (t: string, color = C.ink2) => `<p style="margin:10px 0 0;${font}font-size:16px;line-height:1.55;color:${color};">${t}</p>`;
const btn = (label: string, href: string) => `<a href="${href}" style="display:inline-block;margin-top:18px;background:${C.uv};color:#fff;${font}font-weight:700;font-size:15px;text-decoration:none;padding:13px 20px;">${esc(label)} &rarr;</a>`;
const row = (inner: string, bg = C.sheet) => `<tr><td style="padding:26px 28px;background:${bg};border-top:1px solid ${C.rule};">${inner}</td></tr>`;

const upcoming = () => (site.events as { name: string; date: string; window?: string; blurb: string; tbc?: boolean }[])
  .filter((e) => !e.tbc && parseEventDate(e.date) && parseEventDate(e.date)! > new Date())
  .map((e) => ({ ...e, days: Math.ceil((+parseEventDate(e.date)! - Date.now()) / 864e5) }));

export function welcomeHtml(s: Subscriber) {
  const name = esc(s.firstName);
  const ev = upcoming()[0];
  const steps = [
    site.membership.open && s.role === "student" ? [`Apply to join`, site.membership.url, site.membership.rules] : null,
    [`Follow ${site.instagram.handle}`, site.instagram.url, "Event sign-ups and dates land there first."],
    [`Meet the crew`, `${origin()}/about`, "Fifteen students, fifteen intro reels."],
    [`Try the terminal`, `${origin()}/`, "Type help, then missions rwcc."],
  ].filter(Boolean) as string[][];
  return shell(
    `${s.firstName}, you're on the list. Here's your plan for the season.`,
    row(`<p style="margin:0 0 14px;${mono}font-size:12px;color:${C.uv};">ISSUE #000 · YOUR WELCOME KIT</p>${h1(`Welcome aboard, ${name}.`)}
${p(`You’re on the GIIS Robotics list. Every week you’ll get one short email: what’s coming up, what broke, and who fixed it. Nothing else.`)}`) +
    (s.firstEvent ? row(`${h2("Where to start")}${p(`Your suggested first event is <b style="color:${C.ink}">${esc(s.firstEvent)}</b>. Open your pass any time from your account to check in at events.`)}${btn("See the events", `${origin()}/events`)}`, C.soft) : "") +
    (ev ? row(`<p style="margin:0;${font}font-weight:900;font-size:56px;line-height:1;letter-spacing:-.04em;color:${C.uv};">${ev.days} days</p>${p(`until <b style="color:${C.ink}">${esc(ev.name)}</b> · ${esc(ev.window || formatEventDate(ev.date))}. ${esc(ev.blurb)}`)}${btn("See the season", `${origin()}/events`)}`) : "") +
    row(`${h2("Your launch checklist")}${steps.map(([t, href, note], i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;"><tr><td width="34" valign="top" style="${font}font-weight:900;font-size:20px;color:${C.uv};">${i + 1}</td><td><a href="${href}" style="${font}font-weight:700;font-size:16px;color:${C.ink};">${esc(t)}</a><div style="${font}font-size:14px;line-height:1.5;color:${C.ink3};">${esc(note)}</div></td></tr></table>`).join("")}`),
    `You’re getting this because you signed up at ${esc(origin().replace(/^https?:\/\//, ""))}. Reply any time, a human reads it.<br>${esc(site.name)} · GIIS Singapore`,
  );
}

// The weekly issue. `{{{contact.first_name|builder}}}` and the unsubscribe link are filled in by Resend.
export async function weeklyIssue(now = new Date()) {
  const week = Math.floor((+now - +new Date("2026-10-19T00:00:00+08:00")) / (7 * 864e5)) + 1;
  const evs = upcoming();
  const people = [...site.team.core, ...site.team.ot.flatMap((o: { members: { name: string; role: string; bio?: string; photo?: string | null }[] }) => o.members)].filter((m) => m.name && m.bio);
  const spot = people[((week % people.length) + people.length) % people.length];
  const cmds = [["missions rwcc", "the maze rules for 1 December"], ["rwcc score", "how Circuit Cruisers is scored"], ["crew", "all fifteen of us, with photos"], ["calendar", "the season as a contribution graph"], ["snake", "for after homework"], ["rev how do I join?", "ask the club’s AI"]];
  const cmd = cmds[((week % cmds.length) + cmds.length) % cmds.length];
  const note = await editorsNote(evs, week);
  const subject = evs[0] ? `${evs[0].days} days to ${evs[0].name} · GIIS Robotics weekly #${week}` : `GIIS Robotics weekly #${week}`;
  const firstSentence = (t: string) => (t.match(/^.*?[.!?](\s|$)/)?.[0] || t).trim();
  const html = shell(
    `${note.slice(0, 120)}`,
    row(`<p style="margin:0 0 14px;${mono}font-size:12px;color:${C.uv};">WEEKLY #${week} · ${now.toLocaleDateString("en-SG", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Singapore" }).toUpperCase()}</p>${h1(`Hey {{{contact.first_name|builder}}}.`)}${p(esc(note))}`) +
    (evs.length ? row(`${h2("On the countdown")}${evs.slice(0, 3).map((e) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;border:1px solid ${C.rule};background:#fff;"><tr><td width="96" align="center" style="padding:14px 6px;border-right:1px solid ${C.rule};${font}font-weight:900;font-size:30px;line-height:1;color:${C.uv};">${e.days}<div style="${mono}font-size:10px;color:${C.ink3};margin-top:4px;">DAYS</div></td><td style="padding:14px 16px;"><div style="${font}font-weight:800;font-size:17px;color:${C.ink};">${esc(e.name)}</div><div style="${font}font-size:14px;line-height:1.5;color:${C.ink2};">${esc(e.window || formatEventDate(e.date))} · ${esc(firstSentence(e.blurb))}</div></td></tr></table>`).join("")}${btn("The whole season", `${origin()}/events`)}`) : "") +
    (spot ? row(`<p style="margin:0 0 8px;${mono}font-size:12px;color:${C.uv};">CREW SPOTLIGHT</p>${spot.photo ? `<img src="${origin()}${spot.photo.replace(/\.jpg$/, "-640.jpg")}" width="120" height="150" alt="${esc(spot.name)}" style="float:right;margin:0 0 10px 16px;object-fit:cover;border:1px solid ${C.ink};">` : ""}${h2(esc(spot.name))}<p style="margin:0;${font}font-size:14px;color:${C.ink3};">${esc(spot.role)}</p>${p(esc(spot.bio!))}${btn("Watch their intro reel", `${origin()}/about`)}`, C.soft) : "") +
    row(`<p style="margin:0 0 8px;${mono}font-size:12px;color:${C.uv};">COMMAND OF THE WEEK</p><div style="background:${C.ink};color:#fff;${mono}font-size:15px;padding:14px 16px;">$ ${esc(cmd[0])}</div>${p(`Open the terminal at ${esc(origin().replace(/^https?:\/\//, ""))} and type it: ${esc(cmd[1])}.`)}`) +
    (site.membership.open ? row(`${h2("Not a member yet?")}${p(`${esc(site.membership.note)} ${esc(site.membership.rules)}`)}${btn("Apply to join", site.membership.url)}`) : ""),
    `You’re getting this because you signed up for the GIIS Robotics newsletter. <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:${C.uv};">Unsubscribe</a> any time.<br>${esc(site.name)} · GIIS Singapore`,
  );
  return { week, subject, html };
}

// One short paragraph in the club's voice. REV writes it when an AI key is set; otherwise a written fallback.
async function editorsNote(evs: ReturnType<typeof upcoming>, week: number) {
  const facts = evs.slice(0, 3).map((e) => `${e.name} in ${e.days} days (${e.window || e.date}): ${e.blurb}`).join(" ") + ` News: the club is now officially ${site.sponsor.lineLower}.`;
  const fallback = evs[0]
    ? `${evs[0].days} days to ${evs[0].name}. ${evs[0].blurb} We’re also now officially ${site.sponsor.lineLower}. Here’s what’s coming up, who’s in the spotlight this week, and one thing to type into the terminal.`
    : `A quiet week on the calendar, which means a loud week in the workshop. Here’s who’s in the spotlight and one thing to type into the terminal.`;
  try {
    const { askRev } = await import("@/lib/rev");
    const r = await askRev(`Write the opening paragraph of week ${week}'s club newsletter: 2 or 3 sentences, warm and a bit funny, for students. Use only these facts: ${facts || "no events are scheduled this week"}. No greeting (the email already says hi), no sign-off, no lists, no emoji, no made-up details or people's projects.`);
    const t = typeof r?.answer === "string" ? r.answer.replace(/\s+/g, " ").trim() : "";
    return r?.source && r.source !== "offline" && t.length > 40 && t.length < 600 ? t : fallback;
  } catch {
    return fallback;
  }
}

export async function sendWeekly({ dryRun = false } = {}) {
  const issue = await weeklyIssue();
  if (dryRun || !configured()) return { sent: false, ...issue };
  const segment = process.env.RESEND_SEGMENT_ID;
  if (!segment) throw new Error("RESEND_SEGMENT_ID is not set");
  const r = await resend("/broadcasts", { segment_id: segment, from: from(), reply_to: process.env.NEWSLETTER_REPLY_TO || site.email, subject: issue.subject, html: issue.html, name: `Weekly #${issue.week}`, send: true });
  if (!r.ok) throw new Error(`Resend broadcast failed: ${r.status} ${JSON.stringify(r.json)}`);
  return { sent: true, id: (r.json as { id?: string }).id, ...issue };
}

// ---------- accounts (a signed-in user is a Resend contact)

export type Account = {
  email: string; firstName: string; lastName: string; role: Subscriber["role"] | null; grade: number | null;
  interests: string[]; experience: number; hours: number; firstEvent: string;
  events: string[]; newsletter: boolean; memberId: string; joinedAt: string; complete: boolean;
  passId: string; tier: "member" | "crew"; passIssued: string; checkins: string[];
  finish: string; emblem: string; involvement: string[]; emailPref: EmailPref;
};
type Raw = { id?: string; email: string; first_name?: string | null; last_name?: string | null; unsubscribed?: boolean; created_at?: string; properties?: Record<string, unknown> };
const prop = (p: Record<string, unknown> | undefined, k: string) => { const v = p?.[k]; return v && typeof v === "object" && "value" in (v as object) ? (v as { value: unknown }).value : v; };
const memberNo = (id: string) => String(parseInt(id.replace(/[^0-9a-f]/gi, "").slice(0, 8) || "0", 16) % 9000 + 1000);

function toAccount(c: Raw): Account {
  const p = c.properties;
  const role = String(prop(p, "role") || "");
  const firstName = c.first_name || "";
  return {
    email: c.email, firstName, lastName: c.last_name || "",
    role: (ROLES as readonly string[]).includes(role) ? (role as Account["role"]) : null,
    grade: Number(prop(p, "grade")) || null,
    interests: String(prop(p, "interests") || "").split(",").filter(Boolean),
    experience: Number(prop(p, "experience")) || 0, hours: Number(prop(p, "hours")) || 0,
    firstEvent: String(prop(p, "first_event") || ""),
    finish: (FINISHES as readonly string[]).includes(String(prop(p, "pass_finish"))) ? String(prop(p, "pass_finish")) : "titanium",
    emblem: (EMBLEMS as readonly string[]).includes(String(prop(p, "pass_emblem"))) ? String(prop(p, "pass_emblem")) : "bot",
    involvement: String(prop(p, "involvement") || "").split(",").filter((x) => (INVOLVEMENT as readonly string[]).includes(x)),
    emailPref: c.unsubscribed ? "none" : (EMAIL_PREFS as readonly string[]).includes(String(prop(p, "email_pref"))) ? (String(prop(p, "email_pref")) as EmailPref) : "weekly",
    events: String(prop(p, "events") || "").split(",").filter((x) => (EVENT_KEYS as readonly string[]).includes(x)),
    newsletter: !c.unsubscribed && prop(p, "email_pref") !== "events" && prop(p, "email_pref") !== "none", memberId: String(prop(p, "pass_id") || `RC-${memberNo(c.id || c.email)}`),
    passId: String(prop(p, "pass_id") || ""), tier: prop(p, "pass_tier") === "crew" ? "crew" : "member",
    passIssued: String(prop(p, "pass_issued") || ""), checkins: String(prop(p, "checkins") || "").split(",").filter(Boolean),
    joinedAt: String(prop(p, "joined_at") || (c.created_at || "").slice(0, 10)),
    complete: !!firstName && (ROLES as readonly string[]).includes(role),
  };
}

// Dev without keys: a git-ignored JSON file stands in for Resend.
const devFile = () => path.join(process.cwd(), ".data", "accounts.json");
async function devAll(): Promise<Record<string, Raw>> { return JSON.parse(await fs.readFile(devFile(), "utf8").catch(() => "{}")); }
async function devPut(c: Raw) { const all = await devAll(); all[c.email] = { ...all[c.email], ...c, properties: { ...all[c.email]?.properties, ...c.properties } }; await fs.mkdir(path.dirname(devFile()), { recursive: true }); await fs.writeFile(devFile(), JSON.stringify(all, null, 2)); return all[c.email]; }

export async function getAccount(email: string): Promise<Account | null> {
  if (!configured()) { const c = (await devAll())[email]; return c ? toAccount(c) : null; }
  const r = await resend(`/contacts/${encodeURIComponent(email)}`);
  return r.ok ? toAccount(r.json as Raw) : null;
}

export type AccountPatch = Partial<Pick<Subscriber, "firstName" | "lastName" | "role" | "grade" | "interests" | "experience" | "hours" | "firstEvent">> & { events?: string[]; newsletter?: boolean; finish?: string; emblem?: string; involvement?: string[]; emailPref?: EmailPref; passId?: string; tier?: "member" | "crew"; checkins?: string[] };
export const EVENT_KEYS = ["rwcc", "pinnacle", "workshops"] as const;
// What members can personalise. The ids are what is stored; labels and visuals live in components/site/auth.tsx.
export const FINISHES = ["titanium", "midnight", "ultraviolet", "ember", "forest", "rose"] as const;
export const EMBLEMS = ["bot", "plane", "chip", "bolt", "rocket", "wrench", "flame", "star"] as const;
export const INVOLVEMENT = ["compete", "build", "volunteer", "workshops", "watch"] as const;
export const EMAIL_PREFS = ["weekly", "events", "none"] as const;
export type EmailPref = (typeof EMAIL_PREFS)[number];

export async function saveAccount(email: string, patch: AccountPatch, isNew: boolean): Promise<Account | null> {
  const props: Record<string, string | number> = {};
  if (patch.role) props.role = patch.role;
  if (patch.grade !== undefined) props.grade = patch.grade ?? 0;
  if (patch.interests) props.interests = patch.interests.join(",");
  if (patch.experience !== undefined) props.experience = patch.experience;
  if (patch.hours !== undefined) props.hours = patch.hours;
  if (patch.finish) props.pass_finish = patch.finish;
  if (patch.emblem) props.pass_emblem = patch.emblem;
  if (patch.involvement) props.involvement = patch.involvement.join(",");
  if (patch.firstEvent !== undefined) props.first_event = patch.firstEvent;
  if (patch.events) props.events = patch.events.join(",");
  if (patch.passId) { props.pass_id = patch.passId; props.pass_issued = new Date().toISOString().slice(0, 10); }
  if (patch.tier) props.pass_tier = patch.tier;
  if (patch.checkins) props.checkins = patch.checkins.join(",");
  if (isNew) { props.source = "account"; props.joined_at = new Date().toISOString().slice(0, 10); }
  const body: Record<string, unknown> = { properties: props };
  if (patch.firstName !== undefined) body.first_name = patch.firstName;
  if (patch.lastName !== undefined) body.last_name = patch.lastName;
  // One setting decides which emails someone gets: weekly = newsletter + event alerts,
  // events = event alerts only (left out of the weekly list), none = nothing (unsubscribed).
  const pref: EmailPref | undefined = patch.emailPref ?? (patch.newsletter === undefined ? undefined : patch.newsletter ? "weekly" : "events");
  if (pref) { props.email_pref = pref; body.unsubscribed = pref === "none"; }

  if (!configured()) return toAccount(await devPut({ email, ...(body as object) } as Raw));
  const segment = process.env.RESEND_SEGMENT_ID;
  let r = await resend(`/contacts/${encodeURIComponent(email)}`, body, "PATCH");
  if (!r.ok && r.status === 404) r = await resend("/contacts", { email, ...body, ...(segment ? { segments: [{ id: segment }] } : {}) });
  if (!r.ok) { console.error("Resend account save error", r.status, r.json); return null; }
  // The weekly broadcast goes to one segment; keep membership in step with the email setting.
  if (pref && segment) {
    const seg = await resend(`/contacts/${encodeURIComponent(email)}/segments/${segment}`, undefined, pref === "weekly" ? "POST" : "DELETE");
    if (!seg.ok && seg.status !== 404) console.error("Resend segment sync error", seg.status, seg.json);
  }
  return getAccount(email);
}

export async function sendCode(email: string, code: string) {
  // No email service: report a failed send, so development shows the code on screen (localhost only)
  // and production shows an error instead of pretending a code was sent.
  if (!configured()) return { ok: false };
  const html = shell(`Your GIIS Robotics code is ${code}`,
    row(`<p style="margin:0 0 14px;${mono}font-size:12px;color:${C.uv};">SIGN IN</p>${h1("Your code")}
<p style="margin:22px 0 0;${mono}font-size:44px;font-weight:700;letter-spacing:.32em;color:${C.ink};background:#fff;border:1px solid ${C.ink};padding:18px 0;text-align:center;">${code}</p>
${p("Type it on the sign-in page. It works for 10 minutes. If you didn’t ask for it, ignore this email and nothing happens.")}`),
    `${esc(site.name)} · GIIS Singapore`);
  const r = await resend("/emails", { from: from(), to: [email], subject: `${code} is your GIIS Robotics code`, html, text: `Your GIIS Robotics sign-in code is ${code}. It works for 10 minutes.` });
  if (!r.ok) console.error("Resend code error", r.status, r.json);
  return { ok: r.ok };
}

// Every finished account holds a pass. Older accounts get one the first time they load.
export async function ensurePass(a: Account | null): Promise<Account | null> {
  if (!a || !a.complete || a.passId) return a;
  const { newPassId } = await import("@/lib/pass");
  return (await saveAccount(a.email, { passId: newPassId(), tier: a.tier }, false)) || a;
}

// Deleting an account removes the Resend contact (details, segment membership, pass id), so the
// pass stops verifying and no more email is sent. Dev mode removes the local file entry.
export async function deleteAccount(email: string): Promise<boolean> {
  if (!configured()) {
    const all = await devAll();
    delete all[email];
    await fs.mkdir(path.dirname(devFile()), { recursive: true });
    await fs.writeFile(devFile(), JSON.stringify(all, null, 2));
    return true;
  }
  const r = await resend(`/contacts/${encodeURIComponent(email)}`, undefined, "DELETE");
  if (!r.ok && r.status !== 404) console.error("Resend account delete error", r.status, r.json);
  return r.ok || r.status === 404;
}

// ---------- transactional email for other features (merch orders), in the same design and sender

export const emailParts = { C, esc, font, mono, h1, h2, p, btn, row };
export async function sendTransactional(o: { to: string; subject: string; pre: string; inner: string; text: string; foot?: string }) {
  if (!configured()) { console.log(`[email:dev] to ${o.to}: ${o.subject}`); return { ok: true }; }
  const html = shell(o.pre, o.inner, o.foot || `${esc(site.name)} · GIIS Singapore`);
  const reply = process.env.NEWSLETTER_REPLY_TO;
  const r = await resend("/emails", { from: from(), to: [o.to], subject: o.subject, html, text: o.text, ...(reply ? { reply_to: reply } : {}) });
  if (!r.ok) console.error("Resend transactional error", r.status, r.json);
  return { ok: r.ok };
}
