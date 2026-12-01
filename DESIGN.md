# GIIS Robotics Club · Design system "Test Sheet" (2026–27)

## 1. Visual theme and atmosphere

The site is a page out of the club's engineering notebook: a wind-tunnel test sheet printed on cool drafting film, with ultraviolet ink. It is light, exact and loud only where it counts. The single memorable thing is the **club robot** in the hero, which falls apart and rebuilds itself to the motto. Everything else is quiet and on the grid.

Keywords: drafting film, dimensioned, measured, ultraviolet, mechanical, honest.
One line: *a robotics club that shows its working.*

What it is not: the earlier dark neon HUD, the flat violet poster, or the soft dark card kit. No dark substrate on the visual site; the terminal at `/` stays dark because it is a terminal.

Skills synthesised: industrial-brutalist-ui (Swiss industrial print, rigid grid, `gap:1px` rules), frontend-design (one bold element, sentence case, no template chrome), ui-ux-pro-max (immersive/interactive pattern, high variance, accessibility floor), web-design (this file, 3 moments + 1 detail, L3 motion), emil-design-eng (easing, timing, press feedback), overdrive (interactive hero with progressive enhancement), design-taste-frontend (inspector pass).

## 2. Colour palette and roles

One accent. Violet is the club's own colour from the robot-ship logo, used as ink, never as a wash.

```css
:root {
  --paper:   #eceef1;  /* rgb 236 238 241  drafting film, the page */
  --sheet:   #f7f8fa;  /* rgb 247 248 250  raised panels, inputs */
  --ink:     #15121d;  /* rgb 21 18 29     text, rules, the drawing */
  --ink-2:   #4b4858;  /* rgb 75 72 88     secondary text (7.6:1 on paper) */
  --ink-3:   #7d7a8a;  /* rgb 125 122 138  tertiary, grid ticks (non-text or large text only) */
  --rule:    rgb(21 18 29 / .16);   /* hairlines inside grids */
  --rule-2:  rgb(21 18 29 / .07);   /* graph-paper grid */
  --uv:      #5b21f0;  /* rgb 91 33 240   ultraviolet: the accent */
  --uv-ink:  #ffffff;  /* text on uv */
  --uv-soft: rgb(91 33 240 / .1);   /* selection, drop zone hatch */
}
```

Roles: paper = background; sheet = panels and inputs; ink = text and drawing lines; uv = the glider, the live trace, primary buttons, the marquee band, focus rings. Nothing else gets colour. Photos are full colour (they are people), all other imagery is ink or uv.

## 3. Typography rules

Two families, clearly distinct.

- **Archivo** (variable, `wdth` 62–125, `wght` 100–900), via `next/font/google` with `axes: ["wdth"]`. Display uses `font-stretch: 125%` and weight 800–900: wide, heavy, engineered. Body uses 100% width, 400/500.
- **JetBrains Mono** for measurements only: telemetry values, times, distances, dates in the departures board. Never for labels or eyebrows.

| Role | Size | Weight / width | Leading | Tracking |
|---|---|---|---|---|
| Hero display | `clamp(3.4rem, 9.6vw, 10.5rem)` | 900 / 125% | 0.86 | -0.045em |
| Section display | `clamp(2.4rem, 5.6vw, 5.5rem)` | 850 / 125% | 0.92 | -0.035em |
| Spec numerals | `clamp(3.5rem, 8vw, 8rem)` | 800 / 112% | 0.9 | -0.04em |
| Lead | 1.375rem | 400 / 100% | 1.45 | -0.005em |
| Body | 1.0625rem | 400 / 100% | 1.6 | 0 |
| Small | 0.875rem | 500 / 100% | 1.45 | 0 |
| Readout | 0.8125–1.5rem mono | 500 | 1.2 | 0 |

Sentence case everywhere, including labels. No all-caps eyebrows, no middle-dot meta strings, no arrows appended to button text. Headings use `text-wrap: balance`; body measure ≤ 68ch.
Banned: Inter, Geist, Space Grotesk, any serif, gradient text.

## 4. Component stylings

