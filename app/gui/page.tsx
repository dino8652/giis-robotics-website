import type { Metadata } from "next";
import Link from "next/link";
import { site, year, rwcc, nextOpens, everyone, withPhotos, navEvents, small, when, events, reels } from "@/lib/content";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";
import { Reveal } from "@/components/site/reveal";
import { Stat } from "@/components/site/stat";
import { SeasonCalendar } from "@/components/site/season-calendar";
import { AskRev } from "@/components/site/ask-rev";
import { LedCountdown } from "@/components/site/led";
import { RobotHero } from "@/components/site/robot";
import { TourButton } from "@/components/site/guide";
import { ApplyButton, TerminalTeaser } from "@/components/site/join";
import { Wipe } from "@/components/site/type";
import { MatrixImage } from "@/components/unlumen-ui/matrix-image";
import { CrewRows } from "@/components/site/crew-hero";
import { Reel } from "@/components/site/reel";
import { CursorImageTrail } from "@/components/unlumen-ui/cursor-image-trail";
import { OrbitalImageWheel } from "@/components/unlumen-ui/orbital-image-wheel";
import { TextReveal } from "@/components/unlumen-ui/text-reveal";
import { NextjsShip } from "@/components/unlumen-ui/nextjs-ship";
import { Skills } from "@/components/site/skills";

export const metadata: Metadata = {
  title: { absolute: `${site.name} · ${site.tagline.join(" ")}` },
  description: `The student robotics club at GIIS Singapore, season ${year.label}. Next up: RWCC Circuit Cruisers, an autonomous maze-robot challenge, on 1 December.`,
};

const wrap = "mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)]";
const h2 = "font-display text-[clamp(2.4rem,5.6vw,5.5rem)] font-black leading-[0.92] tracking-[-0.035em] text-balance";
const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "-");

