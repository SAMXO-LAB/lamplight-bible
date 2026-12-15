"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowRight, Sparkles, UserRound } from "lucide-react";

export interface GalleryFrame {
  href: string;
  label: string;
  caption: string;
  /** A still picture-story frame served as an SVG image. */
  src: string;
}

const word: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.25 + i * 0.07, duration: 0.9, ease: [0.22, 1, 0.36, 1] } }),
};

/** Where each frame hangs on the gallery wall (desktop). */
const HANG = [
  { top: "2%", left: "24%", w: "56%", rot: -3, z: 3, delay: 0.5 },
  { top: "6%", left: "-4%", w: "34%", rot: -8, z: 1, delay: 0.7 },
  { top: "46%", left: "52%", w: "46%", rot: 5, z: 4, delay: 0.85 },
  { top: "58%", left: "12%", w: "42%", rot: -2, z: 2, delay: 1 },
];

function Frame({ f, className = "", eager = false }: { f: GalleryFrame; className?: string; eager?: boolean }) {
  return (
    <Link href={f.href} className={`group block ${className}`} aria-label={`${f.label}: ${f.caption}`}>
      <div className="rounded-[14px] bg-gradient-to-br from-[#fbe7b0] via-[#c9953f] to-[#7d5018] p-[3px] shadow-[0_30px_60px_-20px_rgba(0,0,0,.75),0_0_0_1px_rgba(255,236,190,.2)] transition duration-500 group-hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,.8),0_0_40px_rgba(255,200,120,.35)]">
        <div className="overflow-hidden rounded-[11px] bg-[#120c1c] p-[5px]">
          <div className="aspect-video overflow-hidden rounded-[7px] bg-[#1d1530]">
            {/* eslint-disable-next-line @next/next/no-img-element -- an SVG drawn by this site, already sized */}
            <img src={f.src} alt={f.caption} width={1200} height={675} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          </div>
        </div>
      </div>
      <p className="mx-auto mt-2 w-fit rounded-full bg-black/45 px-3 py-1 text-[0.68rem] tracking-[0.14em] text-[#f6e6c4] uppercase backdrop-blur-md">{f.label}</p>
    </Link>
  );
}

