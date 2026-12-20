"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bookmark, Search, UserRound } from "lucide-react";
import { motion } from "framer-motion";
import { BrandMark, Wordmark } from "@/components/ui/Logo";
import { ThemePicker } from "@/components/ui/ThemePicker";
import { useAuth } from "@/components/providers/AppProviders";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/bible", label: "Read Bible" },
  { href: "/stories", label: "Bible Stories" },
  { href: "/illustrations", label: "Illustrations" },
  { href: "/explore", label: "Explore" },
  { href: "/search", label: "Search" },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SiteHeader() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  if (pathname.startsWith("/focus")) return null;
  const overArt = !scrolled && (pathname === "/" || /^\/stories\/[^/]+$/.test(pathname));

  return (
    <header data-chrome data-over-art={overArt || undefined} className={`group/header sticky top-0 z-40 pt-[env(safe-area-inset-top)] ${overArt ? "[--ink:#fbf3e2] [--muted:rgba(251,243,226,.78)] [--line:rgba(251,243,226,.25)]" : ""} transition-[background-color,backdrop-filter,border-color] duration-500 ${scrolled ? "border-b border-line bg-bg/80 backdrop-blur-xl" : "border-b border-transparent"}`}>
      <div aria-hidden className="xmas-only pointer-events-none absolute inset-x-0 bottom-0"><span className="xmas-wire" /><span className="xmas-lights" /></div>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-5 md:h-[72px] md:px-8">
        {/* Phones stack the artwork over the name like a crest; wider screens set them side by side. */}
        <Link href="/" className="group/logo flex shrink-0 flex-col items-center gap-0.5 text-ink sm:flex-row sm:gap-3" aria-label="Bible Comet home">
          <BrandMark priority className="h-[22px] min-[380px]:h-6 sm:h-10 transition-transform duration-500 group-hover/logo:scale-105" />
          <Wordmark className="whitespace-nowrap text-[0.98rem] leading-none min-[380px]:text-[1.05rem] sm:text-[1.45rem]" />
        </Link>

        <nav aria-label="Primary" className="ml-6 hidden items-center gap-1 lg:flex">
          {NAV.map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <Link key={n.href} href={n.href} className={`relative rounded-full px-3.5 py-2 text-[0.92rem] transition ${active ? "text-ink" : "text-muted hover:text-ink"}`}>
                {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-ink/[0.06]" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                <span className="relative">{n.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <Link href="/search" aria-label="Search" className="grid h-10 w-10 place-items-center rounded-full text-ink/80 hover:bg-ink/5 hover:text-ink lg:hidden">
            <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </Link>
          <ThemePicker />
          <Link href="/library" aria-label="Your library and bookmarks" className="hidden h-10 w-10 place-items-center rounded-full text-ink/80 hover:bg-ink/5 hover:text-ink md:grid">
            <Bookmark className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </Link>
          {user ? (
            <Link href="/profile" className="ml-1 grid h-9 w-9 place-items-center rounded-full bg-accent text-sm font-medium text-accent-ink" aria-label="Your profile">
              {(user.user_metadata?.full_name ?? user.email ?? "?").slice(0, 1).toUpperCase()}
            </Link>
          ) : (
            <Link href="/auth/sign-in" className="ml-1 flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-line px-3.5 text-sm text-ink transition hover:border-ink/30 max-[359px]:w-10 max-[359px]:justify-center max-[359px]:px-0 sm:px-4">
              <UserRound className="h-4 w-4" strokeWidth={1.6} /> <span className="max-[359px]:sr-only">Sign in</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
