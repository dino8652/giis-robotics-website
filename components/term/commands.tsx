"use client";

import { useContext, useEffect, useState } from "react";
import { site, year, events, core, ot, departments, everyone, reels, nextOpens, nextEvent, slugOf, when } from "@/lib/content";
import { Robot, VERBS, type Mode } from "@/components/site/robot";
import { LedCountdown } from "@/components/site/led";
import { SeasonCalendar } from "@/components/site/season-calendar";
import { Skills } from "@/components/site/skills";
import { Logo } from "@/components/site/logo";
import { openReel } from "@/components/site/reel";
import { FileTree, type FileTreeElement } from "@/components/unlumen-ui/file-tree";
import { AnimateDigits } from "@/components/unlumen-ui/animate-digits";
import { C, Rich, Paper, Table, Bars, FileView, RobotSay, MatrixRain, Htop, Snake, Install, TermCtx } from "@/components/term/widgets";
import { get, resolve, root, complete as completePath, type Node } from "@/components/term/vfs";
import { merch, enabledProducts, enabledColours, sgd } from "@/lib/merch/config";

type MerchView = { ref: string; statusLabel: string; product: string; colour: string; size: string; qty: number; name: string; total: number; history: { label: string; at: string }[] };
const MERCH_REF = new RegExp(`^${merch.refPrefix}-[0-9]{4,}$`);

// `merch status GRC-0001`: the signed-in buyer's own order only (the API refuses anyone else's).
function MerchStatus({ refId }: { refId: string }) {
  const [s, setS] = useState<{ t: "load" } | { t: "err"; m: string; signin?: boolean } | { t: "ok"; o: MerchView }>({ t: "load" });
  useEffect(() => {
    fetch(`/api/merch/orders/${encodeURIComponent(refId)}`, { cache: "no-store" }).then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) setS({ t: "err", m: "Sign in first: orders are tied to your Club Pass.", signin: true });
      else if (!r.ok || !j.ok) setS({ t: "err", m: `merch: ${refId}: no such order on your account` });
      else setS({ t: "ok", o: j.order });
    }).catch(() => setS({ t: "err", m: "merch: no connection" }));
  }, [refId]);
  if (s.t === "load") return <p className="t-dim">Looking up {refId}…</p>;
  if (s.t === "err") return <p className="t-err">{s.m} {s.signin && <C c="signin" />}</p>;
  const o = s.o;
  return (
    <div className="t-card">
      <p className="t-h1">{o.ref}: {o.statusLabel}</p>
      <p><span className="t-key">item</span> {o.qty} × {o.product}, {o.colour}, {o.size}</p>
      <p><span className="t-key">back</span> {o.name}</p>
      <p><span className="t-key">total</span> {sgd(o.total)}</p>
      <div className="mt-2">{o.history.map((h, i) => <p key={i} className="t-dim">{new Date(h.at).toLocaleDateString("en-SG", { day: "numeric", month: "short" })}  {h.label}</p>)}</div>
    </div>
  );
}

export type Ctx = {
  args: string[];
  argStr: string;
  cwd: string[];
  setCwd: (p: string[]) => void;
  run: (cmd: string) => void;
  clear: () => void;
  setTheme: (t: string) => void;
  theme: string;
  history: string[];
  go: (href: string) => void;
};
export type Cmd = {
  name: string;
  aliases?: string[];
  group: "Club" | "Crew" | "RWCC" | "Season" | "Files" | "System" | "Fun" | "AI";
  desc: string;
  usage?: string;
  run: (c: Ctx) => React.ReactNode;
  complete?: (c: Ctx, partial: string) => string[];
};

