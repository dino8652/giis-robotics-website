import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { site, year, core, ot, departments, everyone, withPhotos, navEvents, small, reels } from "@/lib/content";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";
import { Reveal } from "@/components/site/reveal";
import { Reel } from "@/components/site/reel";
import { CrewCard, CrewBoard } from "@/components/site/crew-card";
import { CrewFaces, CrewWords } from "@/components/site/crew-hero";
import { CursorProvider, Cursor, CursorFollow } from "@/components/unlumen-ui/cursor";
import { FloatingTooltipProvider, FloatingTooltipTrigger } from "@/components/unlumen-ui/floating-tooltip";
import { FileTree, type FileTreeElement } from "@/components/unlumen-ui/file-tree";
import { Tilt } from "@/components/unlumen-ui/tilt";
import { PerspectiveFlow } from "@/components/unlumen-ui/perspective-flow";

export const metadata: Metadata = {
  title: "Crew",
  description: `The ${everyone.length} students running GIIS Robotics Club in ${year.label}: the Core and the Operational Team.`,
};

export default function Crew() {
  const org: FileTreeElement[] = [
    {
      id: "club", name: "giis-robotics", type: "folder", defaultOpen: true, children: [
        { id: "core", name: "core", type: "folder", defaultOpen: true, children: core.map((m) => ({ id: m.name, name: `${m.name} · ${m.role}`, highlight: true })) },
        { id: "ot", name: "operational-team", type: "folder", defaultOpen: true, children: ot.map((d) => ({
          id: d.code, name: d.code, type: "folder" as const, children: d.members.map((m) => ({ id: `${d.code}-${m.role}`, name: `${m.name || "TBA"} · ${m.role}` })),
        })) },
      ],
    },
  ];

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <SiteNav events={navEvents} instagram={site.instagram.url} />
      <main id="main">
        <section className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)] pb-12 pt-20">
          <Reveal>
            <h1 className="font-display text-[clamp(3rem,8vw,8.5rem)] font-black leading-[0.88] tracking-[-0.045em]">The crew.</h1>
            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 font-display text-[clamp(1.6rem,3.4vw,3rem)] font-black tracking-[-0.03em]">
              <span>Fifteen</span><CrewWords />
            </div>
            <p className="mt-6 max-w-2xl text-xl text-ink-2">{everyone.length} students run GIIS Robotics in {year.label.replace(" – ", "–")}: a Core of {core.length} and an Operational Team of {everyone.length - core.length} across four departments. Everyone gets an intro reel.</p>
          </Reveal>
          <Reveal delay={0.1} className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-6">
            <CrewFaces people={reels} />
            <FloatingTooltipProvider>
              <div className="flex flex-wrap gap-2">
                {departments.map((d) => (
                  <FloatingTooltipTrigger key={d.code} content={d.name} description={d.charter}>
                    <a href="#departments" className="press inline-flex min-h-11 items-center border border-ink bg-sheet px-4 text-base font-semibold hover:bg-ink hover:text-paper">{d.code}</a>
                  </FloatingTooltipTrigger>
                ))}
              </div>
            </FloatingTooltipProvider>
          </Reveal>
        </section>

        {/* the Core: photos tilt, a custom cursor offers the reel */}
        <section id="core" className="mx-auto max-w-[1320px] scroll-mt-20 px-[clamp(16px,3vw,40px)] py-16" aria-labelledby="core-h">
          <Reveal><h2 id="core-h" className="font-display text-[clamp(2.4rem,5vw,4.75rem)] font-black leading-[0.92] tracking-[-0.035em] text-balance">The Core.</h2></Reveal>
          <CursorProvider className="mt-10 grid gap-6 md:grid-cols-3">
            {reels.filter((p) => p.dept === "Core").map((p, i) => (
              <Reveal key={p.slug} delay={i * 0.08} className="cursor-none">
                <CrewCard p={p} big />
              </Reveal>
            ))}
            <Cursor className="text-uv" />
            <CursorFollow className="bg-uv px-3 py-1.5 text-sm font-medium text-uv-ink">Play intro reel</CursorFollow>
          </CursorProvider>
        </section>

        {/* the structure, as a file tree */}
        <section className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)] py-16" aria-labelledby="org-h">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
            <Reveal>
              <h2 id="org-h" className="font-display text-[clamp(2.4rem,5vw,4.75rem)] font-black leading-[0.92] tracking-[-0.035em] text-balance">How the club is wired.</h2>
              <p className="mt-5 text-lg text-muted-foreground">The Core sits above the Operational Team. Each of the four departments has a head and two leads. Open a folder to see who.</p>
            </Reveal>
            <Reveal delay={0.1} className="border-[1.5px] border-ink bg-sheet p-6">
              <FileTree elements={org} highlightColor="#5b21f0" showIcons defaultOpenIds={["club", "core", "ot"]} />
            </Reveal>
          </div>
        </section>

        {/* the Operational Team: ID cards, filtered by department */}
        <section id="departments" className="mx-auto max-w-[1320px] scroll-mt-20 px-[clamp(16px,3vw,40px)] py-16" aria-labelledby="dep-h">
          <Reveal><h2 id="dep-h" className="font-display text-[clamp(2.4rem,5vw,4.75rem)] font-black leading-[0.92] tracking-[-0.035em] text-balance">The Operational Team.</h2></Reveal>
          <div className="mt-10">
            <CrewBoard people={reels} departments={departments} />
          </div>
        </section>

        {/* the night shoot: the photo wall tilts in 3D as it scrolls past */}
        <section className="py-16" aria-labelledby="night-h">
          <div className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)]">
            <Reveal><h2 id="night-h" className="font-display text-[clamp(2.4rem,5vw,4.75rem)] font-black leading-[0.92] tracking-[-0.035em] text-balance">After dark at Marina Bay.</h2></Reveal>
            <p className="mt-4 max-w-xl text-lg text-ink-2">The crew photo shoot, one evening by the bay. Keep scrolling.</p>
          </div>
          <div className="mt-12 px-[clamp(16px,3vw,40px)]">
            <PerspectiveFlow images={withPhotos.map((p) => ({ src: small(p.photo!), alt: `${p.name}, ${p.role}` }))} maxWidth="1100px" minItemWidth={240} gap="1.5rem" />
          </div>
        </section>

        <section className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)] py-16">
          <Reveal className="flex flex-col items-start justify-between gap-6 border border-border bg-card p-8 md:flex-row md:items-center md:p-12">
            <div>
              <p className="font-display text-3xl font-black tracking-[-0.025em]">{site.membership.open ? "Member applications are open." : "Applications are closed."}</p>
              <p className="mt-2 text-lg text-muted-foreground">{site.membership.open ? `Become one of the builders. ${site.membership.rules}` : site.applications.next} OT applications: {site.applications.open ? "open" : "closed for now"}.</p>
            </div>
            {site.membership.open ? <a href={site.membership.url} target="_blank" rel="noopener" className="btn btn-uv">Apply to join ↗</a> : <Link href="/contact" className="btn">Ask us <ArrowRight className="size-4" /></Link>}
          </Reveal>
        </section>
      </main>
      <Reel people={reels} />
      <SiteFooter />
    </>
  );
}
