"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";

export function Hero({ art, verse, reference, href, abbreviation }: { art: ReactNode; verse: string; reference: string; href: string; abbreviation: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "18%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.04, reduce ? 1.04 : 1.14]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  return (
    <section ref={ref} className="relative isolate -mt-16 flex min-h-[100svh] items-end overflow-hidden md:-mt-[72px]">
      <motion.div style={{ y, scale }} className="absolute inset-0 -z-10 origin-bottom">
        <div className="h-full w-full [&>svg]:h-full [&>svg]:w-full">{art}</div>
      </motion.div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0d0a08]/85 via-[#0d0a08]/25 to-[#0d0a08]/10" />
      {/* light motes */}
      {!reduce && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} className="absolute h-1 w-1 rounded-full bg-[#ffe9b8] blur-[1px]"
              style={{ left: `${(i * 53) % 100}%`, top: `${40 + ((i * 37) % 55)}%`, animation: `drift ${9 + (i % 6)}s linear ${i * 0.7}s infinite`, ["--dx" as string]: `${(i % 2 ? 1 : -1) * (10 + i * 2)}px` }} />
          ))}
        </div>
      )}

      <motion.div style={{ opacity: fade }} className="mx-auto w-full max-w-7xl px-5 pb-20 pt-40 md:px-8 md:pb-28">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.2 }} className="mb-6 text-[0.7rem] uppercase tracking-[0.35em] text-[#f3e3c3]/80">
          Not just reading the Bible · Experiencing every chapter
        </motion.p>
        <motion.blockquote initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.3, delay: 0.35, ease: [0.22, 1, 0.36, 1] }} className="max-w-4xl">
          <p className="display text-balance text-[2.6rem] italic leading-[1.05] text-[#fbf3e2] sm:text-6xl md:text-7xl">{verse}</p>
          <footer className="mt-6 flex items-center gap-3 text-sm tracking-wide text-[#f3e3c3]/85">
            <span className="h-px w-10 bg-[#f3e3c3]/50" />
            <Link href={href} className="hover:text-white">{reference}</Link>
            <span className="rounded-full border border-[#f3e3c3]/30 px-2 py-0.5 text-[0.65rem] tracking-[0.15em]">{abbreviation}</span>
          </footer>
        </motion.blockquote>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.8 }} className="mt-12 flex flex-wrap gap-3">
          <Link href="/bible" className="group inline-flex items-center gap-3 rounded-full bg-[#fbf3e2] px-7 py-3.5 text-[0.95rem] font-medium text-[#2b2219] transition hover:bg-white">
            Read the Bible <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
          <Link href="/explore" className="inline-flex items-center gap-3 rounded-full border border-[#fbf3e2]/40 px-7 py-3.5 text-[0.95rem] text-[#fbf3e2] backdrop-blur-sm transition hover:bg-white/10">
            Explore Scripture
          </Link>
        </motion.div>
      </motion.div>
      <div aria-hidden className="absolute bottom-6 left-1/2 hidden h-10 w-px -translate-x-1/2 overflow-hidden bg-white/20 md:block">
        <motion.span className="block h-4 w-px bg-white" animate={{ y: [-16, 40] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }} />
      </div>
    </section>
  );
}