export function Hero({ art, verse, reference, href, abbreviation, gallery, chapters, scenes, christmas = false }: {
  art: ReactNode; verse: string; reference: string; href: string; abbreviation: string;
  gallery: GalleryFrame[]; chapters: number; scenes: number; christmas?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "16%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.06, reduce ? 1.06 : 1.16]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const wallY = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "-12%"]);

  // Mouse parallax: moves each [data-depth] layer directly, once per frame at most.
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || !window.matchMedia("(pointer: fine)").matches) return;
    el.querySelector(".hero-wallpaper")?.setAttribute("data-parallax", "");
    const layers = [...el.querySelectorAll<HTMLElement>("[data-depth]")].map((node) => ({ node, d: Number(node.dataset.depth) || 0 }));
    let raf = 0, mx = 0, my = 0;
    const apply = () => {
      raf = 0;
      for (const { node, d } of layers) node.style.transform = `translate3d(${(-mx * d).toFixed(1)}px, ${(-my * d * 0.5).toFixed(1)}px, 0)`;
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width) * 2 - 1;
      my = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    return () => { el.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, [reduce]);

  const line1 = "Walk through the Bible,".split(" ");
  const line2 = "one picture at a time.".split(" ");

  return (
    <section ref={ref} className="relative isolate -mt-16 flex min-h-[100svh] items-center overflow-hidden bg-[#070c1c] md:-mt-[72px]">
      <motion.div style={{ y, scale }} className="absolute inset-0 -z-10 origin-bottom">
        {art}
      </motion.div>
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_60%,rgba(5,9,22,.7),transparent_60%)]" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-bg via-[#070c1c]/60 to-transparent" />
      {!reduce && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {Array.from({ length: 22 }).map((_, i) => (
            <span key={i} className="absolute h-1 w-1 rounded-full bg-[#ffe9b8] blur-[1px]"
              style={{ left: `${(i * 53) % 100}%`, top: `${40 + ((i * 37) % 55)}%`, animation: `drift ${9 + (i % 6)}s linear ${i * 0.7}s infinite`, ["--dx" as string]: `${(i % 2 ? 1 : -1) * (10 + i * 2)}px` }} />
          ))}
        </div>
      )}

      <motion.div style={{ opacity: fade }} className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-20 pt-32 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.1 }}
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#f3d79a]/30 bg-white/[0.06] px-4 py-1.5 text-[0.72rem] tracking-[0.18em] text-[#f6e3b8] uppercase backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#ffd47e]" strokeWidth={1.8} />
            {christmas ? "Merry Christmas · " : ""}{chapters.toLocaleString("en")} chapters · {scenes.toLocaleString("en")} animated scenes
          </motion.p>
          <h1 className="display text-balance text-[2.9rem] leading-[1.02] text-[#fbf3e2] sm:text-6xl md:text-7xl">
            <span className="block">
              {line1.map((w, i) => <motion.span key={i} custom={i} variants={word} initial={reduce ? false : "hidden"} animate="show" className="mr-[0.22em] inline-block">{w}</motion.span>)}
            </span>
            <span className="block italic">
              {line2.map((w, i) => <motion.span key={i} custom={i + line1.length} variants={word} initial={reduce ? false : "hidden"} animate="show" className="text-gold-shine mr-[0.22em] inline-block pb-2">{w}</motion.span>)}
            </span>
          </h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 1 }} className="mt-6 max-w-xl font-serif text-lg leading-relaxed text-[#f3e6cf]/85 md:text-xl">
            Read all 66 books free, with no account needed, and watch every chapter come alive as an animated picture story.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 1.15 }} className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/bible" className={`btn-shine group inline-flex items-center gap-3 rounded-full px-7 py-3.5 text-[0.95rem] font-semibold shadow-[0_10px_40px_-10px_rgba(240,180,90,.8)] transition hover:scale-[1.03] ${christmas ? "hero-cta-xmas" : ""} bg-gradient-to-r from-[#f7d68e] via-[#f0c06a] to-[#d99b45] text-[#2a1a08]`}>
              Start reading <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
            <Link href="/illustrations" className="inline-flex items-center gap-3 rounded-full border border-[#fbf3e2]/35 bg-white/[0.06] px-7 py-3.5 text-[0.95rem] text-[#fbf3e2] backdrop-blur-md transition hover:bg-white/15">
              Explore the gallery
            </Link>
            <Link href="/auth/sign-in" className="inline-flex items-center gap-2 px-2 py-3 text-sm text-[#f3e6cf]/80 underline-offset-4 transition hover:text-white hover:underline">
              <UserRound className="h-4 w-4" strokeWidth={1.6} /> Sign in to save your history
            </Link>
          </motion.div>
          <motion.figure initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 1.35 }} className="mt-10 max-w-xl border-l-2 border-[#f0c06a]/70 pl-5">
            <blockquote className="font-serif text-lg italic leading-relaxed text-[#fbf3e2]/90">“{verse}”</blockquote>
            <figcaption className="mt-2 flex items-center gap-3 text-sm text-[#f3e3c3]/75">
              <Link href={href} className="hover:text-white">{reference}</Link>
              <span className="rounded-full border border-[#f3e3c3]/30 px-2 py-0.5 text-[0.62rem] tracking-[0.15em]">{abbreviation}</span>
            </figcaption>
          </motion.figure>
        </div>

        {/* the gallery wall (desktop) */}
        <motion.div style={{ y: wallY }} className="relative hidden aspect-[1/0.92] w-full lg:block" aria-label="Picture stories from the gallery">
          {gallery.slice(0, HANG.length).map((f, i) => {
            const h = HANG[i];
            return (
              <motion.div key={f.href} className="absolute" style={{ top: h.top, left: h.left, width: h.w, zIndex: h.z }}
                initial={reduce ? false : { opacity: 0, y: 60, rotate: h.rot * 2, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, rotate: h.rot, scale: 1 }}
                whileHover={reduce ? undefined : { rotate: 0, scale: 1.06, zIndex: 10 }}
                transition={{ type: "spring", stiffness: 70, damping: 16, delay: h.delay }}>
                <div data-depth={-(8 + i * 5)} style={{ transition: "transform 1s cubic-bezier(.22,1,.36,1)", willChange: "transform" }}>
                  <div className={reduce ? "" : "frame-float"} style={{ animationDelay: `${-i * 1.6}s` }}>
                    <Frame f={f} eager />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </motion.div>

      <div aria-hidden className="absolute bottom-6 left-1/2 hidden h-10 w-px -translate-x-1/2 overflow-hidden bg-white/20 lg:block">
        <motion.span className="block h-4 w-px bg-white" animate={{ y: [-16, 40] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }} />
      </div>
    </section>
  );
}

/** A slowly moving strip of framed picture stories, for small screens. */
export function GalleryStrip({ gallery }: { gallery: GalleryFrame[] }) {
  const reduce = useReducedMotion();
  return (
    <div className={`relative -mt-10 pb-4 lg:hidden ${reduce ? "overflow-x-auto" : "overflow-hidden"}`} aria-label="Picture stories from the gallery">
      <div className="flex w-max" style={reduce ? undefined : { animation: "slow-pan 50s linear infinite" }}>
        <div className="flex gap-4 pl-4">{gallery.map((f) => <Frame key={f.href} f={f} className="w-60 shrink-0 sm:w-72" />)}</div>
        {!reduce && <div className="flex gap-4 pl-4 pr-0" aria-hidden inert>{gallery.map((f) => <Frame key={f.href} f={f} className="w-60 shrink-0 sm:w-72" />)}</div>}
      </div>
    </div>
  );
}
