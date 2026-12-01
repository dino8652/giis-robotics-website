import Link from "next/link";
import { site, academicYear } from "@/lib/site";
import { Logo } from "@/components/site/logo";
import { Highlight, HighlightItem } from "@/components/unlumen-ui/primitives/effects/velocity-highlight";

export function SiteFooter({ credit }: { credit?: React.ReactNode }) {
  const y = academicYear();
  const wrap = "mx-auto max-w-[1320px] px-[clamp(16px,3vw,40px)]";
  return (
    <footer className="mt-24 border-t border-ink pb-28 md:pb-10">
      <div className={wrap}><div className="grid gap-px bg-rule md:grid-cols-[1.6fr_1fr_1fr]">
        <div className="bg-paper py-10 pr-6">
          <p className="max-w-sm text-ink-2">Season {y.label}. Student robotics at GIIS Singapore since {site.established}.</p>
          <p className="mt-3 max-w-sm text-sm text-ink-2">{site.name} is <a href={site.sponsor.url} target="_blank" rel="noopener" className="font-medium underline underline-offset-2 hover:text-uv">{site.sponsor.lineLower}</a>.</p>
          <a href={`mailto:${site.email}`} className="mt-5 inline-block text-xl font-semibold underline decoration-rule decoration-[1.5px] underline-offset-4 transition-colors hover:text-uv hover:decoration-uv">{site.email}</a>
        </div>
        <nav aria-label="Site" className="grid content-start gap-2 bg-paper py-10 md:px-6">
          <p className="mb-1 text-sm text-ink-2">Site</p>
          <Highlight mode="parent" hover containerClassName="grid content-start gap-0.5 -mx-2" className="bg-uv-soft">
            {[["/gui", "Home"], ["/events", "Events"], ["/about", "Crew"], ["/merch", "Merch"], ["/contact", "Contact"], ["/join", "Sign in"], ["/", "Terminal"]].map(([h, l]) => (
              <HighlightItem key={h} value={h} asChild>
                <Link href={h} className="relative z-10 w-fit px-2 py-1 font-medium transition-colors hover:text-uv">{l}</Link>
              </HighlightItem>
            ))}
          </Highlight>
        </nav>
        <div className="grid content-start gap-2 bg-paper py-10 md:px-6">
          <p className="mb-1 text-sm text-ink-2">Elsewhere</p>
          {site.membership.open && <a href={site.membership.url} target="_blank" rel="noopener" className="w-fit font-semibold text-uv underline underline-offset-4">Apply to join ↗</a>}
          <a href={site.instagram.url} target="_blank" rel="noopener" className="w-fit font-medium transition-colors hover:text-uv">{site.instagram.handle}</a>
          <a href={site.pastEvent.url} target="_blank" rel="noopener" className="w-fit font-medium transition-colors hover:text-uv">{site.pastEvent.name}, last season</a>
        </div>
      </div></div>
      <div className="border-t border-ink"><div className={wrap}>
        <div aria-hidden="true" className="flex items-center gap-[2vw] border-b border-ink py-4">
          <Logo className="size-[clamp(3.5rem,11vw,10.5rem)] shrink-0" label={null} />
          <p className="font-display select-none text-[clamp(2.4rem,10.4vw,10rem)] font-black leading-[0.82] tracking-[-0.05em]">GIIS Robotics</p>
        </div>
      </div></div>
      <div className={`${wrap} flex flex-wrap items-end justify-between gap-6 pt-5`}>
        <p className="max-w-3xl text-sm text-ink-2 [&_a]:underline [&_a]:underline-offset-2">
          {credit ?? "Photographs: the GIIS Robotics crew at Marina Bay."} Interface components from <a href="https://ui.unlumen.com" target="_blank" rel="noopener">Unlumen UI</a>.
        </p>
        {/* the nav robot rolls in here */}
        <p className="flex items-center gap-2 font-mono text-sm">
          <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true"><rect x="6" y="0" width="10" height="7" fill="var(--uv)" /><rect x="8" y="2" width="2" height="2" fill="var(--paper)" /><rect x="12" y="2" width="2" height="2" fill="var(--paper)" /><rect x="2" y="9" width="18" height="6" rx="3" fill="var(--ink)" /></svg>
          End of the line. Go build something.
        </p>
      </div>
    </footer>
  );
}
