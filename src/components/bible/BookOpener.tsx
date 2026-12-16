"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import type { BookMeta } from "@/lib/bible/books";
import { BookEmblem } from "./BookEmblem";
import { CoverFace, SECTION_TONES, type CoverSize } from "./BookCover";

/**
 * Opening a book from the shelf: the cover lifts off the shelf into the middle of the screen,
 * swings open on its spine in 3D, a few leaves riffle past, and the reader zooms into the
 * title page while the book's own page loads underneath.
 */

type Opening = { book: BookMeta; href: string; size: CoverSize; rect: DOMRect; key: number };
type OpenFn = (e: MouseEvent<HTMLAnchorElement>, o: { book: BookMeta; href: string; size: CoverSize }) => void;

const Ctx = createContext<OpenFn>(() => {});
export const useBookOpener = () => useContext(Ctx);

const LIFT = 0.55; // seconds to bring the book to the centre
const OPEN = 0.95; // seconds for the cover to swing open
const TOTAL = 2.05; // whole sequence, seconds

export function BookOpenerProvider({ children }: { children: ReactNode }) {
  const [opening, setOpening] = useState<Opening | null>(null);
  const reduce = useReducedMotion();
  const busy = useRef(false);
  const router = useRouter();

  const open = useCallback<OpenFn>(
    (e, o) => {
      // Let the browser handle new-tab clicks, and skip the show for reduced motion.
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduce) return;
      e.preventDefault();
      if (busy.current) return;
      busy.current = true;
      router.prefetch(o.href);
      setOpening({ ...o, rect: e.currentTarget.getBoundingClientRect(), key: Date.now() });
    },
    [reduce, router],
  );

  return (
    <Ctx.Provider value={open}>
      {children}
      {opening &&
        createPortal(
          <OpeningBook
            key={opening.key}
            o={opening}
            onNavigate={() => router.push(opening.href)}
            onDone={() => {
              busy.current = false;
              setOpening(null);
            }}
          />,
          document.body,
        )}
    </Ctx.Provider>
  );
}

