import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Camera, UserPlus, Plane } from "lucide-react";
import { site, withPhotos, navEvents, small } from "@/lib/content";
import { SiteNav } from "@/components/site/nav";
import { SiteFooter } from "@/components/site/footer";
import { Reveal } from "@/components/site/reveal";
import { AskRev } from "@/components/site/ask-rev";
import { ContactActions } from "@/components/site/contact-actions";
import { MotionAccordion } from "@/components/unlumen-ui/motion-faqs-accordion";
import { Tilt } from "@/components/unlumen-ui/tilt";

export const metadata: Metadata = {
  title: "Contact",
  description: "Reach GIIS Robotics Club by email or Instagram, or ask REV, the club’s AI.",
};

export default function Contact() {
  const apps = site.applications;
  const ways = [
    { icon: Mail, title: "Email", fact: site.email, note: "Questions, collaborations, sponsors.", href: `mailto:${site.email}?subject=${encodeURIComponent("Hello GIIS Robotics")}` },
    { icon: Camera, title: "Instagram", fact: site.instagram.handle, note: "Event news lands here first.", href: site.instagram.url, ext: true },
    { icon: UserPlus, title: "Join", fact: site.membership.open ? "Member applications open" : "Closed · next intake TBC", note: site.membership.open ? "No experience needed. Answer in your own words." : "Follow Instagram for the next intake.", href: site.membership.open ? site.membership.url : site.instagram.url, ext: true },
    { icon: Plane, title: "RWCC Circuit Cruisers", fact: "1 December", note: "On site at GIIS SMART Campus.", href: "/events#rwcc-circuit-cruisers" },
  ];
  const faces = withPhotos.slice(0, 5);

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <SiteNav events={navEvents} instagram={site.instagram.url} />
      <main id="main">
        <section className="mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)] pb-12 pt-20">
          <Reveal>
            <h1 className="font-display text-[clamp(3rem,8vw,8.5rem)] font-black leading-[0.88] tracking-[-0.045em]">Say hi.</h1>
            <a href={`mailto:${site.email}`} className="mt-6 inline-block bg-linear-to-r from-brand via-magenta to-cyan bg-clip-text font-display text-3xl font-black tracking-[-0.025em] text-transparent md:text-6xl">{site.email}</a>
            <p className="mt-6 max-w-xl text-xl text-muted-foreground">We read everything: questions about joining, collaborations from other schools, sponsors, or just a robot you want to show us.</p>
          </Reveal>
          <Reveal delay={0.1} className="mt-8 flex flex-wrap items-center gap-8">
            <ContactActions email={site.email} instagram={site.instagram.url} />
            <div className="flex items-center">
              <div className="flex -space-x-3">
                {faces.map((p) => <img key={p.name} src={small(p.photo!)} alt="" className="size-11 rounded-full border-2 border-background object-cover object-[center_25%]" />)}
              </div>
              <span className="ml-4 text-sm text-muted-foreground">Fifteen of us, one inbox</span>
            </div>
          </Reveal>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-5 py-12 sm:grid-cols-2" aria-label="Ways to reach us">
          {ways.map((w, i) => (
            <Reveal key={w.title} delay={i * 0.06}>
              <Tilt rotationFactor={5} className="h-full">
                <Link href={w.href} {...(w.ext ? { target: "_blank", rel: "noopener" } : {})} className="group block h-full rounded-3xl border border-border bg-card p-7 transition hover:border-foreground/25">
                  <w.icon className="size-6 text-cyan" aria-hidden="true" />
                  <p className="mt-8 font-display text-3xl font-black tracking-[-0.025em]">{w.title}</p>
                  <p className="mt-1 text-lg">{w.fact}</p>
                  <p className="mt-2 text-muted-foreground">{w.note}</p>
                </Link>
              </Tilt>
            </Reveal>
          ))}
        </section>

        <section className="mx-auto max-w-3xl px-5 py-16" aria-labelledby="rev-h">
          <Reveal className="border border-border bg-card p-8 md:p-12">
            <p className="text-uv">The club’s own AI agent</p>
            <h2 id="rev-h" className="mt-3 font-display text-[clamp(2rem,3.6vw,3rem)] font-black leading-[0.95] tracking-[-0.03em]">Or ask REV, right now.</h2>
            <div className="mt-8"><AskRev placeholder="Can another school collaborate with you?" intro="REV knows the club, the crew and every event." suggestions={["Are you open to sponsors?", "Do I need experience to join?"]} /></div>
          </Reveal>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-16" aria-labelledby="faq-h">
          <Reveal><h2 id="faq-h" className="font-display text-[clamp(2.4rem,5vw,4.75rem)] font-black leading-[0.92] tracking-[-0.035em] text-balance">Asked before.</h2></Reveal>
          <Reveal delay={0.1} className="mt-10">
            <MotionAccordion gap={10} items={site.faq.map((f: { q: string; a: string }) => ({ question: f.q, answer: f.a }))} />
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