export const THEMES = ["ink", "paper", "phosphor", "amber", "ultraviolet"];
const rw = events.find((e) => e.rwcc)!;
const d = rw.rwcc;
const first = (n: string) => n.split(" ")[0].toLowerCase();
const findPerson = (q: string) => {
  const s = q.toLowerCase().trim();
  if (!s) return null;
  return reels.find((p) => p.slug === s || p.slug.startsWith(s) || first(p.name) === s || p.name.toLowerCase().includes(s) || p.role.toLowerCase() === s) || null;
};
const people = reels.map((p) => first(p.name)).filter((n, i, a) => a.indexOf(n) === i && n !== "to");

function treeOf(n: Node, name: string, path: string): FileTreeElement {
  if (n.type === "file") return { id: path, name };
  return { id: path, name, type: "folder", children: Object.entries(n.children).filter(([k]) => !k.startsWith(".")).map(([k, v]) => treeOf(v, k, `${path}/${k}`)) };
}

function RobotBlock() {
  const [mode, setMode] = useState<Mode>("break");
  return (
    <Paper className="max-w-[560px]">
      <div className="flex flex-wrap gap-2 border-b border-ink p-3">
        {VERBS.map((v) => <button key={v.mode} type="button" onClick={() => setMode(v.mode)} aria-pressed={mode === v.mode} className={`press px-3 py-1.5 text-sm font-semibold ${mode === v.mode ? "bg-uv text-uv-ink" : "border border-ink"}`}>{v.word}</button>)}
      </div>
      <div className="px-[12%] py-4"><Robot mode={mode} /></div>
    </Paper>
  );
}

function Fetch() {
  const rows: [string, React.ReactNode][] = [
    ["club", site.name],
    ["location", "GIIS, Singapore"],
    ["uptime", `${year.start - site.established + 1} seasons (since ${site.established})`],
    ["season", year.label],
    ["kernel", site.tagline.join(" ")],
    ["crew", `${everyone.length} humans, ${core.length} core + ${everyone.length - core.length} OT`],
    ["modules", departments.map((x) => x.code).join(" · ")],
    ["next", <span key="n">{nextEvent.name}, {when(nextEvent)} · <C c="countdown" /></span>],
    ["members", site.membership.open ? <span key="m" className="t-ok">applications open · <C c="apply" /></span> : "closed"],
    ["shell", <span key="s">rc-os · type <C c="help" /></span>],
  ];
  return (
    <div className="t-fetch">
      <div className="t-fetch-logo"><Logo className="size-full" label={null} /></div>
      <div>
        <p className="t-acc t-b">guest@giis-robotics</p>
        <p className="t-dim">{"-".repeat(22)}</p>
        {rows.map(([k, v]) => <p key={k}><span className="t-key">{k}</span> {v}</p>)}
        <p className="t-swatches" aria-hidden="true">{["var(--t-acc)", "var(--t-ok)", "var(--t-warn)", "var(--t-err)", "var(--t-cyan)", "var(--t-fg)", "var(--t-dim)"].map((c) => <i key={c} style={{ background: c }} />)}</p>
      </div>
    </div>
  );
}

function Stats() {
  const [on, setOn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOn(true), 80); return () => clearTimeout(t); }, []);
  const s = [["1.5", "metres, the RWCC maze"], [String(d.maxScore), "points, max per run"], [String(everyone.length), "crew members"], [String(year.start - site.established + 1), "seasons so far"], ["3", "students a team, at most"], ["10", "minutes before a run is out"]];
  return (
    <div className="t-stats">
      {s.map(([v, k]) => <div key={k}><div className="t-stat"><AnimateDigits value={on ? v : v.replace(/\d/g, "0")} /></div><p className="t-dim">{k}</p></div>)}
    </div>
  );
}

const FORTUNES = [
  "There is always one bolt left over.",
  "A broken robot teaches faster than a finished one.",
  "Measure twice, solder once, debug forever.",
  "The difference between a robot that works and one that wins is the detail nobody asked for.",
  "If it powers on, scores, moves or could hurt someone, T&H owns it.",
  "RWCC Circuit Cruisers robots have to find their own way out of a maze. No remote control.",
  "Fast and sloppy loses to slow and precise.",
  "It works on my bench.",
];

