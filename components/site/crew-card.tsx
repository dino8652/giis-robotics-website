"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Play } from "lucide-react";
import type { ReelPerson } from "@/lib/content";
import { openReel, NoPhoto } from "@/components/site/reel";
import { Tilt } from "@/components/unlumen-ui/tilt";
import { ImageZoom, Image } from "@/components/unlumen-ui/primitives/effects/image-zoom";
import { Tabs, TabsHighlight, TabsHighlightItem, TabsList, TabsTrigger } from "@/components/unlumen-ui/primitives/animate/tabs";

const pad = (n: number) => String(n).padStart(2, "0");
export const hasReel = (p: ReelPerson) => !!(p.video || p.bio);
const small = (src: string) => src.replace(/\.jpg$/, "-640.jpg");

// A crew ID card. The whole card opens that person's intro reel.
export function CrewCard({ p, big = false }: { p: ReelPerson; big?: boolean }) {
  const live = hasReel(p);
  return (
    <Tilt rotationFactor={big ? 5 : 7} className="h-full">
      <button
        type="button"
        onClick={() => openReel(p.slug)}
        aria-label={`${p.name}, ${p.role}. ${live ? "Play intro reel" : "Intro reel in production"}`}
        className="crew-card group flex h-full w-full flex-col border-[1.5px] border-ink bg-sheet text-left"
      >
        <span className="flex items-center justify-between border-b border-ink px-3 py-2 font-mono text-xs">
          <span>No. {pad(p.no)}</span>
          <span className="flex items-center gap-2">
            {p.dept === "Core" ? "Core" : p.dept}
            <span className={`size-2 ${live ? "bg-uv robot-ping" : "bg-ink-3"}`} aria-hidden="true" />
          </span>
        </span>
        <span className="relative block aspect-[4/5] overflow-hidden border-b border-ink bg-ink">
          {p.photo ? (
            <ImageZoom zoomScale={1.35} zoomOnClick={false}>
              <Image src={big ? p.photo : small(p.photo)} alt="" style={{ objectPosition: "center 28%" }} />
            </ImageZoom>
          ) : (
            <NoPhoto name={p.name} className="size-full bg-paper" />
          )}
        </span>
        <span className="flex flex-1 flex-col gap-1 p-4">
          <span className={`font-display font-black leading-[0.95] tracking-[-0.025em] ${big ? "text-[clamp(1.6rem,2.4vw,2.2rem)]" : "text-xl"}`}>{p.name}</span>
          <span className="text-sm text-ink-2">{p.role}{p.head ? `, head of ${p.dept}` : ""}</span>
          <span className={`mt-3 inline-flex w-fit items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium transition-colors ${live ? "bg-uv text-uv-ink" : "border border-ink group-hover:bg-ink group-hover:text-paper"}`}>
            <Play className="size-3.5" aria-hidden="true" /> {live ? "Play reel" : "Reel coming soon"}
          </span>
        </span>
      </button>
    </Tilt>
  );
}

type Dept = { code: string; name: string; charter: string; owns: string[] };

// The Operational Team, filterable by department with animated tabs.
export function CrewBoard({ people, departments }: { people: ReelPerson[]; departments: Dept[] }) {
  const [tab, setTab] = useState("all");
  const ot = people.filter((p) => p.dept !== "Core");
  const shown = tab === "all" ? ot : ot.filter((p) => p.dept === tab);
  const dep = departments.find((d) => d.code === tab);
  const tabs = [{ v: "all", l: `All ${ot.length}` }, ...departments.map((d) => ({ v: d.code, l: d.code }))];

  return (
    <div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsHighlight className="bg-ink">
          <TabsList aria-label="Filter by department" className="flex flex-wrap gap-0 border-[1.5px] border-ink">
            {tabs.map((t) => (
              <TabsHighlightItem key={t.v} value={t.v}>
                <TabsTrigger value={t.v} className="relative min-h-11 px-4 text-base font-semibold transition-colors data-[state=active]:text-paper sm:px-6">{t.l}</TabsTrigger>
              </TabsHighlightItem>
            ))}
          </TabsList>
        </TabsHighlight>
      </Tabs>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="mt-6 min-h-[4.5rem]">
          {dep ? (
            <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-10">
              <p className="font-display text-3xl font-black tracking-[-0.025em]">{dep.name}</p>
              <div>
                <p className="text-lg">{dep.charter}</p>
                <p className="mt-1 text-sm text-ink-2">Owns {dep.owns.join(", ").toLowerCase()}.</p>
              </div>
            </div>
          ) : (
            <p className="max-w-2xl text-lg text-ink-2">Twelve people across four departments. Each department has a head and two leads. Pick a department, or tap anyone to open their reel.</p>
          )}
        </motion.div>
      </AnimatePresence>

      <motion.ul layout className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((p, i) => (
            <motion.li key={p.slug} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25, delay: i * 0.03, ease: [0.23, 1, 0.32, 1] }}>
              <CrewCard p={p} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </div>
  );
}