function OpeningBook({ o, onNavigate, onDone }: { o: Opening; onNavigate: () => void; onDone: () => void }) {
  const { book, rect } = o;
  const tone = SECTION_TONES[book.section];

  // Final size: the open spread (two pages) takes most of the width on phones, less on desktop.
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.round(Math.min(vw * 0.44, (vh * 0.62 * 3) / 4, 300));
  const h = Math.round((w * 4) / 3);
  const s0 = rect.width / w;
  const centreX = vw / 2 - w / 2; // closed book centred
  const spreadX = vw / 2; // open spread centred on the spine
  const y = vh / 2 - h / 2;

  useEffect(() => {
    document.documentElement.dataset.bookOpening = "";
    const nav = window.setTimeout(onNavigate, (LIFT + OPEN * 0.55) * 1000);
    const done = window.setTimeout(onDone, TOTAL * 1000 + 80);
    return () => {
      window.clearTimeout(nav);
      window.clearTimeout(done);
      delete document.documentElement.dataset.bookOpening;
    };
    // The sequence runs once per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const t = (sec: number) => sec / TOTAL;
  const leaves = [0, 1, 2];

  return (
    <div className="fixed inset-0 z-[90]" aria-hidden>
      {/* the room dims around the book, then clears on the new page */}
      <motion.div
        className="absolute inset-0 bg-bg"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.94, 0.94, 0] }}
        transition={{ duration: TOTAL, times: [0, t(LIFT), t(TOTAL - 0.45), 1], ease: "linear" }}
      />
      <motion.div
        className="absolute inset-0"
        style={{ background: `radial-gradient(60% 50% at 50% 50%, ${tone.gilt}33, transparent 70%)` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 1, 0] }}
        transition={{ duration: TOTAL, times: [0, t(LIFT), t(LIFT + OPEN), 1], ease: "linear" }}
      />

      {/* the book: positioned by its top-left corner, scaled from the shelf size */}
      <motion.div
        className="absolute left-0 top-0"
        style={{ width: w, height: h, transformOrigin: "0 0", perspective: 1800 }}
        initial={{ x: rect.left, y: rect.top, scale: s0 }}
        animate={{
          x: [rect.left, centreX, centreX, spreadX, spreadX - w * 0.95],
          y: [rect.top, y, y, y, y - h * 0.45],
          scale: [s0, 1, 1, 1, 1.9],
        }}
        transition={{ duration: TOTAL, times: [0, t(LIFT), t(LIFT + 0.05), t(LIFT + OPEN * 0.8), 1], ease: "easeInOut" }}
      >
        {/* fades as the reader zooms into the title page (its own timeline: a keyframed opacity
            with a custom curve is eased over the whole run by the browser, which fades it early) */}
        <motion.div
          className="absolute inset-0"
          style={{ transformStyle: "preserve-3d" }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ delay: LIFT + OPEN * 0.85, duration: TOTAL - (LIFT + OPEN * 0.85), ease: "easeIn" }}
        >
          {/* page block with visible edges */}
          <div
            className="absolute inset-y-[1.5%] left-0 right-[1%] rounded-r-[4px]"
            style={{
              background: "linear-gradient(90deg, #e7dcc4 0%, #f7f0e1 8%, #fbf6ec 60%, #efe5cf 100%)",
              boxShadow: "1px 1px 0 #e4d8bd, 2px 2px 0 #d3c5a5, 3px 3px 0 #e6dbc2, 4px 4px 0 #cdbf9f, 6px 10px 30px -6px rgba(0,0,0,.55)",
            }}
          >
            <TitlePage book={book} gilt={tone.gilt} cloth={tone.cloth} />
          </div>

          {/* leaves that riffle over after the cover */}
          {leaves.map((i) => (
            <motion.div
              key={i}
              className="absolute inset-y-[1.5%] left-0 right-[1%] origin-left"
              style={{ transformStyle: "preserve-3d" }}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: [0, 0, -178] }}
              transition={{ duration: TOTAL, times: [0, t(LIFT + 0.18 + i * 0.09), t(LIFT + OPEN * 0.95 + i * 0.12)], ease: "easeInOut" }}
            >
              <Face className="rounded-r-[3px]" style={{ background: "linear-gradient(90deg, #efe6d2, #fbf7ee 30%, #f6efe0)" }}>
                <Lines seed={i} />
              </Face>
              <Face back className="rounded-l-[3px]" style={{ background: "linear-gradient(270deg, #e9dfc8, #f9f4e9 30%, #f4ecdc)" }}>
                <Lines seed={i + 3} />
              </Face>
            </motion.div>
          ))}

          {/* the cover swings open on its spine */}
          <motion.div
            className="absolute inset-0 origin-left"
            style={{ transformStyle: "preserve-3d" }}
            initial={{ rotateY: 0 }}
            animate={{ rotateY: [0, 0, -180] }}
            transition={{ duration: TOTAL, times: [0, t(LIFT + 0.05), t(LIFT + OPEN)], ease: "easeInOut" }}
          >
            <Face className="rounded-[6px] shadow-[0_24px_60px_-20px_rgba(0,0,0,.7)]">
              <CoverFace book={book} size={o.size === "sm" ? "md" : o.size} />
            </Face>
            <Face back className="overflow-hidden rounded-[6px]" style={{ background: tone.cloth }}>
              {/* marbled endpaper inside the cover */}
              <span
                className="absolute inset-[4%] rounded-[3px]"
                style={{
                  background: `radial-gradient(120% 80% at 20% 10%, ${tone.gilt}55, transparent 55%), radial-gradient(90% 70% at 85% 80%, ${tone.gilt}40, transparent 60%), repeating-radial-gradient(circle at 30% 40%, ${tone.cloth} 0 6px, color-mix(in oklab, ${tone.cloth} 88%, ${tone.gilt}) 6px 7px)`,
                  boxShadow: `inset 0 0 0 1px ${tone.gilt}55`,
                }}
              />
            </Face>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}

function Face({ children, back, className = "", style }: { children?: ReactNode; back?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`absolute inset-0 ${className}`}
      style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: back ? "rotateY(180deg)" : undefined, ...style }}
    >
      {children}
    </div>
  );
}

function TitlePage({ book, gilt, cloth }: { book: BookMeta; gilt: string; cloth: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-[12%] text-center" style={{ color: "#3a2a1a" }}>
      <span className="pointer-events-none absolute inset-0 opacity-50 mix-blend-multiply" style={{ backgroundImage: "url(/textures/paper.svg)" }} />
      <span className="pointer-events-none absolute inset-y-0 left-0 w-[14%] bg-gradient-to-r from-black/15 to-transparent" />
      <span className="relative text-[0.55rem] uppercase tracking-[0.32em] opacity-60">The book of</span>
      <span className="relative mt-3" style={{ color: cloth }}>
        <BookEmblem motif={book.motif} className="h-7 w-7" />
      </span>
      <span className="relative mt-2 font-display text-[1.9rem] font-semibold leading-none" style={{ color: cloth }}>{book.name}</span>
      <span className="relative mt-3 h-px w-12" style={{ background: gilt }} />
      <span className="relative mt-3 font-display text-sm italic opacity-70">{book.chapters} {book.chapters === 1 ? "chapter" : "chapters"}</span>
    </div>
  );
}

/** Faint lines of type on a riffling leaf. */
function Lines({ seed }: { seed: number }) {
  const rows = 14;
  return (
    <div className="absolute inset-[12%] flex flex-col justify-between">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="block h-[2px] rounded-full bg-[#3a2a1a]/15" style={{ width: `${i === rows - 1 ? 45 : 82 + ((i * 7 + seed * 13) % 18)}%` }} />
      ))}
    </div>
  );
}
