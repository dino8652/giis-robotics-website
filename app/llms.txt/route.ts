import { site } from "@/lib/site";
import { ORIGIN } from "@/lib/seo";
import { rwcc } from "@/lib/content";

// A plain-text summary for AI assistants and answer engines (the llms.txt convention).

export function GET() {
  const r = rwcc?.rwcc;
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.name} is the student robotics club at GIIS (Global Indian International School), Singapore, active since ${site.established}. ${site.tagline.join(" ")} The club is ${site.sponsor.line.toLowerCase()}.`,
    "",
    "## Pages",
    `- [Home (RC-OS terminal)](${ORIGIN}/): an interactive terminal with the whole club inside`,
    `- [Visual site](${ORIGIN}/gui): the club, its crew and its season`,
    `- [Events](${ORIGIN}/events): the season, RWCC Circuit Cruisers details and rules`,
    `- [The crew](${ORIGIN}/about): the people and departments`,
    `- [Contact](${ORIGIN}/contact): email, Instagram and FAQ`,
    "",
    "## RWCC 2026: Circuit Cruisers",
    r ? `- When: ${r.when}` : "",
    r ? `- Who: ${r.who}` : "",
    r ? `- The challenge: ${r.pitch}` : "",
    ...(r?.rules || []).map((x: { k: string; v: string }) => `- ${x.k}: ${x.v}`),
    r ? `- Scoring (out of ${r.maxScore}): ${r.scoring.map((x: { k: string; v: number }) => `${x.k} ${x.v}`).join("; ")}` : "",
    "- Venue: GIIS SMART Campus, 27 Punggol Field Walk, Singapore 828649",
    "",
    "## Contact",
    `- Email: ${site.email}`,
    `- Instagram: ${site.instagram.url}`,
    "",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "");
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
