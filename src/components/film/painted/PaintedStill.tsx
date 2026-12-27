"use client";

import { memo, useEffect, useRef } from "react";
import type { FilmSection } from "../timing";
import { deepStill, load3D, playing, sparing } from "../film";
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

/** The same pictures in 3D come later, one by one, when nobody is scrolling, tapping or watching. */
const deeper: (() => void)[] = [];
let waking = 0, touched = 0;
const idle = (job: () => void) => { if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(job, { timeout: 4000 }); else window.setTimeout(job, 200); };
function wake() {
  if (waking || !deeper.length) return;
  waking = window.setTimeout(() => {
    waking = 0;
    if (playing() || document.hidden || performance.now() - touched < 700) { wake(); return; }
    idle(() => { deeper.shift()?.(); wake(); });
  }, 350);
}
if (typeof window !== "undefined") for (const e of ["scroll", "pointerdown", "touchmove", "wheel", "keydown"]) window.addEventListener(e, () => { touched = performance.now(); }, { passive: true, capture: true });
function queueDeep(job: () => void) {
  deeper.push(job); wake();
  return () => { const i = deeper.indexOf(job); if (i >= 0) deeper.splice(i, 1); };
}

/** One part of a chapter film as a still picture: painted when it comes near the screen, and later drawn in 3D as in the film. `cast` is the seed of the chapter's first part, so that people look as they do in the film. */
export const PaintedStill = memo(function PaintedStill({ section, cast, className, title }: { section: FilmSection; cast?: number; className?: string; title?: string }) {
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
      const size = { w, h, dpr: Math.min(2, window.devicePixelRatio || 1) };
      let stop = queue(() => {
        paintStill(el, section, size);
        if (sparing()) return;
        let gone = false; stop = () => { gone = true; };
        void load3D().then((m) => { if (m && !gone) stop = queueDeep(() => { if (!deepStill(el, section, size, cast ?? section.seed)) paintStill(el, section, size); }); });
      });
      cancel = () => stop();
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; ask(); } }, { rootMargin: "300px" });
    const ro = new ResizeObserver(([e]) => { w = Math.round(e.contentRect.width); h = Math.round(e.contentRect.height); ask(); });
    io.observe(el);
    ro.observe(el);
    return () => { io.disconnect(); ro.disconnect(); cancel(); };
  }, [section, cast]);
  return <canvas ref={ref} className={`bg-[linear-gradient(180deg,#0a1238,#2a2560_70%,#120c28)] ${className ?? ""}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} />;
});
