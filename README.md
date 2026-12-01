# GIIS Robotics Club website · 2026–27

**Build. Break. Obsess. Repeat.**

Next.js 16 (App Router) + Tailwind 4, built from [Unlumen UI](https://ui.unlumen.com) components. The look is "Test Sheet": drafting film, ink and one ultraviolet accent. The full spec is in [DESIGN.md](DESIGN.md). The homepage (`/`) is a working terminal with REV, the club's AI agent; the visual site lives at `/gui`, with `/events`, `/about` (crew) and `/contact`.

## Run it

```bash
npm install
npm run dev        # http://localhost:3001
npm run build && npm start
```

Copy your keys into `.env.local` (git-ignored) for REV's full brain. Without a key REV uses a small offline brain.

```
OPENROUTER_API_KEY=""   # Claude Haiku 5.5 first, then free fallbacks
GROQ_API_KEY=""         # free backup
SITE_URL=""             # public URL, for share previews and the sitemap
```

## Member applications

The form link lives in `lib/site.js` under `membership` (set `open: false` to switch every Apply button off). It appears in the ticker, the top bar, the hero, the Join section, the footer, contact, crew, ⌘K, RC-01's tour and the terminal's `apply`.

## Update content

Everything lives in **`lib/site.js`** (team, events, RWCC details, sponsor, FAQ, applications open/closed). Pages and REV read it, so one edit updates the whole site. Photos go in `public/assets/photos/` with a `-640` copy for phones.

## Intro reels

Everyone in the crew has a reel page (`/about#reel-<name>`; the arrows flick through all fifteen). When a reel video is ready, export it as .mp4, put it in `public/assets/reels/` and add `reel: '/assets/reels/<file>.mp4'` to that person in `lib/site.js`. Until then the reel shows the portrait and an "in production" card.

## RC-01, the site guide

A small robot lives in the corner of every page. It comments when you reach a section and runs a tour across all four pages ("Take the tour" on the homepage, or tap the robot). Its lines are in **`lib/tour.ts`**: each stop is a CSS selector plus what it says. Tap it for its menu (tour, ask a question through REV, a true club fact, dance, hide). It can be dragged and dropped, dozes off after 30 quiet seconds, and reacts when the homepage robot is broken. Press `/` or ⌘K anywhere for the command menu.

## Where the Unlumen components are

| Page | Components |
|---|---|
| Everywhere | Motion Navigation Menu, Apple Switch (to the terminal), Dock (phones) |
| Everywhere (2) | Command Menu (⌘K), Scramble Text (RC-01's bubble) |
| Home `/gui` | Cursor Image Trail (crew photos), Click sparks, Text Reveal, Orbiting Skills, Animate Digits, Matrix (LED countdown), Matrix Image, GitHub Graph (season calendar), Orbital Image Wheel and Hover Expand (crew), Next.js Ship (REV's chip) |
| Events | Matrix (LED countdown), Scroll Reveal Image, Animate Digits, File Tree, Pinned List |
| Crew | Avatar Group (faces), Rotating Text, Floating Tooltip, Cursor, Tilt, Image Zoom (ID cards), Animated Tabs (departments), Glowing Badge (reels), File Tree (org chart), Perspective Flow (night-shoot photo wall) |
| Contact | Expand Menu, Tilt, Motion FAQs Accordion |
| 404 | Pixel Liquid Background (only where WebGL works) |

The components live in `components/unlumen-ui/`. Local changes to them (dark theme colours, tap support on Hover Expand, unique LED gradient ids, a brand palette and custom labels on GitHub Graph, `asChild` in the navigation menu) are ours; the free components' licence allows use without attribution, and the footer credits Unlumen anyway.

## Structure

```
app/                pages, /api/rev, robots, sitemap
components/site/    nav, footer, reel, terminal, Ask REV, LED countdown, helpers
components/unlumen-ui/   Unlumen UI components
lib/site.js         all content
lib/rev.js          REV, the AI agent
lib/content.ts      derived data shared by the pages
public/assets/      photos, brand, openly licensed pictures (credited in page footers)
```
