"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { BrandMark, Wordmark } from "@/components/ui/Logo";
import { onIphone } from "@/lib/app/env";
import { isChapter, isTabRoot, screenName } from "@/lib/app/nav";

/** Phone app only: holds the screen between the bars. A new one fades in quickly; opacity only, so that nothing fixed moves.
 * On an iPhone it comes in from the right, or from the left when going back, as in Apple's own apps. */
export function Screen({ children }: { children: ReactNode }) {
  const path = usePathname();
  const el = useRef<HTMLElement>(null);
  const shown = useRef(path);
  const back = useRef<"" | "tapped" | "swiped">("");
  useEffect(() => {
    // iOS moves the screens itself during a swipe
    const onPop = (e: PopStateEvent) => { back.current = (e as { hasUAVisualTransition?: boolean }).hasUAVisualTransition ? "swiped" : "tapped"; };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useLayoutEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    const how = back.current;
    back.current = "";
    if (how === "swiped") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const slides = onIphone() && !isChapter(path) && (how || !isTabRoot(path));
    if (slides) el.current?.animate([{ opacity: 0, transform: `translateX(${how ? -28 : 56}px)` }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    else el.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
  }, [path]);
  return (
    <main id="main" ref={el} className={isChapter(path) ? "app-screen app-screen-full" : "app-screen"}>
      {isTabRoot(path) && <p aria-hidden className="app-large-title">{path === "/" ? <><BrandMark priority className="h-9" /><Wordmark className="text-[1.95rem]" /></> : screenName(path)}</p>}
      {children}
    </main>
  );
}
