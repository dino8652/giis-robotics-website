"use client";

import { usePathname } from "next/navigation";
import { Home, CalendarDays, Plane, Users, Mail, TerminalSquare, Bot, Sparkles, MessageCircle, Music2, EyeOff, Compass, Hash, Shirt } from "lucide-react";
import { CommandMenu, type CommandMenuGroupDef } from "@/components/unlumen-ui/command-menu";
import { TOUR } from "@/lib/tour";
import { site } from "@/lib/site";

export const guide = (what: "ask" | "surprise" | "dance" | "hide" | "show" | `ask:${string}`) => window.dispatchEvent(new CustomEvent("giis:guide", { detail: what }));
export const openCommand = () => window.dispatchEvent(new Event("giis:command"));

const sectionName: Record<string, string> = {
  "#intro": "The robot", "#rw-h": "RWCC Circuit Cruisers", "#loop-h": "The four commands", "#dep-h": "Missions / departments", "#crew-h": "The crew",
  "#rev": "Ask REV", "#rwcc-circuit-cruisers": "RWCC Circuit Cruisers",
  "#log-h": "Your season", "#core-h": "The Core", "#org-h": "How the club is wired", "#rev-h": "Ask REV", "#faq-h": "FAQ", "#join-h": "Join the club", "#skills-h": "What you get to build with", "#night-h": "Night shoot photos", h1: "Top of the page",
};

// ⌘K (or "/") opens this. RC-01 runs it.
export function SiteCommand() {
  const path = usePathname();
  const here = [...new Map((TOUR[path] || []).map((s) => [s.sel, s])).values()].filter((s) => !s.end);
  const groups: CommandMenuGroupDef[] = [
    {
      heading: "RC-01",
      items: [
        ...(site.membership.open ? [{ label: "Apply to join the club", icon: Sparkles, action: () => window.open(site.membership.url, "_blank", "noopener"), keywords: ["apply", "join", "member", "form", "signup"] }] : []),
        { label: "Take the tour", icon: Compass, action: () => window.dispatchEvent(new Event("giis:tour")), keywords: ["guide", "help", "start"] },
        { label: "Ask RC-01 a question", icon: MessageCircle, action: () => guide("ask"), keywords: ["rev", "ai", "question", "help"] },
        { label: "Surprise me with a fact", icon: Sparkles, action: () => guide("surprise"), keywords: ["random", "fact", "trivia"] },
        { label: "Make RC-01 dance", icon: Music2, action: () => guide("dance"), keywords: ["fun", "party"] },
        { label: "Hide or show RC-01", icon: EyeOff, action: () => guide("hide"), keywords: ["robot", "close", "away"] },
      ],
    },
    ...(here.length ? [{
      heading: "On this page",
      items: here.map((s) => ({
        label: sectionName[s.sel] || s.sel,
        icon: Hash,
        action: () => { const el = document.querySelector(s.sel); if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 96, behavior: "smooth" }); },
      })),
    }] : []),
    {
      heading: "Go to",
      items: [
        { label: "Home", icon: Home, href: "/gui" },
        { label: "Events", icon: CalendarDays, href: "/events" },
        { label: "RWCC Circuit Cruisers", icon: Plane, href: "/events#rwcc-circuit-cruisers", keywords: ["maze", "robot", "rwcc", "rules"] },
        { label: "Crew", icon: Users, href: "/about", keywords: ["team", "people", "core"] },
        { label: "Merch", icon: Shirt, href: "/merch", keywords: ["hoodie", "tee", "shirt", "shop", "buy", "name"] },
        { label: "Contact", icon: Mail, href: "/contact", keywords: ["email", "instagram", "join"] },
        { label: "Terminal", icon: TerminalSquare, href: "/", keywords: ["cli", "shell", "rev"] },
      ],
    },
  ];
  return <CommandMenu hideTrigger openEvent="giis:command" groups={groups} showThemeGroup={false} placeholder="Ask RC-01 to take you somewhere…" className="cmd-sheet" />;
}

export function CommandButton() {
  return (
    <button type="button" onClick={openCommand} className="press hidden h-9 items-center gap-2 border border-ink bg-sheet px-2.5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper lg:inline-flex" aria-label="Open the command menu">
      <Bot className="size-4" aria-hidden="true" /> Ask RC-01
      <kbd className="border border-current/30 px-1 font-mono text-xs">⌘K</kbd>
    </button>
  );
}
