"use client";

import { memo, useEffect, useRef } from "react";
import type { FilmSection } from "../timing";
import { paintStill } from "./film";

/** Pictures wait their turn, so a page full of them never holds up a tap or a scroll. */
const waiting: (() => void)[] = [];
let busy = false;
function next() {
  const job = waiting.shift();
  if (!job) { busy = false; return; }
  busy = true;
  window.setTimeout(() => { job(); next(); }, 30);
}
function queue(job: () => void) {
  waiting.push(job);
  if (!busy) next();
  return () => { const i = waiting.indexOf(job); if (i >= 0) waiting.splice(i, 1); };
}

/** One part of a chapter film as a still picture, painted when it comes near the screen. */
export const PaintedStill = memo(function PaintedStill({ section, className, title }: { section: FilmSection; className?: string; title?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancel = () => {}, near = false, w = 0, h = 0, done = "";
    const ask = () => {
      const key = `${w}x${h}`;
      if (!near || w < 2 || h < 2 || key === done) return;
      done = key;
      cancel();
      cancel = queue(() => paintStill(el, section, { w, h, dpr: Math.min(2, window.devicePixelRatio || 1) }));
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; ask(); } }, { rootMargin: "300px" });
    const ro = new ResizeObserver(([e]) => { w = Math.round(e.contentRect.width); h = Math.round(e.contentRect.height); ask(); });
    io.observe(el);
    ro.observe(el);
    return () => { io.disconnect(); ro.disconnect(); cancel(); };
  }, [section]);
  return <canvas ref={ref} className={`bg-[linear-gradient(180deg,#0a1238,#2a2560_70%,#120c28)] ${className ?? ""}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} />;
});
