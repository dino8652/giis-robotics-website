import type { Metadata } from "next";
import { site } from "@/lib/site";
import { Terminal } from "@/components/term/terminal";
import { Reel } from "@/components/site/reel";
import { reels, nextEvent, sponsor } from "@/lib/content";
import Link from "next/link";

export const metadata: Metadata = {
  title: { absolute: `rc-os — ${site.name}` },
  description: `${site.name}, Singapore. ${site.tagline.join(" ")} A terminal with the whole club inside: type help, read the RWCC rules, or ask REV, the club’s AI.`,
};

export default function Home() {
  return (
    <>
      <a href="#cmd" className="skip">Skip to command line</a>
      <Terminal />
      {/* Crawlable summary of the terminal's contents (the terminal itself is interactive). */}
      <section className="sr-only" aria-label="About the club">
        <h2>{site.name}, Singapore</h2>
        <p>{site.tagline.join(" ")} The student robotics club at GIIS Singapore, building since {site.established} and {sponsor.line.toLowerCase()}. Next up: {nextEvent.name}, {nextEvent.window || nextEvent.date}.</p>
        <nav aria-label="Site pages"><ul>
          <li><Link href="/gui">Visual site</Link></li><li><Link href="/events">Events and RWCC Circuit Cruisers</Link></li>
          <li><Link href="/about">The crew</Link></li><li><Link href="/contact">Contact</Link></li>
        </ul></nav>
      </section>
      <Reel people={reels} />
    </>
  );
}
