"use client";

import type { ReelPerson } from "@/lib/content";
import { openReel } from "@/components/site/reel";
import { AvatarGroup, AvatarGroupTooltip } from "@/components/unlumen-ui/primitives/animate/avatar-group";
import { RotatingTextContainer, RotatingText } from "@/components/unlumen-ui/primitives/texts/rotating";
import { HoverExpand } from "@/components/unlumen-ui/hover-expand";

const small = (src: string) => src.replace(/\.jpg$/, "-640.jpg");

// Everyone's face in one stack. Hover lifts a face and names it; tap opens the reel.
export function CrewFaces({ people }: { people: ReelPerson[] }) {
  const faces = people.filter((p) => p.photo);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <AvatarGroup className="-space-x-3" translate="-22%">
        {faces.map((p) => (
          <button key={p.slug} type="button" onClick={() => openReel(p.slug)} aria-label={`Open ${p.name}’s intro reel`} className="block size-10 overflow-hidden rounded-full border-2 border-paper bg-ink outline-ink sm:size-14">
            <img src={small(p.photo!)} alt="" className="size-full object-cover object-[center_25%]" />
            <AvatarGroupTooltip className="pointer-events-none z-50 whitespace-nowrap bg-ink px-2.5 py-1.5 text-sm font-medium text-paper">{p.name}</AvatarGroupTooltip>
          </button>
        ))}
      </AvatarGroup>
      <span className="text-sm text-ink-2">Tap a face<br />for their reel</span>
    </div>
  );
}

// "Fifteen builders." / "breakers." / ... cycles under the headline.
export function CrewWords() {
  return (
    <RotatingTextContainer text={["builders.", "breakers.", "fixers.", "obsessives.", "humans."]} duration={1800} className="relative inline-block min-w-[9ch] overflow-hidden py-1 text-uv">
      <RotatingText />
    </RotatingTextContainer>
  );
}

// Homepage crew list: rows open into a full portrait; clicking opens the reel.
export function CrewRows({ people }: { people: ReelPerson[] }) {
  const list = people.filter((p) => p.photo);
  return (
    <HoverExpand
      className="mt-6 text-ink"
      portrait
      collapsedHeight={72}
      expandedHeight={400}
      actionLabel="Play intro reel"
      onSelect={(i) => openReel(list[i].slug)}
      items={list.map((p) => ({ label: p.name, sublabel: p.role, description: p.dept === "Core" ? "The Core" : p.deptName, image: small(p.photo!), imageAlt: `Portrait of ${p.name}` }))}
    />
  );
}
