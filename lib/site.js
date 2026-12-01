// Site content for GIIS Robotics Club 2026-27.
// Edit this file to update copy, team, events and photos. No template changes needed.
//
// PHOTOS: drop files into views/assets/photos/ and reference them as
// '/assets/photos/<file>.jpg'. Anything left as null renders an animated placeholder.

export const site = {
    name: 'GIIS Robotics Club',
    short: 'GIIS Robotics',
    established: 2017,
    // Academic session shown across the site
    session: { start: 2026, end: 2027 },
    tagline: ['Build.', 'Break.', 'Obsess.', 'Repeat.'],
    email: 'giisrobotics@gmail.com',
    instagram: {
        handle: '@giis.roboticsclub',
        url: 'https://www.instagram.com/giis.roboticsclub/'
    },
    otApplications: 'https://giisroboticsclubot.fillout.com/otapps',
    // Flip open to true when the next OT intake starts. While closed, every Apply button
    // on the site says applications are closed and points to Instagram instead.
    applications: {
        open: false,
        closed: 'OT applications for 2026–27 are closed.',
        next: 'Next intake TBC. Follow @giis.roboticsclub to hear first.'
    },
    // MEMBER applications (open to every GIIS student). Separate from OT applications above.
    membership: {
        open: true,
        url: 'https://docs.google.com/forms/d/e/1FAIpQLSfHpPzgjhluYYWbMBu-3bc2H9miwzI5DL4DnCsia8JhFev7dg/viewform',
        title: 'Member applications 2026–27',
        note: 'Member applications for 2026–27 are open. No experience needed.',
        // from the form itself
        asks: 'Why you want to join, your skills or perspective, and one robotics invention you would build (2–3 lines).',
        rules: 'Answers must be in your own words. Using AI to write or rewrite answers is not allowed.'
    },
    // Fiscal sponsor. Shown on the Club Pass, the footer and every email.
    sponsor: { name: 'Hack Club', line: 'Fiscally sponsored by Hack Club', lineLower: 'fiscally sponsored by Hack Club', url: 'https://hackclub.com' },
    pastEvent: { name: 'Blueprint', url: 'https://blueprint.giisrobotics.club' },

    // What the tagline commits the club to
    pillars: [
        {
            word: 'Build',
            title: 'Real parts, real code.',
            body: 'Members touch real components, not simulations. Motors, sensors and solder, and the software that makes them move. No purely mechanical showpieces.'
        },
        {
            word: 'Break',
            title: 'Failure is programmed in.',
            body: 'Our events are designed so that things breaking is part of the experience, not an embarrassment. A broken robot teaches faster than a finished one.'
        },
        {
            word: 'Obsess',
            title: 'The tenth test run.',
            body: 'Cleaner wiring, tighter tolerances, one more pass over the code. The difference between a robot that works and one that wins is the detail nobody asked for.'
        },
        {
            word: 'Repeat',
            title: 'Iteration, in public.',
            body: 'We show the second and third attempt, not only the trophy shot. The fix is the story, and the next build starts the day after the last one.'
        }
    ],

    departments: [
        {
            code: 'T&H',
            name: 'Tech & Hardware',
            head: 'Technical Director',
            charter: 'If it powers on, scores, moves or could hurt someone, T&H owns it.',
            owns: ['Robots & builds', 'Inventory', 'Arenas & tracks', 'Rules & scoring', 'Safety'],
            icon: 'chip'
        },
        {
            code: 'EM',
            name: 'Event Management',
            head: 'EM HOD',
            charter: 'The event happens, on the day, in the right room, in the right order.',
            owns: ['Event concept & format', 'Venue & permissions', 'Run-of-show', 'Registration', 'Day-of floor control'],
            icon: 'calendar'
        },
        {
            code: 'FinLog',
            name: 'Finance & Logistics',
            head: 'Operations Director',
            charter: 'The money and the movement. Nothing is bought, shipped or stored without FinLog.',
            owns: ['Budget', 'Procurement', 'Sponsorship', 'Transport & storage', 'Reconciliation'],
            icon: 'crate'
        },
        {
            code: 'DM',
            name: 'Design & Marketing',
            head: 'Creative Director',
            charter: 'How the club looks and how it is heard.',
            owns: ['Brand system', 'Posters & assets', 'Instagram', 'Publicity', 'Photo & video'],
            icon: 'pen'
        }
    ],

    // Confirmed events so far. More are coming: set tbc: true placeholders until they're announced.
    // tier: 1 = flagship, 2 = department-led, 3 = internal
    events: [
        {
            name: 'RWCC Circuit Cruisers',
            tier: 1,
            lead: 'Tech & Hardware + Event Management',
            window: '1–3 Dec 2026',
            date: '2026-12-01', // RWCC main event day; Circuit Cruisers runs on site that day
            status: 'Confirmed',
            blurb: 'The robotics event at RWCC 2026. Teams of up to three build an autonomous robot that finds its own way through a 1.5 m maze. Fastest clean run wins.',
            flagship: true,
            // Public rules from the official RWCC 2026 event details (SMART Campus). Contact emails stay in the PDF.
            rwcc: {
                when: 'RWCC runs Tuesday 1 to Thursday 3 December 2026 at GIIS SMART Campus. Circuit Cruisers is on site on Tuesday 1 December.',
                theme: 'VISION for the Future: Values, Innovation, Sustainability, Impact, Opportunity, Networking',
                who: 'Middle School (Grades 6–8) and Secondary (Grades 9–10) · teams of up to 3 · 2 teams per category per school',
                pitch: 'Build, wire and program a robot around a microcontroller such as an Arduino, with sensors to read the walls and path. It starts in the start box and has to reach the exit on its own: no remote, no outside communication. Bring it pre-assembled; at least one team member has to be there for the final run.',
                rules: [
                    { k: 'Size', v: 'Fits inside 200 × 150 × 100 mm (L × W × H)' },
                    { k: 'Arena', v: '1.5 × 1.5 m maze, 300 mm lanes, 100 mm walls' },
                    { k: 'Time limit', v: 'Over 10 minutes and the run is out' },
                    { k: 'Touches', v: '3 manual touches. Each puts the robot back at its last milestone; a 4th disqualifies' },
                    { k: 'Built by you', v: 'Made under your teacher-in-charge, who confirms it is the team’s own work. Outside help on the day disqualifies' },
                    { k: 'Finals', v: 'Teams that finish the maze go to a viva on their design' }
                ],
                scoring: [
                    { k: 'Completing the maze', v: 50 },
                    { k: 'Idea & design', v: 15 },
                    { k: 'No wall or obstacle hits', v: 15 },
                    { k: 'Viva', v: 15 },
                    { k: 'Holding 5 s on each black spot', v: 5 }
                ],
                maxScore: 100,
                penalties: 'Damaging a wall: −5.',
                note: 'One on-the-spot event per student at RWCC, so Circuit Cruisers can’t be paired with another on-site event. Every participant gets an e-certificate; trophies are for the on-site events.'
            }
        },
        {
            name: 'Pinnacle Event',
            tier: 1,
            lead: 'All departments',
            window: 'TBC',
            date: 'TBC',
            status: 'Planning',
            blurb: 'The flagship of 2026-27. The event the whole year is built toward. Details dropping soon.',
            flagship: true
        },
        {
            name: 'More events',
            tier: null,
            lead: 'TBC',
            window: 'TBC',
            date: 'TBC',
            status: 'TBC',
            blurb: 'More is on the way this season. Follow our Instagram so you hear it first.',
            tbc: true
        }
    ],

    // INTRO REELS: everyone gets one. When a member's reel is ready, export it as .mp4 (H.264,
    // vertical or 16:9, under ~20 MB), drop it in public/assets/reels/ and add
    // reel: '/assets/reels/<file>.mp4' to that member below. Until then the site shows "in production".
    // bio: the short personality paragraph shown in each person's reel. Keep it about personality and role,
    // not a list of their projects (ideas stay private).
    // Core = top leadership. OT = the four departments beneath it.
    // Fill in name + photo ('/assets/photos/<file>.jpg') when announced; null shows a placeholder.
    // The first member of each OT department is its head.
    team: {
        core: [
            { name: 'Prahaaladh V', role: 'President', photo: '/assets/photos/prahaaladh-v.jpg',
              bio: 'Meet Prahaaladh — one part IB student, three parts unshipped startup. Most people build a to-do app and call it a year; this guy built an anonymous-question layer for presentations, a payment authority for AI agents, a marketplace where robots hire other robots, and an OS for autonomous spacecraft, all while insisting he’s “not really doing much right now.” Ask him a simple question and you will receive a README. He is physically incapable of leaving a good idea in Notes. But as YOUR PRESIDENT, he will make sure you guys have a wonderful experience this year.' },
            { name: 'Karthik AR', role: 'Vice President', photo: '/assets/photos/karthik-ar.jpg',
              bio: 'Meet Karthik — the man, the myth, the legend. When he isn’t ranting about how hard Kenneth sir’s math FAs are, or how badly Mayuri ma’am roasted him in French today, his mind is racing over all things tech. He’s the kind of guy you’d find obsessing over the latest MacBook at 8:20 am on a crisp Monday morning. He absolutely LOVES Spider-Man (if you have Spider-Man on your PS5, he WILL hog it) and all things Marvel.' },
            { name: 'Priyanshu Srivats', role: 'Secretary', photo: '/assets/photos/priyanshu-srivats.jpg',
              bio: 'Meet Priyanshu — your Robotics Club Secretary. A tech enthusiast, music lover, gamer and overthinker. When he isn’t playing guitar, gaming for fun or just scrolling, you can find him working on his next idea, or somehow turning a random thought into a whole project, and you’ll probably find him talking about games, music, or whatever he’s currently obsessed with. He’s curious, creative, and has a habit of getting way too invested in whatever he’s doing. He believes in change, chasing ideas, and making things happen instead of just talking about them. As your Secretary, he’s here to make this year one worth remembering.' }
        ],
        coreAnnounced: true,
        ot: [
            {
                code: 'T&H',
                name: 'Tech & Hardware',
                members: [
                    { name: 'Aayush Singh', role: 'Technical Director', photo: '/assets/photos/aayush-singh.jpg',
                      bio: 'Meet Aayush — Technical Director and head of Tech & Hardware. The rule in this club is simple: if it powers on, scores, moves or could hurt someone, it’s T&H’s problem, which makes it Aayush’s problem. Robots, tracks, scoring rules and safety checks all end up on one desk. Aayush is the reason the robots stay on the track and the rest of us keep our eyebrows.' },
                    { name: 'Arjun Rajesh', role: 'Head of Hardware', photo: '/assets/photos/arjun-rajesh.jpg',
                      bio: 'Meet Arjun — Head of Hardware, the person standing between you and a box of motors, sensors and wires that may or may not be compatible. Every kit, every component and the inventory that tracks them runs through Arjun. When a servo stalls at the worst possible moment, Arjun is the one holding the spare. This year, the hardware works, and when it doesn’t, Arjun knows why.' },
                    { name: 'Ved Batra', role: 'Head of Software', photo: '/assets/photos/ved-batra.jpg',
                      bio: 'Meet Ved — Head of Software, the person who makes the hardware do things on purpose. Motors are just expensive paperweights until someone writes the code that moves them, and that code answers to Ved. Last-minute debugging is a club tradition; Ved’s job is to make it a shorter one. This year, the robots move because Ved told them to.' }
                ]
            },
            {
                code: 'EM',
                name: 'Event Management',
                members: [
                    { name: 'Vaibhav Prasanth Nair', role: 'EM HOD', photo: '/assets/photos/vaibhav-prasanth-nair.jpg',
                      bio: 'Meet Vaibhav — head of Event Management. Club events have one rule: they happen on the day, in the right room, in the right order. Venues, permissions, registration and the run-of-show all land on Vaibhav’s desk long before anyone sees a stage. If RWCC runs smoothly on 1 December, you’ll know who to thank.' },
                    { name: 'Nishaat Gupte', role: 'Event Lead', photo: '/assets/photos/nishaat-gupte.jpg',
                      bio: 'Meet Nishaat — Event Lead, the person who turns “wouldn’t it be cool if…” into a schedule with actual times on it. Every event starts as an idea and ends as a run-of-show, and Nishaat works in the gap between the two. On the day, the plan that matters is the one Nishaat built. This year, expect events that feel planned, because they were.' },
                    { name: 'Yuven Sharma', role: 'Coordinator', photo: '/assets/photos/yuven-sharma.jpg',
                      bio: 'Meet Yuven — Coordinator, the person who knows where everyone is supposed to be and makes sure they get there. Registration lists, floor control and last-minute changes all pass through Yuven on event day. Need a room, a person or a spare extension cord? Ask Yuven first. This year, events run on time because someone kept count.' }
                ]
            },
            {
                code: 'FinLog',
                name: 'Finance & Logistics',
                members: [
                    { name: 'Ritesh Yahas Ramesh Kumar', role: 'Operations Director', photo: '/assets/photos/ritesh-yahas-ramesh-kumar.jpg',
                      bio: 'Meet Ritesh — Operations Director and head of Finance & Logistics. In this club, nothing is bought, shipped or stored without FinLog, which means every motor, every sheet of foamboard and every receipt eventually meets Ritesh. Budgets, sponsors and the ride to the venue all start on the same spreadsheet. This year, the money adds up and the boxes arrive.' },
                    { name: 'Manuel Jean', role: 'Head of Finance', photo: '/assets/photos/manuel-jean.jpg',
                      bio: 'Meet Manuel — Head of Finance, guardian of the budget and the person brave enough to ask “do we really need three of those?” Every purchase gets a line, every line gets a receipt, and every receipt gets reconciled. When sponsors look at the club’s numbers, they are looking at Manuel’s work. This year, the club builds big without going broke.' },
                    { name: 'Dhruv Mishra', role: 'Head of Logistics', photo: '/assets/photos/dhruv-mishra.jpg',
                      bio: 'Meet Dhruv — Head of Logistics. A 123 m steel-tube circuit does not walk into the hall by itself, and neither do twenty-five teams’ worth of kits. Transport, storage and getting the right box to the right room at the right time is Dhruv’s whole job. This year, if it needs to be somewhere, Dhruv gets it there.' }
                ]
            },
            {
                code: 'DM',
                name: 'Design & Marketing',
                members: [
                    { name: 'Aayushi', role: 'Creative Director', photo: '/assets/photos/aayushi.jpg',
                      bio: 'Meet Aayushi — Creative Director and head of Design & Marketing, the reason the club looks like a club and not a group chat. The brand, the posters and the whole visual identity pass through Aayushi before anyone else sees them. If you stopped scrolling to read a GIIS Robotics post, that was the plan. This year, the club gets seen.' },
                    { name: 'Kanishka Pandey', role: 'Marketing Strategist', photo: '/assets/photos/kanishka-pandey.jpg',
                      bio: 'Meet Kanishka — Marketing Strategist, the person who decides how the club is heard. Instagram, publicity and the plan behind every announcement start with Kanishka. Building a great event is half the job; the other half is making sure people actually turn up. This year, you’ll hear about everything, probably first on @giis.roboticsclub.' },
                    { name: 'Anush Ashokkumar', role: 'Lead Designer', photo: '/assets/photos/anush-ashokkumar.jpg',
                      bio: 'Meet Anush — Lead Designer: posters, assets and every pixel the club puts into the world. If it carries the club’s name, Anush has almost certainly moved it two pixels to the left at least once. Good design is the detail nobody asked for, which makes Anush the club motto in human form. This year, everything we ship looks the part.' }
                ]
            }
        ],
        otAnnounced: true
    },

    // Contact page FAQ. REV, the terminal AI, also answers from these.
    faq: [
        { q: 'How do I join?', a: 'Fill in the member application form for 2026–27; it is linked on every page of this site under Apply. OT applications are a separate intake and are closed for now.' },
        { q: 'Do I need robotics experience to join?', a: 'No. Workshops start from build basics, and every session ends with you having built something. Curiosity matters more than experience.' },
        { q: 'What’s the difference between a member and the OT?', a: 'Members build, learn and compete. The Operational Team runs the club: four departments that plan events, manage hardware, look after budget and logistics, and handle the brand.' },
        { q: 'What happens if I break something?', a: 'That’s literally the tagline. Kits are logged, spares exist, and we’d rather you learn from a burnt-out motor than never try.' },
        { q: 'Can another school collaborate with us?', a: 'Yes. Email us with what you have in mind and we’ll bring in Event Management.' },
        { q: 'Are you open to sponsors?', a: 'Write to us. Finance & Logistics handles sponsorship and will tell you what this season is building toward.' }
    ],

    // Home page "crash log" gallery. Replace nulls with photo paths when photos arrive.
    gallery: [
        { src: null, caption: 'First build of the year' },
        { src: null, caption: 'Circuit Cruisers track test' },
        { src: null, caption: 'The crash' },
        { src: null, caption: 'The rebuild' },
        { src: null, caption: 'Workshop night' },
        { src: null, caption: 'Pinnacle build-up' }
    ]
};

export function academicYear() {
    const { start, end } = site.session;
    return { start, end, label: `${start} – ${String(end).slice(-2)}` };
}

// Event dates: 'YYYY-MM-DD' or 'YYYY-MM-DDTHH:mm', read as Singapore time. Anything else = TBC.
export function parseEventDate(value) {
    if (typeof value !== 'string') return null;
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
    if (!m) return null;
    const date = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4] || '09'}:${m[5] || '00'}:00+08:00`);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatEventDate(value) {
    const date = parseEventDate(value);
    if (!date) return value || 'TBC';
    return new Intl.DateTimeFormat('en-SG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Singapore' }).format(date);
}
