"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
    <nav data-chrome aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-3">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link href={href} className={`flex flex-col items-center gap-1 py-2.5 text-[0.68rem] tracking-wide transition ${active ? "text-accent" : "text-muted"}`} aria-current={active ? "page" : undefined}>
                <Icon className="h-5 w-5" strokeWidth={active ? 2 : 1.5} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
