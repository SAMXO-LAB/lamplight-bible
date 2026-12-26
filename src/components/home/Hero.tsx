"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowRight, Download } from "lucide-react";
import { useInstallMode } from "@/components/pwa/install";

const word: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.25 + i * 0.07, duration: 0.9, ease: [0.22, 1, 0.36, 1] } }),
};

const LINE_1 = "Walk through the Bible,".split(" ");
const LINE_2 = "one picture at a time.".split(" ");

/** The opening view: one picture, one headline, one sentence, one main button and the Android app. */
export function Hero({ art }: { art: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const iphone = useInstallMode() === "ios"; // the Android app is no use there
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "16%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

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

  return (
    <section ref={ref} className="home-hero relative isolate -mt-16 flex min-h-[100svh] items-center overflow-hidden bg-(--hero-bg) max-sm:items-end md:-mt-[72px]">
      <motion.div style={{ y }} className="absolute inset-0 -z-10 origin-bottom">
        {art}
      </motion.div>
      <div className="hero-veil absolute inset-0 -z-10" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/4 bg-gradient-to-t from-bg to-transparent" />

      <motion.div style={{ opacity: fade }} className="mx-auto w-full max-w-7xl px-5 pb-32 pt-28 sm:pb-24 md:px-8">
        <h1 className="display text-balance text-[2.9rem] leading-[1.02] max-[389px]:text-[2.6rem] text-(--hero-ink) sm:text-6xl md:text-7xl">
          <span className="block">
            {LINE_1.map((w, i) => <motion.span key={i} custom={i} variants={word} initial={reduce ? false : "hidden"} animate="show" className="mr-[0.22em] inline-block">{w}</motion.span>)}
          </span>
          <span className="block italic">
            {LINE_2.map((w, i) => <motion.span key={i} custom={i + LINE_1.length} variants={word} initial={reduce ? false : "hidden"} animate="show" className="text-gold-shine mr-[0.22em] inline-block pb-2">{w}</motion.span>)}
          </span>
        </h1>
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 1 }} className="mt-6 max-w-lg text-pretty font-serif text-lg leading-relaxed text-(--hero-soft) md:text-xl">
          All 66 books, free to read, with a picture story for every chapter.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 1.15 }} className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-3">
          <Link href="/bible" className="hero-cta group inline-flex items-center gap-3 rounded-full px-7 py-3.5 text-[0.95rem] font-semibold max-[389px]:px-5 transition hover:brightness-105">
            Start reading <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
          {!iphone && (
            // a file, not a page: next/link would try to open it
            <a href="/app/android" aria-label="Download the Android app" className="hero-get inline-flex items-center gap-2.5 rounded-full px-6 py-3.5 text-[0.95rem] font-semibold max-[389px]:px-4 transition">
              <Download className="h-[17px] w-[17px]" strokeWidth={2} aria-hidden /> Android app
            </a>
          )}
          <Link href="/stories" className="py-3 sm:ml-5 text-[0.95rem] text-(--hero-soft) underline-offset-[6px] transition hover:text-(--hero-ink) hover:underline">
            Browse Bible stories
          </Link>
        </motion.div>
      </motion.div>
    </section>
  );
}
