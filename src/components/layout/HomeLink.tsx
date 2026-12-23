"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The logo's link: goes to the homepage, or back to its top when you are already there. */
export function HomeLink({ className, children }: { className?: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <Link href="/" className={className} aria-label="Bible Comet home" onClick={() => { if (pathname === "/") window.scrollTo({ top: 0 }); }}>
      {children}
    </Link>
  );
}
