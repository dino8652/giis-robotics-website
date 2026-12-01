// Derived content shared by the pages. Everything comes from lib/site.js.
import { site, academicYear, parseEventDate, formatEventDate } from "@/lib/site";

export type Person = { name: string; role: string; photo: string | null; dept?: string; bio?: string; reel?: string };
export type Ev = { name: string; tier: number | null; lead: string; status: string; date: string; blurb: string; tbc?: boolean; details?: any; rwcc?: any; window?: string };

export const year = academicYear();
export const events: Ev[] = site.events;
// The headline event is the first confirmed one that has a date (RWCC Circuit Cruisers, 1 December).
export const rwcc: Ev | undefined = events.find((e) => e.rwcc);
export const nextEvent: Ev = rwcc ?? events.find((e) => !e.tbc && parseEventDate(e.date))!;
export const nextOpens = (parseEventDate(nextEvent.date) ?? new Date()).toISOString();
export const sponsor: { name: string; line: string; lineLower: string; url: string } = site.sponsor;
export const core: Person[] = site.team.core;
export const departments: { code: string; name: string; head: string; charter: string; owns: string[] }[] = site.departments;
export const ot: { code: string; name: string; members: Person[] }[] = site.team.ot;
export const everyone: Person[] = [...core, ...ot.flatMap((d) => d.members.map((m) => ({ ...m, dept: d.code })))];
export const withPhotos = everyone.filter((p) => p.photo);
export const person = (name: string) => everyone.find((p) => p.name === name)!;

// Intro reels: one per person, Core first so the terminal's "play <name>" indices still line up.
// A member's `reel` in lib/site.js is the video file; without one the player shows "in production".
export const slugOf = (p: Person) => (p.name || p.role).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
export type ReelPerson = { slug: string; no: number; name: string; role: string; dept: string; deptName: string; head: boolean; photo: string | null; video: string | null; bio: string };
const deptName = (code?: string) => (code ? departments.find((d) => d.code === code)?.name || code : "The Core");
export const reels: ReelPerson[] = everyone.map((p, i) => ({
  slug: slugOf(p),
  no: i + 1,
  name: p.name || "To be announced",
  role: p.role,
  dept: p.dept || "Core",
  deptName: deptName(p.dept),
  head: !!p.dept && ot.find((d) => d.code === p.dept)?.members[0]?.name === p.name,
  photo: p.photo || null,
  video: p.reel || null,
  bio: p.bio || "",
}));
export const small = (src: string) => src.replace(/\.jpg$/, "-640.jpg");
export const when = (e: Ev) => (e.window && e.window !== "TBC" ? e.window : parseEventDate(e.date) ? formatEventDate(e.date) : "Date TBC");
export const navEvents = [
  ...events.filter((e) => !e.tbc).map((e) => ({ name: e.name, fact: `${e.lead} · ${when(e)}`, href: `/events#${e.name.toLowerCase().replace(/[^a-z]+/g, "-")}` })),
  { name: "All events", fact: `The ${year.label} season`, href: "/events" },
];

export { site, formatEventDate, parseEventDate };