export const COMMANDS: Cmd[] = [
  // ---------- club
  { name: "help", aliases: ["?", "commands"], group: "System", desc: "every command, grouped", run: () => <Help /> },
  { name: "about", group: "Club", desc: "who we are and what we believe", run: () => (
    <div className="t-file">
      <p className="t-h1">{site.name}</p>
      <p>Student robotics at GIIS Singapore since {site.established}. Season {year.label}.</p>
      <p className="t-gap" />
      {site.pillars.map((p: { word: string; title: string; body: string }) => <p key={p.word} className="t-li"><span className="t-acc t-b">{p.word}.</span> <span className="t-b">{p.title}</span> <span className="t-dim">{p.body}</span></p>)}
      <p className="t-gap" />
      <p className="t-dim">Next: <C c="crew" /> <C c="rwcc" /> <C c="apply" /></p>
    </div>
  ) },
  { name: "neofetch", aliases: ["fetch", "sysinfo"], group: "Club", desc: "club system info with the logo", run: () => <Fetch /> },
  { name: "stats", group: "Club", desc: "the club in numbers", run: () => <Stats /> },
  { name: "apply", aliases: ["join", "signup"], group: "Club", desc: "member applications (open)", run: (c) => {
    if (site.membership.open) setTimeout(() => window.open(site.membership.url, "_blank", "noopener"), 400);
    return (
      <div className="t-card">
        <p className="t-h1">{site.membership.open ? "Member applications are open." : "Applications are closed."}</p>
        <p>{site.membership.note}</p>
        <p className="t-dim mt-2">The form asks: {site.membership.asks} {site.membership.rules}</p>
        <p className="mt-3"><a className="t-btn" href={site.membership.url} target="_blank" rel="noopener">Open the application form ↗</a></p>
        <p className="t-dim mt-3">Opening it in a new tab. OT applications are a separate intake: {site.applications.open ? "open" : "closed for now"}. Questions? <C c="faq" /></p>
      </div>
    );
  } },
  { name: "faq", group: "Club", desc: "questions people ask", run: () => <FileView name="faq.md" body={(get(["faq.md"]) as { body: string }).body} /> },
  { name: "contact", aliases: ["email", "mail"], group: "Club", desc: "email and Instagram", run: () => (
    <div className="t-file">
      <p><span className="t-key">email</span> <a className="t-link" href={`mailto:${site.email}`}>{site.email}</a></p>
      <p><span className="t-key">instagram</span> <a className="t-link" href={site.instagram.url} target="_blank" rel="noopener">{site.instagram.handle}</a></p>
      <p><span className="t-key">last season</span> <a className="t-link" href={site.pastEvent.url} target="_blank" rel="noopener">{site.pastEvent.name}</a></p>
      <p className="t-dim mt-2">Or just type a question; REV answers.</p>
    </div>
  ) },
  { name: "merch", aliases: ["shop", "hoodie", "tee", "store"], group: "Club", desc: "club hoodies and tees with your name on the back", usage: "merch [status GRC-0001]", complete: (_c, p) => ["status"].filter((x) => x.startsWith(p)), run: (c) => {
    if (c.args[0] === "status") {
      const ref = (c.args[1] || "").toUpperCase();
      if (!MERCH_REF.test(ref)) return <p className="t-err">usage: merch status {merch.refPrefix}-0001 <span className="t-dim">(the reference is in your order email)</span></p>;
      return <MerchStatus refId={ref} />;
    }
    setTimeout(() => c.go("/merch"), 1200);
    return (
      <div className="t-card">
        <p className="t-h1">Merch: logo on the front, your name on the back.</p>
        <Table head={["item", "price", "what"]} rows={enabledProducts().map((p) => [p.name, sgd(p.price + merch.name.surcharge), p.blurb])} />
        <p className="mt-2"><span className="t-key">colours</span> {enabledColours().map((x) => x.name.toLowerCase()).join(", ")}   <span className="t-key">sizes</span> {merch.sizes.join(" ")}</p>
        <p><span className="t-key">name</span> up to {merch.name.max} characters   <span className="t-key">takes</span> {merch.leadTime}   <span className="t-key">pickup</span> GIIS SMART Campus</p>
        <p className="t-dim mt-2">Pay online by card or PayNow. Opening the shop… Already ordered? <C c="merch status" /></p>
      </div>
    );
  } },
  { name: "start", aliases: ["onboard", "newsletter", "subscribe", "signin", "login", "signup"], group: "Club", desc: "sign in or join: get your Club Pass", run: (c) => { setTimeout(() => c.go("/join"), 500); return <p className="t-dim">Opening sign-in. Your Club Pass is one email away.</p>; } },
  { name: "gui", aliases: ["exit", "logout", "site"], group: "System", desc: "go to the visual website", run: (c) => { setTimeout(() => c.go("/gui"), 500); return <p className="t-dim">Leaving the terminal. Bye, builder.</p>; } },
  { name: "open", group: "System", desc: "open a page: gui, events, crew, contact, instagram, apply", usage: "open <page>", complete: (_c, p) => ["gui", "events", "crew", "contact", "start", "instagram", "apply", "rwcc"].filter((x) => x.startsWith(p)), run: (c) => {
    const map: Record<string, string> = { gui: "/gui", home: "/gui", events: "/events", rwcc: "/events#rwcc-circuit-cruisers", crew: "/about", about: "/about", contact: "/contact", join: "/join", start: "/join", instagram: site.instagram.url, apply: site.membership.url };
    const href = map[c.args[0]];
    if (!href) return <p className="t-err">open: unknown page. Try <C c="open events" /> or <C c="open crew" />.</p>;
    setTimeout(() => (href.startsWith("http") ? window.open(href, "_blank", "noopener") : c.go(href)), 400);
    return <p className="t-dim">Opening {c.args[0]}…</p>;
  } },

  // ---------- crew
  { name: "crew", aliases: ["team"], group: "Crew", desc: "everyone, with photos; click one for their reel", usage: "crew [--list]", run: (c) => c.args.includes("--list") ? (
    <Table head={["no", "name", "role", "team"]} rows={reels.map((p) => [String(p.no).padStart(2, "0"), p.name, p.role, p.dept])} onRow={(i) => openReel(reels[i].slug)} />
  ) : (
    <div>
      <div className="t-crew">
        {reels.map((p) => (
          <button key={p.slug} type="button" onClick={() => openReel(p.slug)} className="t-face" aria-label={`${p.name}, ${p.role}. Open reel.`}>
            {p.photo ? <img src={p.photo.replace(/\.jpg$/, "-640.jpg")} alt="" /> : <span className="t-face-none">?</span>}
            <span className="t-face-n">{p.name.split(" ")[0]}</span>
            <span className="t-face-r">{p.dept}</span>
          </button>
        ))}
      </div>
      <p className="t-dim mt-2">Click a face for the intro reel · <C c="crew --list" /> · <C c="ot" /> · <C c="htop" /></p>
    </div>
  ) },
  { name: "ot", aliases: ["departments", "org", "structure"], group: "Crew", desc: "how the club is wired, as a tree", run: () => (
    <Paper className="max-w-[640px] p-4">
      <FileTree elements={[{ id: "club", name: "giis-robotics", type: "folder", children: [
        { id: "core", name: "core", type: "folder", children: core.map((m) => ({ id: m.name, name: `${m.name} · ${m.role}` })) },
        ...ot.map((x) => ({ id: x.code, name: x.code, type: "folder" as const, children: x.members.map((m) => ({ id: `${x.code}${m.role}`, name: `${m.name || "TBA"} · ${m.role}` })) })),
      ] }]} highlightColor="#5b21f0" showIcons defaultOpenIds={["club", "core", ...ot.map((x) => x.code)]} />
    </Paper>
  ) },
  { name: "whois", aliases: ["finger"], group: "Crew", desc: "look someone up", usage: "whois <name>", complete: (_c, p) => people.filter((n) => n.startsWith(p)), run: (c) => {
    const p = findPerson(c.argStr);
    if (!p) return <p className="t-err">whois: nobody called “{c.argStr}”. Try <C c="crew --list" />.</p>;
    return (
      <div className="t-whois">
        {p.photo ? <img src={p.photo.replace(/\.jpg$/, "-640.jpg")} alt={`Portrait of ${p.name}`} /> : <span className="t-face-none">?</span>}
        <div className="t-file">
          <p className="t-h1">{p.name}</p>
          <p><span className="t-key">role</span> {p.role}{p.head ? `, head of ${p.dept}` : ""}</p>
          <p><span className="t-key">team</span> {p.deptName}</p>
          <p><span className="t-key">no.</span> {String(p.no).padStart(2, "0")} of {reels.length}</p>
          {p.bio && <p className="t-quote mt-2">{p.bio}</p>}
          <p><span className="t-key">reel</span> ready · <C c={`reel ${p.slug}`}>play</C></p>
        </div>
      </div>
    );
  } },
  { name: "reel", aliases: ["play"], group: "Crew", desc: "play someone’s intro reel", usage: "reel <name>", complete: (_c, p) => people.filter((n) => n.startsWith(p)), run: (c) => {
    const p = findPerson(c.argStr || "prahaaladh");
    if (!p) return <p className="t-err">reel: no reel for “{c.argStr}”. Try <C c="crew" />.</p>;
    setTimeout(() => openReel(p.slug), 250);
    return <p className="t-dim">▶ Rolling {p.name}’s intro reel… (← → inside the reel to flick through all {reels.length})</p>;
  } },
  { name: "htop", aliases: ["top", "ps"], group: "Crew", desc: "live view of what the crew is doing", run: () => <Htop people={reels} /> },

  // ---------- rwcc
  { name: "rwcc", aliases: ["circuit", "cruisers", "maze"], group: "RWCC", desc: "RWCC Circuit Cruisers, 1 Dec: the briefing", usage: "rwcc [score|rules]", complete: (_c, p) => ["score", "rules"].filter((x) => x.startsWith(p)), run: (c) => {
    const sub = c.args[0];
    if (sub === "score" || sub === "scoring") return <div><Bars data={d.scoring.map((s: { k: string; v: number }) => ({ k: s.k, v: s.v }))} unit=" pts" /><p className="t-dim mt-2">Max {d.maxScore} a run. {d.penalties}</p></div>;
    if (sub === "rules") return <FileView name="rules.md" body={(get(["rwcc", "rules.md"]) as { body: string }).body} />;
    return (
      <div className="t-card">
        <p className="t-h1">RWCC Circuit Cruisers <span className="t-tag">{rw.status}</span></p>
        <p><span className="t-key">when</span> {d.when}</p>
        <p><span className="t-key">who</span> {d.who}</p>
        <p className="mt-2">{d.pitch}</p>
        <div className="mt-4 max-w-[460px]"><LedCountdown to={nextOpens} label="until RWCC Circuit Cruisers" on="#c4b5fd" off="rgba(236,232,244,.08)" maxSize={9} short /></div>
        <p className="t-dim mt-3">Dig in: <C c="rwcc score" /> <C c="rwcc rules" /></p>
      </div>
    );
  } },
  { name: "countdown", aliases: ["timer"], group: "RWCC", desc: "LED countdown to RWCC Circuit Cruisers", run: () => (
    <div className="max-w-[560px]"><LedCountdown to={nextOpens} label="until RWCC Circuit Cruisers" on="#c4b5fd" off="rgba(236,232,244,.08)" maxSize={12} /><p className="t-dim mt-2">to RWCC Circuit Cruisers, {when(nextEvent)}</p></div>
  ) },

  // ---------- season
  { name: "missions", aliases: ["events", "ls-events"], group: "Season", desc: "every event this season", usage: "missions [name]", run: (c) => {
    if (c.args[0]?.startsWith("rwcc") || c.args[0]?.startsWith("circuit")) { c.run("rwcc"); return null; }
    const ev = c.args[0] && events.find((e) => e.name.toLowerCase().includes(c.argStr.toLowerCase()));
    if (ev) return <div className="t-card"><p className="t-h1">{ev.name}</p><p><span className="t-key">lead</span> {ev.lead}</p><p><span className="t-key">when</span> {when(ev)}</p><p><span className="t-key">status</span> {ev.status}</p><p className="mt-2">{ev.blurb}</p>{ev.rwcc && <><p className="mt-2">{ev.rwcc.when}</p>{ev.rwcc.rules.map((x: { k: string; v: string }) => <p key={x.k}><span className="t-key">{x.k.toLowerCase()}</span> {x.v}</p>)}<p className="mt-2"><span className="t-key">score</span> {ev.rwcc.scoring.map((x: { k: string; v: number }) => `${x.k} ${x.v}`).join(" · ")} (max {ev.rwcc.maxScore}). {ev.rwcc.penalties}</p></>}</div>;
    return <Table head={["mission", "run by", "when", "status"]} rows={events.map((e) => [e.name, e.lead, e.tbc ? "TBC" : when(e), e.status])} onRow={(i) => c.run(events[i].rwcc ? "rwcc" : `missions ${events[i].name.split(" ")[0].toLowerCase()}`)} />;
  } },
  { name: "calendar", aliases: ["cal"], group: "Season", desc: "the season as a contribution graph", run: () => (
    <Paper className="overflow-x-auto p-4"><SeasonCalendar from="2026-10-01" to="2027-01-31" days={[{ date: "2026-12-01", label: "RWCC day 1: Circuit Cruisers maze run", level: 4 }, { date: "2026-12-02", label: "RWCC Sports", level: 2 }, { date: "2026-12-03", label: "RWCC Sports", level: 2 }]} /></Paper>
  ) },
  { name: "skills", aliases: ["learn"], group: "Season", desc: "what ends up in your hands", run: () => <div className="max-w-[560px]"><Skills /></div> },

  // ---------- files
  { name: "ls", aliases: ["dir", "ll"], group: "Files", desc: "list files", usage: "ls [path]", complete: (c, p) => completePath(c.cwd, p), run: (c) => {
    const at = resolve(c.cwd, c.args.find((a) => !a.startsWith("-")) || ".");
    const n = at && get(at);
    if (!n) return <p className="t-err">ls: no such file or directory</p>;
    if (n.type === "file") return <p>{at!.at(-1)}</p>;
    const all = c.args.includes("-a") || c.args.includes("-la");
    return <div className="t-ls">{Object.entries(n.children).filter(([k]) => all || !k.startsWith(".")).map(([k, v]) => (
      <C key={k} c={v.type === "dir" ? `cd ${[...at!, k].join("/")}` : `cat ${[...at!, k].join("/")}`}><span className={v.type === "dir" ? "t-dir" : ""}>{k}{v.type === "dir" ? "/" : ""}</span></C>
    ))}</div>;
  } },
  { name: "cd", group: "Files", desc: "change directory", usage: "cd <dir>", complete: (c, p) => completePath(c.cwd, p).filter((x) => x.endsWith("/")), run: (c) => {
    const at = resolve(c.cwd, c.argStr || "~");
    const n = at && get(at);
    if (!n || n.type !== "dir") return <p className="t-err">cd: not a directory: {c.argStr}</p>;
    c.setCwd(at!);
    return null;
  } },
  { name: "pwd", group: "Files", desc: "where you are", run: (c) => <p>~/{c.cwd.join("/")}</p> },
  { name: "cat", aliases: ["less", "more", "bat"], group: "Files", desc: "read a file", usage: "cat <file>", complete: (c, p) => completePath(c.cwd, p), run: (c) => {
    if (!c.argStr) return <p className="t-err">cat: which file? Try <C c="cat README.md" />.</p>;
    const at = resolve(c.cwd, c.argStr);
    const n = at && get(at);
    if (!n) return <p className="t-err">cat: {c.argStr}: no such file</p>;
    if (n.type === "dir") return <p className="t-err">cat: {c.argStr}: is a directory. Try <C c={`ls ${c.argStr}`} />.</p>;
    if (n.open) setTimeout(() => window.open(n.open, "_blank", "noopener"), 300);
    return <FileView name={at!.at(-1)!} body={n.body} />;
  } },
  { name: "tree", group: "Files", desc: "the whole file system", run: () => (
    <Paper className="max-w-[560px] p-4"><FileTree elements={[treeOf(root, "~", "~")]} highlightColor="#5b21f0" showIcons defaultOpenIds={["~", "~/crew", "~/rwcc"]} /></Paper>
  ) },

  // ---------- system
  { name: "clear", aliases: ["cls"], group: "System", desc: "clear the screen (or Ctrl+L)", run: (c) => { c.clear(); return null; } },
  { name: "history", group: "System", desc: "what you typed", run: (c) => <div className="t-file">{c.history.length ? c.history.slice(-30).map((h, i) => <p key={i}><span className="t-dim">{String(i + 1).padStart(3)}</span>  <C c={h} /></p>) : <p className="t-dim">Nothing yet.</p>}</div> },
  { name: "theme", group: "System", desc: `recolour: ${THEMES.join(", ")}`, usage: "theme <name>", complete: (_c, p) => THEMES.filter((t) => t.startsWith(p)), run: (c) => {
    const t = c.args[0];
    if (!t) return <p>Themes: {THEMES.map((x) => <C key={x} c={`theme ${x}`}>{x}</C>)} <span className="t-dim">(now: {c.theme})</span></p>;
    if (!THEMES.includes(t)) return <p className="t-err">theme: unknown theme. Pick {THEMES.join(", ")}.</p>;
    c.setTheme(t);
    return <p className="t-ok">Theme set to {t}.</p>;
  } },
  { name: "date", aliases: ["time", "now"], group: "System", desc: "Singapore date and time", run: () => <p>{new Intl.DateTimeFormat("en-SG", { dateStyle: "full", timeStyle: "medium", timeZone: "Asia/Singapore" }).format(new Date())} <span className="t-dim">SGT</span></p> },
  { name: "whoami", group: "System", desc: "you", run: () => <p>guest <span className="t-dim">(future member? <C c="apply" />)</span></p> },
  { name: "echo", group: "System", desc: "say something back", run: (c) => <p>{c.argStr}</p> },
  { name: "shortcuts", aliases: ["keys", "keybindings"], group: "System", desc: "keyboard shortcuts", run: () => (
    <Table head={["keys", "does"]} rows={[["Tab", "complete a command, name or path"], ["↑ ↓", "walk through history"], ["Ctrl+R", "search history"], ["Ctrl+L", "clear the screen"], ["Ctrl+C", "cancel the line"], ["Ctrl+K or /", "command palette"], ["Ctrl+T", "new tab"], ["Esc", "close menus and reels"]]} />
  ) },
  { name: "man", group: "System", desc: "manual for a command", usage: "man <command>", complete: (_c, p) => COMMANDS.map((x) => x.name).filter((n) => n.startsWith(p)), run: (c) => {
    const k = COMMANDS.find((x) => x.name === c.args[0] || x.aliases?.includes(c.args[0]));
    if (!k) return <p className="t-err">man: no manual entry. Try <C c="help" />.</p>;
    return <div className="t-file"><p className="t-h1">{k.name}</p><p>{k.desc}</p><p><span className="t-key">usage</span> {k.usage || k.name}</p>{k.aliases && <p><span className="t-key">aliases</span> {k.aliases.join(", ")}</p>}<p><span className="t-key">group</span> {k.group}</p></div>;
  } },
  { name: "sudo", group: "System", desc: "nice try", run: (c) => c.argStr.includes("rm") ? <p className="t-err">sudo: permission denied. The robots outvoted you.</p> : <p className="t-warn">guest is not in the sudoers file. This incident will be reported to the Secretary.</p> },
  { name: "ping", group: "System", desc: "check the line to the club", run: () => <Install pkg="giis-robotics.club (64 bytes)" then="pong. 0% packet loss. 100% robotics." /> },
  { name: "install", aliases: ["npm", "pip", "brew"], group: "System", desc: "install a skill", usage: "install <skill>", run: (c) => <Install pkg={c.argStr.replace(/^(i|install)\s+/, "") || "robotics"} then={`installed ${c.argStr.replace(/^(i|install)\s+/, "") || "robotics"}. Side effects: obsession, late nights, joy.`} /> },

  // ---------- fun
  { name: "robot", aliases: ["break", "build", "rc01"], group: "Fun", desc: "the club robot. Break it.", run: () => <RobotBlock /> },
  { name: "matrix", group: "Fun", desc: "digital rain", run: () => <MatrixRain /> },
  { name: "snake", group: "Fun", desc: "eat bolts, avoid yourself", run: () => <Snake /> },
  { name: "robotsay", aliases: ["cowsay", "say"], group: "Fun", desc: "make the robot talk", usage: "robotsay <text>", run: (c) => <RobotSay text={c.argStr || "Build. Break. Obsess. Repeat."} /> },
  { name: "fortune", aliases: ["fact", "wisdom"], group: "Fun", desc: "workshop wisdom", run: () => <RobotSay text={FORTUNES[Math.floor(Math.random() * FORTUNES.length)]} /> },
  { name: "motto", aliases: ["tagline"], group: "Fun", desc: "the four commands", run: () => <p className="t-motto">{site.tagline.map((w: string, i: number) => <span key={w} style={{ animationDelay: `${i * 120}ms` }}>{w} </span>)}</p> },
  { name: "coffee", aliases: ["chai", "tea"], group: "Fun", desc: "fuel", run: () => <pre className="t-pre">{"   ( (\n    ) )\n  ........\n  |      |]\n  \\      /\n   `----'\nBrewing… robots run on this too."}</pre> },

  // ---------- AI
  { name: "rev", aliases: ["ask", "ai"], group: "AI", desc: "ask REV, the club’s AI (or just type a question)", usage: "rev <question>", run: () => null },
];

