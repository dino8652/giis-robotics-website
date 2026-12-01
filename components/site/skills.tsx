"use client";

import { Cog, Radar, Zap, Code2, RotateCw, Box, Printer, Layers } from "lucide-react";
import { OrbitingSkills } from "@/components/unlumen-ui/orbiting-skills";

// The things members actually work with (from the pillars and the workshop), orbiting the robot.
const items = [
  { label: "Motors", icon: <Cog className="size-4" /> },
  { label: "Sensors", icon: <Radar className="size-4" /> },
  { label: "Solder", icon: <Zap className="size-4" /> },
  { label: "Code", icon: <Code2 className="size-4" /> },
  { label: "Servos", icon: <RotateCw className="size-4" /> },
  { label: "CAD", icon: <Box className="size-4" /> },
  { label: "3D printing", icon: <Printer className="size-4" /> },
  { label: "Arduino", icon: <Layers className="size-4" /> },
];

export function Skills() {
  return (
    <div className="skills-orbit circuit-grid relative grid min-h-[420px] place-items-center overflow-hidden border border-ink">
      <OrbitingSkills items={items} radius={160} duration={26} followCursor={false}>
        <svg viewBox="0 0 100 92" width="132" height="122" aria-hidden="true">
          <path d="M50 16 V6" stroke="var(--ink)" strokeWidth="3.5" />
          <circle cx="50" cy="6" r="5.5" fill="var(--uv)" stroke="var(--ink)" strokeWidth="2.5" className="robot-ping" />
          <rect x="11" y="28" width="8" height="18" rx="2" fill="var(--uv)" stroke="var(--ink)" strokeWidth="2.5" />
          <rect x="81" y="28" width="8" height="18" rx="2" fill="var(--uv)" stroke="var(--ink)" strokeWidth="2.5" />
          <rect x="17" y="15" width="66" height="47" rx="9" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3.5" />
          <rect x="24" y="22" width="52" height="33" rx="6" fill="var(--ink)" />
          <circle cx="40" cy="36" r="6.5" fill="var(--paper)" /><circle cx="60" cy="36" r="6.5" fill="var(--paper)" />
          <circle cx="40" cy="37" r="3.2" fill="var(--uv)" /><circle cx="60" cy="37" r="3.2" fill="var(--uv)" />
          <path d="M43 46 q7 5 14 0" fill="none" stroke="var(--paper)" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="29" y="66" width="42" height="24" rx="4" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3.5" />
          <circle cx="50" cy="78" r="4" fill="var(--uv)" className="robot-led" />
        </svg>
      </OrbitingSkills>
    </div>
  );
}
