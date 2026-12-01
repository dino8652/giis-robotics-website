// What RC-01, the site guide, says on each page. `sel` is the element it stops at.
// `next` sends the tour on to another page; `end` closes it.
export type Stop = { sel: string; say: string; next?: string; nextLabel?: string; end?: boolean };

export const TOUR: Record<string, Stop[]> = {
  "/merch": [
    { sel: "h1", say: "The merch shop. Pick a piece to see it in 3D and put your name or your own art on the back." },
    { sel: "#ask-rc", say: "Stuck on sizes or timing? Tap a question here and I’ll ask REV for you.", end: true },
  ],
  "/merch/hoodie": [
    { sel: "h1", say: "Drag the 3D view to turn it. Everything you design shows up on it live." },
    { sel: "#st3", say: "Step 3 is the fun one: just your name, or open the designer for text, shapes, drawings and images." },
    { sel: "#ask-rc", say: "Questions? Tap one here and I’ll answer.", end: true },
  ],
  "/merch/drifit": [
    { sel: "h1", say: "Drag the 3D view to turn it. Everything you design shows up on it live." },
    { sel: "#st3", say: "Step 3 is the fun one: just your name, or open the designer for text, shapes, drawings and images." },
    { sel: "#ask-rc", say: "Questions? Tap one here and I’ll answer.", end: true },
  ],
  "/merch/cotton": [
    { sel: "h1", say: "Drag the 3D view to turn it. Everything you design shows up on it live." },
    { sel: "#st3", say: "Step 3 is the fun one: just your name, or open the designer for text, shapes, drawings and images." },
    { sel: "#ask-rc", say: "Questions? Tap one here and I’ll answer.", end: true },
  ],
  "/gui": [
    { sel: "#intro", say: "Hi, I’m RC-01, your guide. That big one up there is my brother. Tap “Break.” and watch him fall apart. He’s used to it." },
    { sel: "#rw-h", say: "RWCC Circuit Cruisers is our next event: robots that find their own way out of a maze, no remote allowed. 1 December." },
    { sel: "#loop-h", say: "The four commands this club runs on. Number two is my least favourite." },
    { sel: "#skills-h", say: "Everything you get to touch here, orbiting my cousin. He gets dizzy." },
    { sel: "#dep-h", say: "Every mission this season. RWCC goes first; the rest are still on the workbench." },
    { sel: "#crew-h", say: "The 15 humans who build me, break me and fix me again. Keep scrolling to spin the wheel." },
    { sel: "#join-h", say: "Member applications are open! No experience needed, but write your answers yourself. Even I’m not allowed to help with that." },
    { sel: "#rev", say: "Got a question? Ask REV, the club’s AI. It knows everything. I mostly know where the exits are." },
    { sel: "#rev", say: "Next stop: the season page, where a glider laps the real circuit.", next: "/events", nextLabel: "Go to Events" },
  ],
  "/events": [
    { sel: "h1", say: "Welcome to the season. That countdown runs to RWCC Circuit Cruisers on 1 December." },
    { sel: "#rwcc-circuit-cruisers", say: "Circuit Cruisers: build a robot that finds its own way through a 1.5 m maze. It has to fit in a 200 by 150 by 100 mm box. Three touches, then you’re out." },
    { sel: "#rwcc-circuit-cruisers", say: "Scored out of 100: finishing the maze is worth half. Hit a wall and you lose points; hold 5 seconds on each black spot and you gain some." },
    { sel: "#log-h", say: "Next: the humans behind all this.", next: "/about", nextLabel: "Meet the crew" },
  ],
  "/about": [
    { sel: "h1", say: "The crew page. Fifteen students run the whole club, and everyone gets an intro reel. Tap a face to start." },
    { sel: "#core-h", say: "The Core: President, Vice President and Secretary. Tap a card for an intro reel; the arrows flick through all fifteen." },
    { sel: "#org-h", say: "How the club is wired, drawn as a file tree. Open the folders." },
    { sel: "#dep-h", say: "Four departments do the actual work. Use the tabs to filter them, and tap anyone for their reel." },
    { sel: "#night-h", say: "The night shoot at Marina Bay. Scroll slowly; the photos tilt as they pass." },
    { sel: "#night-h", say: "Last stop: how to reach us.", next: "/contact", nextLabel: "Go to Contact" },
  ],
  "/contact": [
    { sel: "h1", say: "Say hi. Email and Instagram are right here." },
    { sel: "#rev-h", say: "Or ask REV right now. It answers in a sentence or two." },
    { sel: "#faq-h", say: "The questions everyone asks. Spoiler: yes, breaking things is allowed." },
    { sel: "h1", say: "One more stop: get your Club Pass, and be first to hear when event sign-ups open.", next: "/join", nextLabel: "Get my pass" },
  ],
};
