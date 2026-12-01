"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Home, CalendarDays, Users, Mail, TerminalSquare, Camera, UserPlus, Rocket, Shirt } from "lucide-react";
import {
  MotionNavigationMenu, MotionNavigationMenuList, MotionNavigationMenuItem,
  MotionNavigationMenuTrigger, MotionNavigationMenuContent, MotionNavigationMenuLink,
} from "@/components/unlumen-ui/motion-navigation-menu";
import { AppleSwitch } from "@/components/unlumen-ui/apple-switch";
import { Dock } from "@/components/unlumen-ui/dock";
import { Guide } from "@/components/site/guide";
import { Logo } from "@/components/site/logo";
import { SiteCommand, CommandButton } from "@/components/site/command";
import { AccountButton } from "@/components/site/auth";
import { Ticker } from "@/components/site/join";
import { site } from "@/lib/site";

type Ev = { name: string; fact: string; href: string };

export function SiteNav({ events, instagram }: { events: Ev[]; instagram: string }) {
  const router = useRouter();
  return (
    <>
    <SiteDock instagram={instagram} />
    <Guide />
    <SiteCommand />
    <Ticker />
    <header className="sticky top-0 z-50 overflow-x-clip border-b border-ink bg-paper">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-4 px-[clamp(16px,3vw,40px)]">
        <Link href="/gui" className="flex shrink-0 items-center gap-3" aria-label="GIIS Robotics Club, home">
          <Logo className="size-10" label={null} />
          <span className="font-display text-lg font-black tracking-[-0.02em]">GIIS Robotics</span>
        </Link>

        <div className="hidden flex-1 justify-center md:flex">
          <MotionNavigationMenu>
            <MotionNavigationMenuList>
              <MotionNavigationMenuItem value="events">
                <MotionNavigationMenuTrigger>Events</MotionNavigationMenuTrigger>
                <MotionNavigationMenuContent innerClassName="grid w-[420px] gap-1 p-2">
                  {events.map((e) => (
                    <MotionNavigationMenuLink key={e.name} href={e.href}>
                      <span className="font-medium text-foreground">{e.name}</span>
                      <span className="text-muted-foreground">{e.fact}</span>
                    </MotionNavigationMenuLink>
                  ))}
                </MotionNavigationMenuContent>
              </MotionNavigationMenuItem>
              <MotionNavigationMenuItem value="crew">
                <MotionNavigationMenuTrigger>Crew</MotionNavigationMenuTrigger>
                <MotionNavigationMenuContent innerClassName="grid w-[380px] gap-1 p-2">
                  <MotionNavigationMenuLink href="/about#core"><span className="font-medium text-foreground">The Core</span><span className="text-muted-foreground">President, Vice President, Secretary</span></MotionNavigationMenuLink>
                  <MotionNavigationMenuLink href="/about#departments"><span className="font-medium text-foreground">Departments</span><span className="text-muted-foreground">T&amp;H, EM, FinLog and DM</span></MotionNavigationMenuLink>
                  <MotionNavigationMenuLink href="/about#reel-0"><span className="font-medium text-foreground">Intro reel</span><span className="text-muted-foreground">Twelve builds, one president</span></MotionNavigationMenuLink>
                </MotionNavigationMenuContent>
              </MotionNavigationMenuItem>
              <MotionNavigationMenuItem>
                <MotionNavigationMenuLink href="/merch" className="h-9 justify-center px-4 py-2 font-medium">Merch</MotionNavigationMenuLink>
              </MotionNavigationMenuItem>
              <MotionNavigationMenuItem>
                <MotionNavigationMenuLink href="/contact" className="h-9 justify-center px-4 py-2 font-medium">Contact</MotionNavigationMenuLink>
              </MotionNavigationMenuItem>
            </MotionNavigationMenuList>
          </MotionNavigationMenu>
        </div>

        <div className="ml-auto flex items-center gap-4 md:ml-0">
          <CommandButton />
          <AccountButton />
          <div className="hidden sm:block">
          <AppleSwitch size="sm" tone="accent" label="Terminal" labelSide="left" checked={false} onCheckedChange={(v: boolean) => { if (v) router.push("/"); }} />
          </div>
        </div>
      </div>
      {/* a tiny robot rolls along the rule with page scroll; see .nav-glider */}
      <span className="nav-glider" aria-hidden="true">
        <svg width="22" height="16" viewBox="0 0 22 16"><rect x="6" y="0" width="10" height="7" fill="var(--uv)" /><rect x="8" y="2" width="2" height="2" fill="var(--paper)" /><rect x="12" y="2" width="2" height="2" fill="var(--paper)" /><rect x="2" y="9" width="18" height="6" rx="3" fill="var(--ink)" /></svg>
      </span>
    </header>
    </>
  );
}

function SiteDock({ instagram }: { instagram: string }) {
  return (
    <div className="fixed inset-x-0 bottom-3 z-50 flex justify-center px-4 md:hidden">
      <div className="border border-ink bg-sheet p-1 shadow-[4px_4px_0_var(--ink)]">
        <Dock
          iconSize={42}
          magnification={1.45}
          items={[
            { icon: <Home className="size-5" />, label: "Home", href: "/gui" },
            { icon: <CalendarDays className="size-5" />, label: "Events", href: "/events" },
            { icon: <Users className="size-5" />, label: "Crew", href: "/about" },
            { icon: <Shirt className="size-5" />, label: "Merch", href: "/merch" },
            { icon: <Mail className="size-5" />, label: "Contact", href: "/contact" },
            { icon: <Rocket className="size-5" />, label: "Sign in", href: "/join" },
            { icon: <UserPlus className="size-5" />, label: "Apply", href: site.membership.url, separator: true },
            { icon: <TerminalSquare className="size-5" />, label: "Terminal", href: "/" },
            { icon: <Camera className="size-5" />, label: "Instagram", href: instagram },
          ]}
        />
      </div>
    </div>
  );
}