All structure is square (radius 0). The only round things are physical: the Apple switch, LED dots, slalom poles, the glider's wheel.

```css
/* Primary button: uv slab */
.btn { display:inline-flex; align-items:center; gap:.6rem; min-height:48px; padding:0 1.25rem;
  font-weight:600; border:1.5px solid var(--ink); background:var(--ink); color:var(--paper);
  transition: transform 160ms var(--ease-out), background-color 200ms ease, color 200ms ease; }
@media (hover:hover) and (pointer:fine) { .btn:hover { background:var(--uv); border-color:var(--uv); } }
.btn:active { transform: scale(.97); }
.btn:focus-visible { outline:2px solid var(--uv); outline-offset:3px; }
.btn:disabled { opacity:.4; pointer-events:none; }

/* Secondary: outline */
.btn-line { background:transparent; color:var(--ink); }
@media (hover:hover) and (pointer:fine) { .btn-line:hover { background:var(--ink); color:var(--paper); border-color:var(--ink); } }

/* Text link: ink underline that turns uv */
.link { text-decoration:underline; text-decoration-thickness:1.5px; text-underline-offset:.2em; text-decoration-color:var(--rule); transition: text-decoration-color 200ms ease, color 200ms ease; }
.link:hover { text-decoration-color:var(--uv); color:var(--uv); }

/* Grid of cells with 1px rules (industrial gap trick) */
.cells { display:grid; gap:1px; background:var(--rule); border:1px solid var(--rule); }
.cells > * { background:var(--paper); }

/* Status tag on the departures board */
.tag { font: 500 .8125rem/1 var(--font-mono); padding:.35rem .5rem; border:1px solid currentColor; }
.tag[data-live] { color:var(--uv); }
```

Navigation: sticky paper bar, 1px bottom rule, logo left, Unlumen Motion Navigation Menu centre (square panel, sheet background, 1px ink rule), Apple Switch right ("Terminal"). Under the rule, a scroll-progress track carries a tiny glider (see 7). Mobile: links collapse to the Unlumen Dock, restyled square, fixed bottom.

Inputs (Ask REV): sheet field, 1.5px ink border, uv border on focus, 48px min height, visible label for screen readers, send button is a uv square.

Cards do not exist as a pattern. Content sits in grid cells.

## 5. Layout principles

- Container 1320px, gutter `clamp(16px, 3vw, 40px)`.
- 12-column grid; sections are grids of cells with visible 1px rules, not floating boxes.
- Spacing scale (px): 4, 8, 12, 16, 24, 32, 48, 64, 96, 144. Section padding 96 desktop, 64 mobile.
- Bimodal density: big display type with air around it, next to tight mono readouts.
- Left aligned throughout. Nothing centred except the 404.
- Registration crosses (`+`) at the corners of the drawing frame only.

```
+ nav ------------------------------------------------------------- +
| Build. Break.                                                      |
| Obsess. Repeat.                         [LED countdown cell]       |
|--------------------------------------------------------------------|
|             ┌───── circuit drawing, glider running ─────┐          |
|             └──────── 123 m, anticlockwise ─────────────┘          |
|--------------------------------------------------------------------|
| lap | time | speed | bank | distance | event log | [▶ scrubber]   |
+ ------------------------------------------------------------------ +
| ▓▓ marquee: Build. Break. Obsess. Repeat. ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ |
| 123 m | 3 m | 25 teams | 160 points            (spec sheet cells)  |
| run feed (AnimatedList)    | glider in LED dots (MatrixImage)      |
| 1 Build | 2 Break | 3 Obsess | 4 Repeat   (the loop, numbered)     |
| Departures board: events + season calendar (GithubGraph)           |
| Crew: Hover Expand photo rows                                      |
| Ask REV                                                            |
| footer: giant wordmark, "Docked."                                   |
```

## 6. Depth and elevation

Flat. No drop shadows, no blur, no translucency. Depth comes from rules and from the sheet vs paper step. The one exception: the open navigation menu panel and the reel dialog get a 1px ink border and a hard offset shadow `6px 6px 0 var(--ink)` so they read as a sheet laid on top.

## 7. Animation and interaction (L3)

