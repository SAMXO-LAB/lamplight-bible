"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CartoonScene } from "./cartoon/CartoonScene";

export interface StoryPanel {
  verses: string;
  caption: string;
  scene: string;
  seed: number;
}

const DURATION = 8; // seconds per scene

/** Gentle "camera moves" so each scene plays like a shot in a film. */
const CAMERA = [
  { from: { scale: 1.02, x: "0%", y: "0%" }, to: { scale: 1.14, x: "-2%", y: "1%" } },
  { from: { scale: 1.14, x: "2%", y: "-1%" }, to: { scale: 1.03, x: "0%", y: "0%" } },
  { from: { scale: 1.06, x: "-2.5%", y: "0%" }, to: { scale: 1.1, x: "2.5%", y: "-1%" } },
  { from: { scale: 1.12, x: "0%", y: "2%" }, to: { scale: 1.02, x: "0%", y: "-1%" } },
];

export function StoryPlayer({ panels, label }: { panels: StoryPanel[]; label: string }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const n = panels.length;

  const go = useCallback((to: number) => { setI(((to % n) + n) % n); setProgress(0); }, [n]);

  // Only play while the player is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const running = playing && visible && !reduce;
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = (t - last) / 1000;
      last = t;
      setProgress((p) => {
        const next = p + dt / DURATION;
        if (next >= 1) { setI((x) => (x + 1) % n); return 0; }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, n]);

  const panel = panels[i];
  const cam = CAMERA[i % CAMERA.length];

  return (
    <div
      ref={root}
      className="group relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={`${label} picture story`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); go(i + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(i - 1); }
        if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); }
      }}
    >
      <div
        className="relative aspect-[4/5] w-full overflow-hidden rounded-[28px] bg-[#0b1230] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)] sm:aspect-[16/9]"
        onPointerDown={(e) => { touch.current = e.clientX; }}
        onPointerUp={(e) => {
          if (touch.current === null) return;
          const dx = e.clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
        }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={i}
            className="absolute inset-0"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: "easeInOut" }}
          >
            <motion.div
              className="absolute inset-0"
              initial={reduce ? false : cam.from}
              animate={reduce ? undefined : cam.to}
              transition={{ duration: DURATION + 1.2, ease: "linear" }}
            >
              <CartoonScene scene={panel.scene} seed={panel.seed} title={panel.caption} className="h-full w-full" still={!running} />
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {/* cinematic finish: film grain and letterbox bars */}
        <div aria-hidden className="film-grain pointer-events-none absolute -inset-1/2" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 hidden h-[7%] bg-black/85 sm:block" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[7%] bg-black/85 sm:block" />

        {/* progress */}
        <div className="absolute inset-x-5 top-4 flex gap-1.5" aria-hidden>
          {panels.map((_, k) => (
            <button key={k} type="button" tabIndex={-1} onClick={() => go(k)} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
              <span className="block h-full rounded-full bg-white" style={{ width: `${k < i ? 100 : k === i ? progress * 100 : 0}%` }} />
            </button>
          ))}
        </div>

        {/* caption */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-5 pb-5 pt-24 sm:px-8 sm:pb-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.6, delay: reduce ? 0 : 0.35 }} className="max-w-3xl text-[#fbf3e2]">
              <p className="text-[0.68rem] uppercase tracking-[0.28em] opacity-80">
                Scene {i + 1} of {n} ·{" "}
                <a href={`#v${panel.verses.split("-")[0]}`} className="pointer-events-auto underline decoration-white/40 underline-offset-4 hover:decoration-white">
                  {panel.verses.includes("-") ? "verses" : "verse"} {panel.verses.replace("-", "–")}
                </a>
              </p>
              <p className="mt-2 font-serif text-lg leading-snug sm:text-2xl sm:leading-snug">{panel.caption}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* controls */}
        <div className="absolute right-4 top-9 flex gap-2 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button type="button" onClick={() => go(i - 1)} aria-label="Previous scene" className="grid h-9 w-9 place-items-center rounded-full bg-black/35 text-white backdrop-blur hover:bg-black/55"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause story" : "Play story"} className="grid h-9 w-9 place-items-center rounded-full bg-black/35 text-white backdrop-blur hover:bg-black/55">{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
          <button type="button" onClick={() => go(i + 1)} aria-label="Next scene" className="grid h-9 w-9 place-items-center rounded-full bg-black/35 text-white backdrop-blur hover:bg-black/55"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      {/* filmstrip */}
      <ol className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
        {panels.map((p, k) => (
          <li key={k}>
            <button
              type="button"
              onClick={() => go(k)}
              aria-label={`Scene ${k + 1}: ${p.caption}`}
              aria-current={k === i ? "step" : undefined}
              className={`relative block aspect-video w-full overflow-hidden rounded-xl ring-offset-2 ring-offset-bg transition ${k === i ? "ring-2 ring-accent" : "opacity-70 hover:opacity-100"}`}
            >
              <CartoonScene scene={p.scene} seed={p.seed} still className="h-full w-full" />
            </button>
          </li>
        ))}
      </ol>
      <p className="sr-only" aria-live="polite">Scene {i + 1} of {n}: {panel.caption}</p>
    </div>
  );
}
