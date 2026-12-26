"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { isChapter } from "@/lib/app/nav";

/** Phone app only: holds the screen between the bars. A new one fades in quickly; opacity only, so that nothing fixed moves. */
export function Screen({ children }: { children: ReactNode }) {
  const path = usePathname();
  const el = useRef<HTMLElement>(null);
  const shown = useRef(path);
  useLayoutEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) el.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
  }, [path]);
  return <main id="main" ref={el} className={isChapter(path) ? "app-screen app-screen-full" : "app-screen"}>{children}</main>;
}
