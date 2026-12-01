import type { Metadata } from "next";
import { Car, Mountain, Lock, Archive } from "lucide-react";
import { site, year, events, navEvents, when, nextEvent, nextOpens } from "@/lib/content";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";
import { Reveal } from "@/components/site/reveal";
import { Stat } from "@/components/site/stat";
import { LedCountdown } from "@/components/site/led";
import { PinnedList } from "@/components/unlumen-ui/pinned-list";

export const metadata: Metadata = {
  title: "Events",
  description: `GIIS Robotics Club ${year.label}: RWCC Circuit Cruisers on 1 December, the Pinnacle Event and more to come.`,
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "-");

export default function Events() {
  const flagships = events.filter((e) => !e.tbc);
  const more = events.find((e) => e.tbc);
  const log = [
    ...flagships.map((e, i) => ({ id: slug(e.name), name: e.name, subtitle: `${e.lead} · ${when(e)}`, icon: i ? <Mountain size={20} /> : <Car size={20} /> })),
    { id: "more", name: "More, still classified", subtitle: "Lands on Instagram first", icon: <Lock size={20} /> },
    { id: "blueprint", name: `${site.pastEvent.name}, last season`, subtitle: "Completed", icon: <Archive size={20} /> },
  ];

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <SiteNav events={navEvents} instagram={site.instagram.url} />
      <main id="main">
        {/* hero: the countdown on an LED matrix */}
        <section className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)] pb-16 pt-20">
          <Reveal>
            <h1 className="font-display text-[clamp(3rem,8vw,8.5rem)] font-black leading-[0.88] tracking-[-0.045em]">The season.</h1>
            <p className="mt-6 max-w-xl text-xl text-muted-foreground">RWCC Circuit Cruisers is on 1 December, then the Pinnacle Event and a few surprises through {year.end}.</p>
          </Reveal>
          <Reveal delay={0.1} className="relative mt-12 border border-ink bg-uv text-uv-ink">
            <div className="relative p-[clamp(20px,4vw,48px)]">
              <p className="font-medium text-white/85">Until {nextEvent.name}, {when(nextEvent)}</p>
              <div className="mt-6 text-white"><LedCountdown to={nextOpens} label={`until ${nextEvent.name}`} on="#ffffff" off="rgb(255 255 255 / .16)" maxSize={14} /></div>
            </div>
          </Reveal>
        </section>

        {/* the flagships */}
        {flagships.map((e, i) => (
          <section key={e.name} id={slug(e.name)} className="mx-auto max-w-[1320px] scroll-mt-20 px-[clamp(16px,3vw,40px)] py-16" aria-labelledby={`fl-${i}`}>
            <Reveal className="grid items-center gap-10 overflow-hidden border border-border bg-card md:grid-cols-2">
              <img src={`/assets/found/${i ? "soldering" : "vex-robot"}.webp`} alt={i ? "Hands soldering a small circuit board" : "A competition robot built from metal kit parts"} className="h-full min-h-72 w-full object-cover" loading="lazy" />
              <div className="p-8 md:p-10">
                <p className="text-uv">Flagship, {e.status.toLowerCase()}</p>
                <h2 id={`fl-${i}`} className="mt-3 font-display text-[clamp(2rem,3.6vw,3rem)] font-black leading-[0.95] tracking-[-0.03em]">{e.name}</h2>
                <p className="mt-4 text-lg text-muted-foreground">{e.blurb}</p>
                <p className="mt-6 text-sm text-muted-foreground">Led by {e.lead} · {when(e)}</p>
                {e.rwcc && <p className="mt-3 text-sm text-muted-foreground">{e.rwcc.when}</p>}
              </div>
            </Reveal>
            {e.rwcc && <RwccDetails r={e.rwcc} />}
          </section>
        ))}

        {/* your season */}
        <section className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)] py-24" aria-labelledby="log-h">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
            <Reveal>
              <h2 id="log-h" className="font-display text-[clamp(2.4rem,5vw,4.75rem)] font-black leading-[0.92] tracking-[-0.035em] text-balance">Your season.</h2>
              <p className="mt-5 text-lg text-muted-foreground">Pin the events you’re coming to and they move to the top. {more?.blurb}</p>
            </Reveal>
            <Reveal delay={0.1}><PinnedList items={log} /></Reveal>
          </div>
        </section>
      </main>
      <SiteFooter credit={<>Pictures of the wider world, not the club’s own: <a href="https://commons.wikimedia.org/w/index.php?curid=96809921">VEX Robotics Competition Robot with Cap</a> by Noah Wulf, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/w/index.php?curid=105320450">Hobbies (24443540461)</a> by cchana, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>. Via Wikimedia Commons.</>} />
    </>
  );
}

type KV = { k: string; v: string | number };
function RwccDetails({ r }: { r: { theme: string; who: string; pitch: string; rules: KV[]; scoring: KV[]; maxScore: number; penalties: string; note: string } }) {
  return (
    <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_1.4fr]">
      <Reveal>
        <h3 className="font-display text-[clamp(2rem,4vw,3.5rem)] font-black leading-[0.92] tracking-[-0.035em] text-balance">One maze, no remote.</h3>
        <p className="mt-5 text-lg text-muted-foreground">{r.pitch}</p>
        <p className="mt-4 text-muted-foreground">{r.who}</p>
        <p className="mt-4 text-sm text-muted-foreground">RWCC 2026 theme: {r.theme}</p>
      </Reveal>
      <Reveal delay={0.1}>
        <dl className="divide-y divide-border border-y border-border">
          {r.rules.map((x) => (
            <div key={x.k} className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr]">
              <dt className="font-semibold">{x.k}</dt>
              <dd className="text-muted-foreground">{x.v}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
      <Reveal>
        <h3 className="font-display text-[clamp(2rem,4vw,3.5rem)] font-black leading-[0.92] tracking-[-0.035em]">{r.maxScore} points.</h3>
        <p className="mt-4 rounded-2xl border border-border bg-card p-4 text-muted-foreground">{r.penalties}</p>
        <p className="mt-4 text-sm text-muted-foreground">{r.note}</p>
      </Reveal>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {r.scoring.map((x, i) => (
          <Reveal key={x.k} delay={i * 0.05} className="rounded-3xl border border-border bg-card p-6"><Stat value={String(x.v)} label={x.k} /></Reveal>
        ))}
      </div>
    </div>
  );
}
