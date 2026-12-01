// A small read-only file system of the club, built from lib/site.js, for ls / cd / cat / tree.
import { site, events, core, ot, departments, everyone, slugOf, year } from "@/lib/content";

export type Node = { type: "dir"; children: Record<string, Node> } | { type: "file"; body: string; open?: string };

const md = (lines: (string | false | null | undefined)[]) => lines.filter((l) => l !== false && l != null).join("\n");
const d = events.find((e) => e.rwcc)?.rwcc;

function crewFile(p: (typeof everyone)[number]) {
  const dep = departments.find((x) => x.code === p.dept);
  return md([
    `# ${p.name || "To be announced"}`,
    `role: ${p.role}`,
    `team: ${dep ? `${dep.code} (${dep.name})` : "The Core"}`,
    `photo: ${p.photo ? "yes" : "coming soon"}`,
    `reel: run \`reel ${slugOf(p)}\``,
    p.bio && `
> ${p.bio}`,
  ]);
}

export const root: Node = {
  type: "dir",
  children: {
    "README.md": { type: "file", body: md([
      `# ${site.name}`,
      `${site.tagline.join(" ")}`,
      ``,
      `Student robotics at GIIS Singapore since ${site.established}. Season ${year.label}.`,
      ``,
      `Try \`ls\`, \`cd crew\`, \`cat rwcc/rules.md\`, \`tree\`, or just ask a question.`,
    ]) },
    "apply.md": { type: "file", open: site.membership.url, body: md([
      `# ${site.membership.title}`,
      site.membership.note,
      ``,
      `asks: ${site.membership.asks}`,
      `rules: ${site.membership.rules}`,
      ``,
      `Run \`apply\` to open the form.`,
      `OT applications: ${site.applications.open ? "open" : site.applications.closed}`,
    ]) },
    crew: {
      type: "dir",
      children: {
        core: { type: "dir", children: Object.fromEntries(core.map((p) => [`${slugOf(p)}.md`, { type: "file" as const, body: crewFile(p) }])) },
        ...Object.fromEntries(ot.map((dep) => [dep.code.toLowerCase().replace(/[^a-z]/g, ""), {
          type: "dir" as const,
          children: Object.fromEntries(dep.members.map((m) => [`${slugOf(m)}.md`, { type: "file" as const, body: crewFile({ ...m, dept: dep.code }) }])),
        }])),
      },
    },
    events: {
      type: "dir",
      children: Object.fromEntries(events.filter((e) => !e.tbc).map((e) => [`${e.name.toLowerCase().replace(/[^a-z]+/g, "-")}.md`, { type: "file" as const, body: md([
        `# ${e.name}`, `lead: ${e.lead}`, `status: ${e.status}`, `when: ${e.rwcc?.when || "TBC"}`, ``, e.blurb, ...(e.rwcc ? [``, ...e.rwcc.rules.map((x: { k: string; v: string }) => `- ${x.k}: ${x.v}`), ``, `score (max ${e.rwcc.maxScore}): ${e.rwcc.scoring.map((x: { k: string; v: number }) => `${x.k} ${x.v}`).join(", ")}. ${e.rwcc.penalties}`] : []),
      ]) }])),
    },
    rwcc: {
      type: "dir",
      children: d ? {
        "briefing.md": { type: "file", body: md([`# RWCC Circuit Cruisers`, `when: ${d.when}`, `who: ${d.who}`, `theme: ${d.theme}`, ``, d.pitch]) },
        "rules.md": { type: "file", body: md([`# Rules`, ...d.rules.map((r: { k: string; v: string }) => `- ${r.k}: ${r.v}`), ``, d.note]) },
        "scoring.csv": { type: "file", body: ["part,points", ...d.scoring.map((s: { k: string; v: number }) => `"${s.k}",${s.v}`), `max,${d.maxScore}`].join("\n") },
      } : {},
    },
    departments: {
      type: "dir",
      children: Object.fromEntries(departments.map((x) => [`${x.code.toLowerCase().replace(/[^a-z]/g, "")}.md`, { type: "file" as const, body: md([`# ${x.code}: ${x.name}`, `head: ${x.head}`, ``, x.charter, ``, `owns:`, ...x.owns.map((o) => `- ${o}`)]) }])),
    },
    "faq.md": { type: "file", body: md(site.faq.flatMap((f: { q: string; a: string }) => [`## ${f.q}`, f.a, ""])) },
    ".secret": { type: "file", body: "There is always one bolt left over. Nobody knows where it goes." },
  },
};

export function resolve(cwd: string[], path = ""): string[] | null {
  const parts = path.startsWith("/") || path.startsWith("~") ? [] : [...cwd];
  for (const seg of path.replace(/^~\/?/, "").split("/").filter(Boolean)) {
    if (seg === ".") continue;
    if (seg === "..") { parts.pop(); continue; }
    parts.push(seg);
  }
  return get(parts) ? parts : null;
}

export function get(parts: string[]): Node | null {
  let n: Node = root;
  for (const p of parts) {
    if (n.type !== "dir" || !n.children[p]) return null;
    n = n.children[p];
  }
  return n;
}

// for tab completion of paths
export function complete(cwd: string[], partial: string): string[] {
  const i = partial.lastIndexOf("/");
  const dirPath = i >= 0 ? partial.slice(0, i + 1) : "";
  const stem = i >= 0 ? partial.slice(i + 1) : partial;
  const dir = resolve(cwd, dirPath || ".");
  const n = dir && get(dir);
  if (!n || n.type !== "dir") return [];
  return Object.entries(n.children)
    .filter(([k]) => k.startsWith(stem) && (stem.startsWith(".") || !k.startsWith(".")))
    .map(([k, v]) => dirPath + k + (v.type === "dir" ? "/" : ""));
}
