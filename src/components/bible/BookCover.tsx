"use client";

import Link from "next/link";
import type { BookMeta, Section } from "@/lib/bible/books";
import { BookEmblem } from "./BookEmblem";
import { useBookOpener } from "./BookOpener";

/** Cloth-bound cover palettes per canonical section. */
export const SECTION_TONES: Record<Section, { cloth: string; gilt: string; ink: string }> = {
  Law: { cloth: "#5b2a1e", gilt: "#d9b56f", ink: "#f4e6cc" },
  History: { cloth: "#2f3e2c", gilt: "#cdb27a", ink: "#ede4cf" },
  "Wisdom & Poetry": { cloth: "#283a52", gilt: "#d8bd7d", ink: "#ece4d2" },
  "Major Prophets": { cloth: "#4a2236", gilt: "#d6b06e", ink: "#f2e4d4" },
  "Minor Prophets": { cloth: "#3f3326", gilt: "#cfae72", ink: "#efe4d0" },
  Gospels: { cloth: "#6b1f24", gilt: "#e2c27f", ink: "#f8eada" },
  Acts: { cloth: "#1f3d44", gilt: "#d4b679", ink: "#e9e5d6" },
  "Pauline Epistles": { cloth: "#2c2a3f", gilt: "#d2b47a", ink: "#ece6d8" },
  "General Epistles": { cloth: "#34402e", gilt: "#cbb07b", ink: "#ece6d2" },
  Prophecy: { cloth: "#151b3a", gilt: "#e0c27a", ink: "#efe8d6" },
};

export type CoverSize = "sm" | "md" | "lg";

/** The cloth cover itself, with no link: shared by the shelf and the opening-book animation. */
export function CoverFace({ book, size = "md" }: { book: BookMeta; size?: CoverSize }) {
  const t = SECTION_TONES[book.section];
  const len = book.name.length;
  // Small covers on a phone are about 110px wide, so long names step down to stay inside the frame.
  const nameSize =
    size === "lg" ? "text-4xl"
    : len > 9 ? "text-[0.8rem] min-[350px]:text-[0.92rem] min-[400px]:text-[1.02rem] sm:text-xl"
    : len > 6 ? "text-[1.12rem] min-[400px]:text-[1.25rem] sm:text-[1.55rem]"
    : "text-[1.4rem] min-[400px]:text-2xl sm:text-[1.7rem]";
  return (
    <span className="absolute inset-0 block overflow-hidden rounded-[6px]" style={{ background: t.cloth, color: t.ink }}>
      {/* cloth grain + spine shadow */}
      <span className="pointer-events-none absolute inset-0 opacity-40 mix-blend-overlay" style={{ backgroundImage: "url(/textures/paper.svg)" }} />
      <span className="pointer-events-none absolute inset-y-0 left-0 w-[9%] bg-gradient-to-r from-black/35 to-transparent" />
      <span className="pointer-events-none absolute inset-y-0 left-[9%] w-px bg-white/10" />
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/25" />
      {/* gilt frame */}
      <span className="pointer-events-none absolute inset-[7%] rounded-[3px] border" style={{ borderColor: `${t.gilt}66` }} />
      <span className="pointer-events-none absolute inset-[9%] rounded-[2px] border" style={{ borderColor: `${t.gilt}33` }} />

      <span className="relative flex h-full flex-col items-center justify-between px-[10%] py-[16%] text-center sm:px-[14%]">
        <span className={`text-[0.55rem] uppercase tracking-[0.3em] ${size === "sm" ? "invisible" : ""}`} style={{ color: t.gilt }}>
          {book.testament === "OT" ? "Old Testament" : "New Testament"}
        </span>
        <span className="flex flex-col items-center gap-3">
          <span style={{ color: t.gilt }} className="transition duration-700 group-hover:scale-110">
            <BookEmblem motif={book.motif} className={size === "sm" ? "h-5 w-5" : "h-7 w-7"} />
          </span>
          <span className={`max-w-full font-display font-semibold leading-[0.95] ${book.name.includes(" ") ? "" : "whitespace-nowrap"} ${nameSize}`}>{book.name}</span>
        </span>
        <span className="text-[0.6rem] tracking-[0.18em] opacity-70">
          {book.chapters} {book.chapters === 1 ? "CHAPTER" : "CHAPTERS"}
        </span>
      </span>
    </span>
  );
}

export function BookCover({ book, size = "md", progress, href }: { book: BookMeta; size?: CoverSize; progress?: number; /** Where opening the book leads. Defaults to the book's page. */ href?: string }) {
  const t = SECTION_TONES[book.section];
  const open = useBookOpener();
  const to = href ?? `/bible/${book.slug}`;
  return (
    <Link
      href={to}
      onClick={(e) => open(e, { book, href: to, size })}
      className="sheen group relative block aspect-[3/4] overflow-hidden rounded-[6px] shadow-[0_1px_0_rgba(255,255,255,.08)_inset,0_18px_40px_-22px_rgba(0,0,0,.55)] transition duration-500 [transition-timing-function:var(--ease-soft)] [-webkit-tap-highlight-color:transparent] hover:-translate-y-1.5 hover:shadow-[0_1px_0_rgba(255,255,255,.08)_inset,0_30px_60px_-24px_rgba(0,0,0,.6)] active:scale-[0.97]"
      aria-label={`${book.name}, ${book.chapters} chapter${book.chapters > 1 ? "s" : ""}`}
    >
      <span className="absolute inset-0 overflow-hidden rounded-[6px]">
        <CoverFace book={book} size={size} />
        {/* sheen */}
        <span className="pointer-events-none absolute -inset-y-10 -left-1/2 w-1/3 rotate-12 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-all duration-[1200ms] group-hover:left-[120%] group-hover:opacity-100" />
        {progress !== undefined && progress > 0 && (
          <span className="absolute inset-x-[7%] bottom-[5%] h-[3px] overflow-hidden rounded-full bg-white/15">
            <span className="block h-full rounded-full" style={{ width: `${Math.round(progress * 100)}%`, background: t.gilt }} />
          </span>
        )}
      </span>
    </Link>
  );
}
