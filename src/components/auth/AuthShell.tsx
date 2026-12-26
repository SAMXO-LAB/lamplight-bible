import Link from "next/link";
import type { ReactNode } from "react";
import { BookOpenText, History, Highlighter, CalendarCheck } from "lucide-react";
import { HeroWallpaper } from "@/components/home/HeroWallpaper";

const PERKS = [
  { icon: History, text: "Your reading history, and the place you stopped in every book" },
  { icon: Highlighter, text: "Highlights, notes and collections on every device" },
  { icon: CalendarCheck, text: "Reading-plan progress and your daily streak" },
];

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[86vh] app:min-h-0 max-w-6xl items-center gap-10 px-5 py-10 md:grid-cols-[1fr_1fr] md:px-8 md:py-14">
      <div className="auth-art relative hidden min-h-[620px] overflow-hidden rounded-[28px] shadow-[0_40px_90px_-40px_rgba(20,10,40,.8)] md:block">
        <div className="absolute inset-0 [&>svg]:h-full [&>svg]:w-full">
          <HeroWallpaper align="xMaxYMid" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#070c1c]/95 via-[#070c1c]/40 via-45% to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-9 text-[#fbf3e2]">
          <p className="font-display text-[2rem] italic leading-snug">The Bible is always free to read. An account simply remembers your journey.</p>
          <ul className="mt-6 space-y-3">
            {PERKS.map(({ icon: Icon, text }, i) => (
              <li key={i} className="auth-perk flex items-start gap-3 text-[0.95rem] text-[#f3e6cf]/90" style={{ animationDelay: `${0.4 + i * 0.15}s` }}>
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f0c06a]/20 text-[#ffd98a]"><Icon className="h-3.5 w-3.5" strokeWidth={1.8} /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="auth-form mx-auto w-full max-w-md">
        <h1 className="display text-5xl text-ink app:text-3xl">{title}</h1>
        <p className="mt-3 font-serif text-lg text-muted">{subtitle}</p>
        <div className="mt-9 app:mt-6">{children}</div>
        <Link href="/bible" className="mt-10 flex items-center justify-center gap-2 rounded-2xl border border-dashed border-line px-4 py-3.5 text-sm text-muted transition hover:border-ink/30 hover:text-ink">
          <BookOpenText className="h-4 w-4" strokeWidth={1.6} /> Keep reading without an account
        </Link>
      </div>
    </div>
  );
}

export const inputCls = "w-full rounded-2xl border border-line bg-surface/60 px-4 py-3.5 text-ink placeholder:text-faint transition focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15";
export const primaryBtn = "btn-shine w-full rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-bg transition hover:opacity-90 active:scale-[0.99] disabled:opacity-50";
