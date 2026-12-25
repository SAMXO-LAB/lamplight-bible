"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { BrandMark } from "@/components/ui/Logo";
import { TOUR_CHAPTER, TOUR_STEPS } from "@/content/guide";
import { getState } from "@/lib/library/store";
import { answerTour, onTourStart, tourAnswered } from "./tour";

/** Pages where an offer would be in the way. */
const QUIET = /^\/(auth|admin|offline|privacy|terms|help)/;
const IN_CHAPTER = /^\/bible\/[^/]+\/\d+/;
/** How long a step waits for the thing it points at (a page may still be loading) before moving on. */
const PATIENCE = 8000;
const GAP = 14;
const EDGE = 12;

type Stage = "off" | "offer" | "tour" | "end";

/** In a menu or bar that stays on screen, so there is nothing to scroll to. */
function staysPut(el: HTMLElement) {
  for (let e: HTMLElement | null = el; e; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true;
  return false;
}

function visible(selector: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

/** Someone who has hardly read or changed anything here yet. */
function isNewVisitor() {
  const s = getState();
  return s.history.length <= 1 && !s.prefsUpdatedAt && !Object.keys(s.completed).length;
}

const closeVerseMenu = () => document.querySelector<HTMLElement>('[role=toolbar][aria-label^="Actions for"] [aria-label="Clear selection"]')?.click();

/**
 * The guided tour. A first-time visitor is offered it once the opening scene is over. It then
 * points at one feature after another, in the real page: the menus first, then the tools of a
 * chapter, for which it opens one. The features and their words are in content/guide.ts.
 */
export function SiteTour() {
  const pathname = usePathname();
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("off");
  const [step, setStep] = useState(0);
  const [offeredOn, setOfferedOn] = useState("");

  // The offer, after the opening scene.
  useEffect(() => {
    if (QUIET.test(window.location.pathname) || tourAnswered() || !isNewVisitor()) return;
    const root = document.documentElement;
    let timer = 0;
    const offer = () => {
      timer = window.setTimeout(() => {
        if (tourAnswered() || QUIET.test(window.location.pathname)) return;
        setOfferedOn(window.location.pathname);
        setStage((s) => (s === "off" ? "offer" : s));
      }, 1200);
    };
    if (root.dataset.intro === "done") offer();
    const mo = new MutationObserver(() => { if (root.dataset.intro === "done") { mo.disconnect(); offer(); } });
    if (root.dataset.intro !== "done") mo.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
    return () => { mo.disconnect(); window.clearTimeout(timer); };
  }, []);

  const begin = useCallback(() => {
    answerTour();
    setStep(0);
    setStage("tour");
    router.prefetch(TOUR_CHAPTER); // ready by the time the menus are explained
  }, [router]);
  useEffect(() => onTourStart(begin), [begin]);

  const stop = useCallback(() => {
    answerTour();
    closeVerseMenu();
    setStage("off");
  }, []);

  const go = useCallback((to: number) => {
    if (to < 0) return;
    if (to >= TOUR_STEPS.length) { setStage("end"); return; }
    setStep(to);
  }, []);

  // Someone who walks on without answering has made a choice for now; the offer returns another day.
  const offered = stage === "offer" && pathname === offeredOn;

  return (
    <>
      <AnimatePresence>
        {offered && <Offer key="offer" onYes={begin} onNo={stop} />}
      </AnimatePresence>
      {stage === "tour" && <Steps step={step} go={go} stop={stop} pathname={pathname} open={(href) => router.push(href)} />}
      {stage === "end" && <End stop={stop} />}
    </>
  );
}

const primary = "tour-key inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink transition hover:brightness-105";
const quiet = "tour-key inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm text-muted transition hover:bg-ink/5 hover:text-ink";

function Offer({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <motion.section
      aria-labelledby="tour-offer"
      data-chrome
      initial={{ y: 28, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 20, opacity: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-md rounded-3xl border border-line bg-raised p-5 shadow-[0_30px_80px_-24px_rgba(0,0,0,.6)] sm:p-6 lg:inset-x-auto lg:bottom-8 lg:right-8"
    >
      <div className="flex items-start gap-4">
        <BrandMark className="mt-1 h-8 shrink-0" />
        <div>
          <h2 id="tour-offer" className="display text-[1.7rem] leading-tight text-ink">Welcome! Is this your first time here?</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">Take a short tour. It shows you each feature, one by one, and you can stop whenever you like.</p>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-end gap-1">
        <button type="button" onClick={onNo} className={quiet}>Not now</button>
        <button type="button" onClick={onYes} className={primary}>Show me around <ArrowRight className="h-4 w-4" aria-hidden /></button>
      </div>
    </motion.section>
  );
}

/** Keeps the keyboard inside the card. */
function trapTab(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== "Tab") return;
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button, a[href]")];
  const first = all[0], last = all[all.length - 1];
  if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
    e.preventDefault();
    (e.shiftKey ? last : first)?.focus();
  }
}

function Steps({ step, go, stop, pathname, open }: { step: number; go: (to: number) => void; stop: () => void; pathname: string; open: (href: string) => void }) {
  const f = TOUR_STEPS[step];
  const { target, on, tapVerse } = f.tour;
  const light = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const forward = useRef(true);
  const openRef = useRef(open);
  const goRef = useRef(go);
  useEffect(() => { openRef.current = open; goRef.current = go; });

  const ready = on === "any" || IN_CHAPTER.test(pathname);
  useEffect(() => { if (!ready) openRef.current(TOUR_CHAPTER); }, [ready]);

  // Put the keyboard back where it was when the tour ends.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => { next.current?.focus({ preventScroll: true }); }, [step]);

  // Follow the target with the light and the card, frame by frame: pages scroll, load and resize.
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const born = performance.now();
    let raf = 0, scrolled = 0, tapped = false, pinned = false, el: HTMLElement | null = null;

    /** One step of `on` towards its place, which it keeps between frames and between tour steps. */
    const glide = (on: HTMLElement, name: string, to: number) => {
      const from = Number(on.dataset[name] ?? to);
      const v = still || Math.abs(to - from) < 0.4 ? to : from + (to - from) * 0.2;
      on.dataset[name] = String(v);
      return v;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const spot = light.current, box = card.current;
      if (!spot || !box) return;
      if (ready && !el?.isConnected) {
        el = visible(target);
        pinned = Boolean(el && staysPut(el));
      }

      if (ready && tapVerse && !el) {
        const verse = document.getElementById("v16") ?? document.getElementById("v2") ?? document.getElementById("v1");
        if (verse && !tapped) {
          tapped = true;
          verse.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
          if (verse.dataset.selected !== "true") verse.click();
        }
      }
      if (!el) {
        // nothing to point at yet: the whole page is dim, with the card in the middle
        const mid = { x: (document.documentElement.clientWidth - box.offsetWidth) / 2, y: (window.innerHeight - box.offsetHeight) / 2 };
        spot.dataset.on = "false";
        for (const k of ["x", "y", "w", "h"]) delete spot.dataset[k];
        spot.style.width = spot.style.height = "0px";
        spot.style.opacity = box.style.opacity = "1";
        box.style.transform = `translate(${glide(box, "x", mid.x)}px, ${glide(box, "y", mid.y)}px)`;
        if (now - born > PATIENCE) { cancelAnimationFrame(raf); goRef.current(step + (forward.current ? 1 : -1)); }
        return;
      }

      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const r = el.getBoundingClientRect(), h = box.offsetHeight, w = box.offsetWidth;

      // Bring it into view between the bars and with room for the card; again if the page moved while
      // loading. Something too tall for that is kept clear in the middle (a film's play button): the
      // card goes to the corner of a wide screen, and on a narrow one the thing itself moves up a little.
      const wide = vw > 900;
      if (!pinned && scrolled < 4 && now - born > scrolled * 900) {
        const head = 84;
        const foot = vh - (visible('nav[aria-label="Mobile"]')?.offsetHeight ?? 0);
        const spare = foot - head - h - 3 * GAP - r.height;
        const goal = head + (spare >= 0 ? Math.max(GAP, spare / 2) : wide ? GAP : -Math.min(-spare, r.height * 0.2));
        if (spare >= 0 ? r.top < head || r.bottom > foot : Math.abs(r.top - goal) > 24) {
          scrolled++;
          window.scrollTo({ top: window.scrollY + r.top - goal, behavior: still ? "auto" : "smooth" });
        }
      }

      const pad = 7;
      const left = Math.max(4, r.left - pad), top = Math.max(4, r.top - pad);
      const want = { x: left, y: top, w: Math.min(vw - 4, r.right + pad) - left, h: Math.max(0, Math.min(vh - 4, r.bottom + pad) - top) };
      const below = r.bottom + pad + GAP, above = r.top - pad - GAP - h;
      const fits = below + h <= vh - EDGE || above >= 4;
      const y = below + h <= vh - EDGE ? below : fits ? above : vh - h - EDGE;
      const x = Math.min(Math.max(EDGE, fits || !wide ? r.left + r.width / 2 - w / 2 : vw), vw - w - EDGE);

      spot.dataset.on = "true";
      spot.style.transform = `translate(${glide(spot, "x", want.x)}px, ${glide(spot, "y", want.y)}px)`;
      spot.style.width = `${glide(spot, "w", want.w)}px`;
      spot.style.height = `${glide(spot, "h", want.h)}px`;
      spot.style.borderRadius = `${Math.min(28, want.h / 2)}px`;
      spot.style.opacity = "1";
      box.style.transform = `translate(${glide(box, "x", x)}px, ${glide(box, "y", y)}px)`;
      box.style.opacity = "1";
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); if (tapVerse) closeVerseMenu(); };
  }, [ready, step, target, tapVerse]);

  const move = (d: 1 | -1) => { forward.current = d > 0; go(step + d); };

  // Escape ends the tour, the arrow keys walk through it; the page underneath hears neither.
  const moveRef = useRef(move);
  useEffect(() => { moveRef.current = move; });
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") stop();
      else if (e.key === "ArrowRight") moveRef.current(1);
      else if (e.key === "ArrowLeft") moveRef.current(-1);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [stop]);

  return (
    <div className="fixed inset-0 z-[90]">
      {/* keeps taps off the page; a tap beside the card does nothing, so nobody loses the tour by accident */}
      <div className="absolute inset-0" aria-hidden />
      <div ref={light} aria-hidden className="tour-light" />
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        onKeyDown={trapTab}
        className="absolute left-0 top-0 w-[min(23rem,calc(100vw-1.5rem))] rounded-3xl border border-line bg-raised p-5 opacity-0 shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)]"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium tabular-nums text-muted">{step + 1} of {TOUR_STEPS.length}</p>
          <button type="button" onClick={stop} className="-mr-2 -mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-muted transition hover:bg-ink/5 hover:text-ink">Skip tour <X className="h-3.5 w-3.5" aria-hidden /></button>
        </div>
        <div aria-live="polite">
          <h2 id="tour-title" className="display mt-1 text-[1.65rem] leading-tight text-ink">{f.title}</h2>
          <p id="tour-text" className="mt-2 text-[0.95rem] leading-relaxed text-ink/80">{f.tour.say ?? f.text}</p>
        </div>
        <div aria-hidden className="mt-4 h-1 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full origin-left rounded-full bg-accent transition-transform duration-500" style={{ transform: `scaleX(${(step + 1) / TOUR_STEPS.length})` }} />
        </div>
        <div className="mt-4 flex items-center justify-between">
          {step > 0 ? <button type="button" onClick={() => move(-1)} className={`${quiet} -ml-3`}><ArrowLeft className="h-4 w-4" aria-hidden /> Back</button> : <span />}
          <button ref={next} type="button" onClick={() => move(1)} className={primary}>{step === TOUR_STEPS.length - 1 ? "Finish" : "Next"} <ArrowRight className="h-4 w-4" aria-hidden /></button>
        </div>
      </div>
    </div>
  );
}

function End({ stop }: { stop: () => void }) {
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    done.current?.focus({ preventScroll: true });
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") stop(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stop]);
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-[rgba(6,6,12,.68)] p-4">
      <motion.div
        role="dialog" aria-modal="true" aria-labelledby="tour-end" onKeyDown={trapTab}
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md rounded-3xl border border-line bg-raised p-7 text-center shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)]"
      >
        <BrandMark className="mx-auto h-11" />
        <h2 id="tour-end" className="display mt-4 text-3xl text-ink">Now you know your way around</h2>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-ink/80">
          To see this again, open <Link href="/help" onClick={stop} className="text-accent underline underline-offset-4">How to use</Link> at the bottom of any page.
        </p>
        <button ref={done} type="button" onClick={stop} className={`${primary} mt-6 px-7 py-3`}>Start reading</button>
      </motion.div>
    </div>
  );
}