export default function Home() {
  const rw = rwcc!.rwcc;
  const verbImg: Record<string, string> = {
    Build: "/assets/found/soldering.webp",
    Break: "/assets/found/vex-robot.webp",
    Obsess: "/assets/found/wright-glider-960.webp",
    Repeat: "/assets/found/arduino-arm-poster.webp",
  };
  const calendarDays = [
    { date: "2026-12-01", label: "RWCC day 1: Circuit Cruisers maze run", level: 4 },
    { date: "2026-12-02", label: "RWCC Sports", level: 2 },
    { date: "2026-12-03", label: "RWCC Sports", level: 2 },
  ];
  const board = [
    ...events.filter((e) => !e.tbc).map((e, i) => ({ name: e.name, lead: e.lead, when: when(e), status: e.status, live: i === 0, href: `/events#${slug(e.name)}`, note: e.blurb })),
    { name: "More events", lead: "Announced on Instagram first", when: "TBC", status: "Soon", live: false, href: site.instagram.url, note: "Follow @giis.roboticsclub to hear first." },
  ];

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <SiteNav events={navEvents} instagram={site.instagram.url} />
      <main id="main">
        {/* 1. hero: the motto drives the club robot */}
        <section id="intro" aria-label="Introduction">
          {/* the crew trails the cursor, printed like contact-sheet stickers */}
          <CursorImageTrail items={withPhotos.map((p) => <img key={p.name} src={small(p.photo!)} alt="" className="size-full border-2 border-ink object-cover object-[center_25%] shadow-[4px_4px_0_var(--ink)]" />)} itemSize={132} trailLength={7} spawnDistance={110} rotationRange={12}>
          <div className={`${wrap} pt-[clamp(28px,4vw,56px)] pb-4`}>
          <RobotHero
            lead={<p className="text-[1.3rem] leading-[1.45] text-ink-2">We are the robotics club at GIIS Singapore. Since {site.established} we have built robots, broken them, fixed them and built them again. Season <span className="whitespace-nowrap">{year.label}</span> is underway.</p>}
            actions={<><ApplyButton /><Link href="/events" className="btn btn-line">See the missions</Link><TourButton /></>}
          />
          </div>
          </CursorImageTrail>
        </section>

        {/* 2. first scroll: the motto band, then the spec sheet */}
        <div className="mt-[clamp(56px,7vw,96px)] overflow-hidden bg-uv py-5 text-uv-ink" aria-hidden="true">
          <div className="marquee">
            {Array.from({ length: 2 }).map((_, k) => (
              <p key={k} className="font-display shrink-0 whitespace-nowrap pr-[0.5em] text-[clamp(2.4rem,6vw,6rem)] font-black leading-none tracking-[-0.04em]">
                Build. Break. Obsess. Repeat. Build. Break. Obsess. Repeat.&nbsp;
              </p>
            ))}
          </div>
        </div>

        <section className={`${wrap} pt-[clamp(64px,8vw,112px)]`} aria-label="What we believe">
          <TextReveal
            as="p"
            splitBy="words"
            staggerDelay={0.035}
            className="max-w-[22ch] font-display text-[clamp(2rem,4.6vw,4.4rem)] font-black leading-[1.02] tracking-[-0.03em] text-balance"
            text="We touch real parts, not simulations. Motors, sensors, solder and the code that moves them. Things will break. That is the point. Then we fix them, and start the next build the day after."
          />
        </section>

        <section className={`${wrap} py-[clamp(64px,8vw,112px)]`} aria-labelledby="rw-h">
          <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] [&>*]:min-w-0">
            <Wipe id="rw-h" className={h2}>Circuit Cruisers, <span className="whitespace-nowrap">1 December.</span></Wipe>
            <Reveal><p className="text-[1.2rem] leading-[1.55] text-ink-2 lg:pt-3">{rw.pitch}</p></Reveal>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-px border border-ink bg-ink lg:grid-cols-4 [&>*]:min-w-0">
            {[["1.5 m", "Square maze, 300 mm lanes"], ["3", "Students a team, at most"], ["10 min", "Before a run is out"], [String(rw.maxScore), "Points a run, at most"]].map(([v, l]) => (
              <div key={l} className="bg-paper p-[clamp(16px,2.4vw,32px)]"><Stat value={v} label={l} /></div>
            ))}
          </div>

          <div className="grid gap-px border-x border-b border-ink bg-ink lg:grid-cols-2 [&>*]:min-w-0">
            <div className="flex flex-col justify-between gap-8 bg-paper p-[clamp(16px,2.4vw,32px)]">
              <div>
                <p className="text-ink-2">Until RWCC opens</p>
                <div className="mt-4 max-w-[420px] text-uv"><LedCountdown to={nextOpens} label="until RWCC Circuit Cruisers" on="var(--uv)" off="rgb(21 18 29 / .08)" maxSize={9} short /></div>
              </div>
              <dl className="grid gap-px bg-rule sm:grid-cols-2">
                <div className="bg-paper py-3 pr-4"><dt className="text-sm text-ink-2">Who</dt><dd className="mt-1 font-medium">Grades 6–10, teams of up to 3</dd></div>
                <div className="bg-paper py-3 sm:pl-4"><dt className="text-sm text-ink-2">Robot size</dt><dd className="mt-1 font-medium">200 × 150 × 100 mm</dd></div>
                <div className="bg-paper py-3 pr-4"><dt className="text-sm text-ink-2">Touches</dt><dd className="mt-1 font-medium">3 manual, then out</dd></div>
                <div className="bg-paper py-3 sm:pl-4"><dt className="text-sm text-ink-2">Where</dt><dd className="mt-1 font-medium">On site, GIIS SMART Campus</dd></div>
              </dl>
            </div>
            <div className="bg-sheet p-[clamp(16px,2.4vw,32px)] [&_svg]:h-auto [&_svg]:w-full">
              <MatrixImage src="/assets/found/vex-robot.webp" rows={34} cols={56} size={5} gap={2} palette={{ on: "var(--ink)", off: "rgb(21 18 29 / .06)" }} brightness={1.1} ariaLabel="A competition robot, drawn in LED dots" className="max-w-full" />
              <p className="mt-3 text-sm text-ink-2">Fig. 2. A competition robot in LED dots. VEX robot by Noah Wulf, CC BY-SA 4.0.</p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3"><Link href="/events#rwcc-circuit-cruisers" className="btn">Read the rules</Link><Link href="/join" className="btn btn-line">Get notified</Link></div>
        </section>

        {/* the loop the club runs on: a real cycle, so it is numbered */}
        <section className={`${wrap} pb-[clamp(64px,8vw,112px)]`} aria-labelledby="loop-h">
          <Wipe id="loop-h" className={h2}>Our operating system has four commands.</Wipe>
          <ol className="mt-12 grid gap-px border border-ink bg-ink sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
            {site.pillars.map((p: { word: string; title: string; body: string }, i: number) => (
              <li key={p.word} className="verb group flex flex-col bg-paper">
                <div className="aspect-[4/3] overflow-hidden border-b border-ink bg-sheet">
                  <img src={verbImg[p.word]} alt="" loading="lazy" className="size-full object-cover grayscale contrast-125 transition-[filter] duration-300 group-hover:grayscale-0" />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <span className="font-mono text-sm text-ink-2">{i + 1} of 4{i === 3 ? ", then 1" : ""}</span>
                  <p className="font-display mt-3 text-[clamp(2rem,3vw,2.8rem)] font-black leading-none tracking-[-0.03em]">{p.word}.</p>
                  <p className="mt-3 font-semibold">{p.title}</p>
                  <p className="mt-2 text-ink-2">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* what you get your hands on, orbiting the club robot */}
        <section className={`${wrap} pb-[clamp(64px,8vw,112px)]`} aria-labelledby="skills-h">
          <div className="grid items-center gap-x-10 gap-y-10 border-y border-ink py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] [&>*]:min-w-0">
            <div>
              <Wipe id="skills-h" className={h2}>What ends up in your hands.</Wipe>
              <p className="mt-5 max-w-md text-lg text-ink-2">Motors and sensors in the workshop. Sensors, servos and microcontrollers for the robots. Code for all of it.</p>
            </div>
            <Skills />
          </div>
        </section>

        {/* 3. list area: the season as a departures board */}
        <section className={`${wrap} pb-[clamp(64px,8vw,112px)]`} aria-labelledby="dep-h">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Wipe id="dep-h" className={h2}>Missions, <span className="whitespace-nowrap">{year.label}</span>.</Wipe>
            <Link href="/events" className="link font-medium">Every event</Link>
          </div>
          <div className="mt-12 border-y border-ink">
            <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)_8rem] gap-6 border-b border-ink py-3 text-sm text-ink-2 md:grid">
              <span>Event</span><span>Run by</span><span>When</span><span>Status</span>
            </div>
            {board.map((r) => (
              <Link key={r.name} href={r.href} {...(r.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})} className="dep group grid gap-x-6 gap-y-1 border-b border-rule py-5 last:border-0 md:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)_8rem] md:items-baseline">
                <span className="font-display text-[clamp(1.6rem,2.6vw,2.4rem)] font-black leading-none tracking-[-0.03em] transition-colors group-hover:text-uv">{r.name}</span>
                <span className="text-ink-2">{r.lead}</span>
                <span className="font-mono">{r.when}</span>
                <span><span className="tag" data-live={r.live ? "" : undefined}>{r.status}</span></span>
              </Link>
            ))}
          </div>
          <div className="mt-px border-b border-ink py-8">
            <p className="font-display text-2xl font-black tracking-[-0.02em]">October to January</p>
            <p className="mb-6 mt-1 max-w-xl text-ink-2">The dark squares are RWCC: 1 to 3 December. Hover a day.</p>
            <div className="overflow-x-auto"><SeasonCalendar from="2026-10-01" to="2027-01-31" days={calendarDays} /></div>
          </div>
        </section>

        {/* the crew: rows that open into portraits */}
        <section className={`${wrap} pb-[clamp(64px,8vw,112px)]`} aria-labelledby="crew-h">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <Wipe id="crew-h" className={h2}>{everyone.length} humans run the robots.</Wipe>
            <Link href="/about" className="link font-medium">Meet all {everyone.length}</Link>
          </div>
          <p className="mt-4 max-w-xl text-ink-2">Keep scrolling to turn the wheel. Shot after dark at Marina Bay.</p>
        </section>
        <section aria-label="The crew, on a wheel" className="relative">
          <OrbitalImageWheel images={withPhotos.map((p) => ({ src: small(p.photo!), alt: `Portrait of ${p.name}`, label: p.name, subtitle: p.role }))} itemWidth={210} itemHeight={270} turns={1.5} scrollLength={320} />
        </section>
        <section className={`${wrap} pb-[clamp(64px,8vw,112px)]`} aria-label="Every name">
          <p className="max-w-xl text-ink-2">Or hover a name to see them. Click for their intro reel.</p>
          <CrewRows people={reels} />
        </section>

        {/* join + the terminal */}
        <section id="join" className={`${wrap} scroll-mt-24 pb-[clamp(64px,8vw,112px)]`} aria-labelledby="join-h">
          <div className="grid items-stretch gap-px border border-ink bg-ink lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] [&>*]:min-w-0">
            <div className="bg-paper p-[clamp(20px,3vw,44px)]">
              <Wipe id="join-h" className={h2}>{site.membership.open ? "Member applications are open." : "Join the club."}</Wipe>
              <p className="mt-5 max-w-lg text-lg text-ink-2">{site.membership.note} Whether you are an experienced builder or eager to learn, there is a place for you. Write your answers in your own words: AI-written answers are not allowed.</p>
              <ul className="mt-6 grid gap-px border border-rule bg-rule sm:grid-cols-3">
                {[["Who", "GIIS students"], ["Experience", "Builders and beginners"], ["You answer", "Why you, your skills, one invention"]].map(([k, v]) => (
                  <li key={k} className="bg-paper p-4"><p className="text-sm text-ink-2">{k}</p><p className="mt-1 font-semibold">{v}</p></li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap items-center gap-4"><ApplyButton label="Open the application form" /><Link href="/join" className="btn btn-line">Get your Club Pass</Link><p className="text-sm text-ink-2">OT applications are a separate intake, closed for now.</p></div>
            </div>
            <div className="flex flex-col justify-center gap-4 bg-sheet p-[clamp(20px,3vw,44px)]">
              <p className="font-display text-2xl font-black tracking-[-0.02em]">Rather type than click?</p>
              <p className="text-ink-2">RC-OS is the whole club as a terminal: the event rules, the crew, a file system, snake, and REV on the command line.</p>
              <TerminalTeaser />
            </div>
          </div>
        </section>

        {/* ask REV */}
        <section id="rev" className={`${wrap} scroll-mt-24`} aria-labelledby="rev-h">
          <div className="grid gap-px border border-ink bg-ink lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] [&>*]:min-w-0">
            <div className="bg-uv p-[clamp(20px,3vw,40px)] text-uv-ink">
              <h2 id="rev-h" className="font-display text-[clamp(2.4rem,5vw,4.5rem)] font-black leading-[0.92] tracking-[-0.035em]">Ask REV.</h2>
              <p className="mt-4 max-w-sm text-lg text-white/85">The club’s own AI agent. It knows the crew, the events and the RWCC rules, and answers in a sentence or two.</p>
              <Link href="/" className="mt-6 inline-block font-medium underline decoration-white/40 decoration-[1.5px] underline-offset-4 transition-colors hover:decoration-white">Or open the terminal</Link>
              <NextjsShip text="REV" traceColor="#ffffff" traceSecondaryColor="#c6b8fa" traceOpacity={0.28} className="mt-6 max-w-[420px]" />
            </div>
            <div className="bg-sheet p-[clamp(20px,3vw,40px)]">
              <AskRev placeholder="How many touches does my robot get?" intro="Ask about joining, the crew, or how RWCC Circuit Cruisers is scored." suggestions={["Who runs the club?", "How is Circuit Cruisers scored?", "Can another school collaborate?"]} />
            </div>
          </div>
        </section>
      </main>
      <Reel people={reels} />
      <SiteFooter credit={<>Photographs: the GIIS Robotics crew at Marina Bay. Pictures of the wider world: Wright Glider reproduction, CC0; <a href="https://commons.wikimedia.org/w/index.php?curid=96809921">VEX robot</a> by Noah Wulf and <a href="https://commons.wikimedia.org/wiki/File:Hand-made_robotic_arm_with_Arduino.webm">Arduino arm</a> by Giacomo Alessandroni, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>; <a href="https://commons.wikimedia.org/w/index.php?curid=105320450">soldering</a> by cchana, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>.</>} />
    </>
  );
}