Tokens:
```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
```
UI transitions 150–250ms, ease-out. Hover effects only under `(hover:hover) and (pointer:fine)`. Press: `scale(.97)` on anything pressable. Exits faster than entrances.

Signature moments (homepage):
1. **Hero, the circuit (wow 1).** SVG drawing of the real loop: four corners, a chicane, four knife-edge gates, a four-pole slalom, drop zone, docking bay. A glider runs the actual three-lap run: a speed profile computed from the curvature (lateral accel ≤ 3.5 m/s², braking 3 m/s²), lap 3 slows to 2 m/s through the drop zone and stops in the bay. Telemetry (lap, time, speed, bank angle from `atan(v²/rg)`, distance) updates live. A range input scrubs the run; play/pause; keyboard accessible. rAF writes transforms and textContent directly, no React re-renders per frame. Paused off-screen (IntersectionObserver) and when the tab is hidden.
2. **First scroll (wow 2).** A uv marquee band with the motto in display type, then the spec sheet: 123 m, 3 m, 25, 160 roll up with Unlumen Animate Digits as they enter.
3. **List area (wow 3).** The departures board: events as rows with mono dates and status tags, the next event's row with an LED Matrix countdown; then the crew as Unlumen Hover Expand rows that open into full photos.
- **Clever detail.** The hairline under the nav is a track. A 14px glider rides it with page scroll (CSS `animation-timeline: scroll()`, hidden where unsupported). At the bottom the footer reads "Docked. 0 penalties."
- **Hero H1 text animation:** each line rises out of a clip mask once on load (stagger 70ms). "Break." is printed cracked: two halves offset 0.05em, which mend on hover.
- **Section H2:** clip-path reveal from the bottom on enter (once).
- **Body/label:** telemetry digits tick; run feed (Unlumen Animated List) slides in.
- **Element:** press scale on every button; departures rows shift 8px with a uv bar on hover.
- **Component:** Hover Expand crew rows, Motion Navigation Menu, Matrix LED countdown.
- **Background:** the drafting-film grid behind the circuit, drawn with two `repeating-linear-gradient`s; static.

Unlumen components in use: Motion Navigation Menu, Apple Switch, Dock (mobile), Animate Digits, Matrix (LED), Matrix Image, Animated List, GitHub Graph (new `paper` palette), Hover Expand, Floating Tooltip (circuit legend), Motion FAQs Accordion, Pixel Liquid Background (404 only, behind a WebGL check).

Reduced motion: no autoplay on the circuit (glider parked at the first gate, scrubber still works), no marquee movement, reveals become instant opacity changes, nav glider hidden.

## 8. Do's and don'ts

Do
- Put measurements in mono and everything else in Archivo.
- Use real numbers from `lib/site.js`; every figure on the page must be true.
- Keep violet for things that are live, interactive or the club's own.
- Draw with 1.5px ink strokes; dimension lines get ticks at both ends.
- Give every interactive element hover, focus-visible and active states.

Don't
- Don't use a dark substrate, gradients, glows, glassmorphism or blur on the visual site.
- Don't round corners on structure, and don't use cards with shadows.
- Don't write all-caps labels, eyebrows above headings, `A · B · C` meta strings or `→` on buttons.
- Don't add a second accent colour. Red, cyan and magenta are retired.
- Don't run more than one WebGL scene on a page, and never without a fallback.
- Don't put overlays or text on faces in crew photos.
- Don't animate on keyboard-triggered actions, and don't animate layout properties in loops.

## 9. Responsive behaviour

- Breakpoints: 640 (sm), 768 (md), 1024 (lg), 1280 (xl).
- ≤ 768: nav links move to the bottom Dock; hero display drops to 3.4rem floor; the circuit keeps its aspect (viewBox scales) and the telemetry strip wraps to a 3×2 grid; spec sheet 2×2; departures rows stack date under name.
- Touch targets ≥ 44×44px; scrubber thumb 28px with a 44px hit area.
- No horizontal overflow at 375px; every grid child gets `min-width: 0`.
- Hover-only effects have tap equivalents (Hover Expand opens on tap; "Break." mends on tap).
