"use client";

import { GithubGraph, type GithubContribution } from "@/components/unlumen-ui/github-graph";

type Day = { date: string; label: string; level: number };

// The season as a contribution graph (Unlumen GithubGraph), fed with the club's real dates.
export function SeasonCalendar({ from, to, days }: { from: string; to: string; days: Day[] }) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const data: GithubContribution[] = [];
  for (let t = new Date(`${from}T00:00:00Z`); t <= new Date(`${to}T00:00:00Z`); t = new Date(t.getTime() + 864e5)) {
    const date = t.toISOString().slice(0, 10);
    const d = byDate.get(date);
    data.push({ date, count: d ? d.level : 0, level: d ? d.level : 0 });
  }
  return (
    <GithubGraph
      data={data}
      months={4}
      variant="paper"
      animation="wave"
      ambientEffect="twinkle"
      autoFit
      showLegend={false}
      showAccount={false}
      graphLabel="The 2026–27 season calendar, with RWCC marked from 1 to 3 December"
      formatLabel={(c) => {
        const d = byDate.get(c.date);
        const when = new Intl.DateTimeFormat("en-SG", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${c.date}T00:00:00Z`));
        return d ? `${d.label} · ${when}` : when;
      }}
    />
  );
}