export const byName = new Map<string, Cmd>();
COMMANDS.forEach((c) => { byName.set(c.name, c); c.aliases?.forEach((a) => byName.set(a, c)); });

// puts a command in the input so you can finish it
function Fill({ c, children }: { c: string; children: React.ReactNode }) {
  const { prefill } = useContext(TermCtx);
  return <button type="button" className="t-cmd" onClick={() => prefill(c)}>{children}</button>;
}

function Help() {
  const groups = ["Club", "Crew", "RWCC", "Season", "Files", "AI", "Fun", "System"] as const;
  return (
    <div className="t-help">
      {groups.map((g) => (
        <div key={g}>
          <p className="t-help-g">{g}</p>
          {COMMANDS.filter((c) => c.group === g).map((c) => (
            <p key={c.name} className="t-help-row">{c.usage?.includes("<") ? <Fill c={c.name + " "}>{c.usage}</Fill> : <C c={c.name}>{c.usage || c.name}</C>} <span className="t-dim">{c.desc}</span></p>
          ))}
        </div>
      ))}
      <p className="t-dim t-help-foot">Anything that isn’t a command goes to REV. <Rich text="Try `rwcc`, `crew`, `snake`, or ask “how do I join?”" /></p>
    </div>
  );
}

export function commandNames() { return [...byName.keys()]; }
export { slugOf };
