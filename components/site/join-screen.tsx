"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BellRing, CalendarCheck, Mail, Ticket } from "lucide-react";
import { AuthFlow, ClubPass, type Draft } from "@/components/site/auth";
import { Logo } from "@/components/site/logo";


// Sign-in / sign-up as its own space: no site nav, no ticker, no guide. The card builds itself
// on a dark stage on one side; the form sits alone on the other.
export function JoinScreen({ faces }: { faces: { name: string; src: string }[] }) {
  const [d, setD] = useState<Pick<Draft, "firstName" | "lastName" | "role" | "grade" | "finish" | "emblem">>({ firstName: "", lastName: "", role: null, grade: null, finish: "titanium", emblem: "bot" });
  const onDraft = useCallback((x: Draft) => setD(x), []);
  const name = `${d.firstName} ${d.lastName}`.trim();
  const perks = [
    { icon: Ticket, t: "Your Club Pass", v: "A member card with your own number and QR, valid at every club event." },
    { icon: BellRing, t: "First to know", v: "Sign-ups for RWCC and the Pinnacle Event, before Instagram." },
    { icon: CalendarCheck, t: "Events you pick", v: "Tap “notify me” on what you care about. Nothing else." },
    { icon: Mail, t: "One weekly email", v: "Countdowns and a crew spotlight. Switch it off any time." },
  ];

  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* the stage: the card and what it gets you */}
      <section className="join-stage relative order-2 flex flex-col overflow-hidden text-white lg:order-1" aria-label="Your Club Pass">
        <div className="relative flex flex-1 flex-col justify-center gap-10 px-[clamp(16px,5vw,72px)] py-14">
          <div className="mx-auto w-full max-w-[560px]">
            <ClubPass name={name} role={d.role} grade={d.grade} finish={d.finish} emblem={d.emblem} live bare />
          </div>
          <ul className="mx-auto grid w-full max-w-[560px] gap-x-8 gap-y-6 sm:grid-cols-2">
            {perks.map((p) => (
              <li key={p.t} className="flex gap-3">
                <p.icon className="mt-0.5 size-5 shrink-0 text-[#c4b5fd]" aria-hidden="true" />
                <div><p className="font-semibold">{p.t}</p><p className="mt-1 text-sm text-white/55">{p.v}</p></div>
              </li>
            ))}
          </ul>
          <div className="mx-auto flex w-full max-w-[560px] items-center gap-4 border-t border-white/10 pt-6">
            <div className="flex -space-x-2.5">{faces.map((f) => <img key={f.name} src={f.src} alt="" className="size-9 rounded-full border-2 border-[#0c0c0f] object-cover" />)}</div>
            <p className="text-sm text-white/55">Run by 15 students at GIIS Singapore.</p>
          </div>
        </div>
      </section>

      {/* the form, alone */}
      <section className="order-1 flex flex-col bg-paper lg:order-2" aria-label="Sign in or join">
        <header className="flex items-center justify-between px-[clamp(16px,4vw,48px)] py-6">
          <Link href="/gui" className="flex items-center gap-2.5" aria-label="GIIS Robotics Club, home"><Logo className="size-8" label={null} /><span className="font-display text-lg font-black tracking-[-0.02em]">GIIS Robotics</span></Link>
          <Link href="/gui" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-uv"><ArrowLeft className="size-4" aria-hidden="true" /> Back to site</Link>
        </header>
        <div className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-[520px] px-[clamp(16px,4vw,48px)] pb-16 pt-6">
            <AuthFlow onDraft={onDraft} />
          </div>
        </div>
        <footer className="px-[clamp(16px,4vw,48px)] py-6 text-xs text-ink-3">No password, ever. We email you a code. Your details stay with the club.</footer>
      </section>
    </div>
  );
}
