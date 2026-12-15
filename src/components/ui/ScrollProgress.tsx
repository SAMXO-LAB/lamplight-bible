"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { usePathname } from "next/navigation";

/** A thin gold reading-progress line along the top of long pages. */
export function ScrollProgress() {
  const pathname = usePathname();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  if (pathname === "/" || pathname.startsWith("/focus")) return null;
  return (
    <motion.div aria-hidden data-chrome style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-[#b98a35] via-[#f3d38a] to-[#d99b45] shadow-[0_0_12px_rgba(243,211,138,.6)]" />
  );
}
