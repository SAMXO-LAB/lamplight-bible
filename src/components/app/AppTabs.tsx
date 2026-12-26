"use client";

import { BookOpen, Compass, House, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TABS, isChapter, tabOf } from "@/lib/app/nav";

const ICONS: Record<string, LucideIcon> = { "/": House, "/bible": BookOpen, "/stories": Sparkles, "/explore": Compass, "/profile": UserRound };

/** The same in Apple's symbols (lib/app/glass.ts). */
const SYMBOLS: Record<string, string> = { "/": "house", "/bible": "book", "/stories": "sparkles.rectangle.stack", "/explore": "safari", "/profile": "person.crop.circle" };

/** Phone app only: the tabs. Reading a chapter has the whole screen for itself. */
export function AppTabs() {
  const path = usePathname();
  if (isChapter(path)) return null;
  const tab = tabOf(path);
  const at = TABS.findIndex((t) => t === tab);
  return (
    <nav aria-label="Tabs" className="app-tabs">
      {at >= 0 && <span aria-hidden className="app-tab-here" style={{ transform: `translateX(${at * 100}%)` }} />}
      {TABS.map(({ href, label }) => {
        const Icon = ICONS[href];
        const on = tab?.href === href;
        return (
          <Link
            key={href}
            href={href}
            data-symbol={SYMBOLS[href]}
            data-name={label}
            aria-current={on ? "page" : undefined}
            onClick={(e) => { if (path === href) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); } }}
            className={`flex flex-1 flex-col items-center justify-center gap-1 text-[0.7rem] font-medium ${on ? "text-accent" : "text-muted"}`}
          >
            <Icon className="h-[23px] w-[23px]" strokeWidth={on ? 2.1 : 1.6} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
