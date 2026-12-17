"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { BookOpen, Compass, Home, Library, Sparkles } from "lucide-react";
import { isActive } from "./SiteHeader";

const ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/bible", label: "Read", icon: BookOpen },
  { href: "/stories", label: "Stories", icon: Sparkles },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/library", label: "Library", icon: Library },
];

export function MobileNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/focus")) return null;
  return (
    <nav data-chrome aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/80 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-20px_rgba(0,0,0,.35)] backdrop-blur-xl backdrop-saturate-150 lg:hidden">
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-1">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link href={href} className={`group flex flex-col items-center gap-1 pb-2 pt-2 text-[0.68rem] font-medium tracking-wide transition-colors duration-300 active:scale-95 ${active ? "text-accent" : "text-muted"}`} aria-current={active ? "page" : undefined}>
                <span className="relative grid h-8 w-14 place-items-center">
                  {active && <motion.span layoutId="mobile-nav-pill" className="absolute inset-0 rounded-full bg-accent/15" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <Icon className="relative h-[20px] w-[20px]" strokeWidth={active ? 2 : 1.5} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
