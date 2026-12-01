// The club mark (the robot ship from the logo), redrawn in ink and ultraviolet with no tile
// behind it, so it sits straight on the paper. It blinks now and then.
export function Logo({ className = "size-10", label = "GIIS Robotics Club" }: { className?: string; label?: string | null }) {
  return (
    <svg viewBox="0 0 200 200" className={`logo-mark overflow-visible ${className}`} role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}>
      <ellipse cx="100" cy="128" rx="92" ry="24" transform="rotate(-14 100 128)" fill="none" stroke="var(--uv)" strokeWidth="7" opacity=".45" />
      <circle cx="100" cy="20" r="10" fill="var(--uv)" stroke="var(--ink)" strokeWidth="7" />
      <rect x="96" y="30" width="8" height="22" rx="4" fill="var(--ink)" />
      <path d="M14 58 C42 56 58 62 68 70 L132 70 C142 62 158 56 186 58 L108 188 Q100 200 92 188 Z" fill="var(--uv)" stroke="var(--ink)" strokeWidth="6" strokeLinejoin="round" />
      <rect x="60" y="46" width="80" height="62" rx="24" fill="var(--paper)" stroke="var(--ink)" strokeWidth="6" />
      <rect x="70" y="58" width="60" height="36" rx="14" fill="var(--ink)" />
      <g className="logo-eyes">
        <circle cx="88" cy="76" r="8" fill="var(--paper)" />
        <circle cx="112" cy="76" r="8" fill="var(--paper)" />
      </g>
      <path d="M12 146 C40 166 150 150 192 104" fill="none" stroke="var(--ink)" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}
