"use client";

import { useEffect } from "react";

const SELECTOR = "svg.cartoon:not(.cartoon-still), .hero-wallpaper";

/**
 * Pauses animated scenes while they are off screen, so the page only spends effort on
 * what you can see. Marks each one with data-offscreen; CSS pauses its animations.
 */
export function AnimationGovernor() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.toggleAttribute("data-offscreen", !e.isIntersecting)),
      { rootMargin: "120px" },
    );
    const seen = new WeakSet<Element>();
    const scan = () => document.querySelectorAll(SELECTOR).forEach((el) => { if (!seen.has(el)) { seen.add(el); io.observe(el); } });
    scan();
    let pending = 0;
    const mo = new MutationObserver(() => { if (!pending) pending = window.setTimeout(() => { pending = 0; scan(); }, 200); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); clearTimeout(pending); };
  }, []);
  return null;
}
