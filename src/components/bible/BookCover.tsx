import Link from "next/link";
import type { BookMeta, Section } from "@/lib/bible/books";
import { BookEmblem } from "./BookEmblem";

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

export function BookCover({ book, size = "md", progress }: { book: BookMeta; size?: "sm" | "md" | "lg"; progress?: number }) {
  const t = SECTION_TONES[book.section];
  const name = book.name;
  const long = name.length > 11;
  return (
    <Link
      href={`/bible/${book.slug}`}
      className="sheen group relative block aspect-[3/4] overflow-hidden rounded-[6px] shadow-[0_1px_0_rgba(255,255,255,.08)_inset,0_18px_40px_-22px_rgba(0,0,0,.55)] transition duration-500 [transition-timing-function:var(--ease-soft)] hover:-translate-y-1.5 hover:shadow-[0_1px_0_rgba(255,255,255,.08)_inset,0_30px_60px_-24px_rgba(0,0,0,.6)]"
      style={{ background: t.cloth, color: t.ink }}
      aria-label={`${book.name}, ${book.chapters} chapter${book.chapters > 1 ? "s" : ""}`}
    >
      {/* cloth grain + spine shadow */}
      <span className="pointer-events-none absolute inset-0 opacity-40 mix-blend-overlay" style={{ backgroundImage: "url(/textures/paper.svg)" }} />
      <span className="pointer-events-none absolute inset-y-0 left-0 w-[9%] bg-gradient-to-r from-black/35 to-transparent" />
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/25" />
      {/* gilt frame */}
      <span className="pointer-events-none absolute inset-[7%] rounded-[3px] border" style={{ borderColor: `${t.gilt}66` }} />
      <span className="pointer-events-none absolute inset-[9%] rounded-[2px] border" style={{ borderColor: `${t.gilt}33` }} />

      <span className="relative flex h-full flex-col items-center justify-between px-[14%] py-[16%] text-center">
        <span className={`text-[0.55rem] uppercase tracking-[0.3em] ${size === "sm" ? "invisible" : ""}`} style={{ color: t.gilt }}>
          {book.testament === "OT" ? "Old Testament" : "New Testament"}
        </span>
        <span className="flex flex-col items-center gap-3">
          <span style={{ color: t.gilt }} className="transition duration-700 group-hover:scale-110">
            <BookEmblem motif={book.motif} className={size === "sm" ? "h-5 w-5" : "h-7 w-7"} />
          </span>
          <span className={`font-display font-semibold leading-[0.95] ${size === "lg" ? "text-4xl" : long ? "text-[1.15rem] sm:text-xl" : "text-2xl sm:text-[1.7rem]"}`}>{name}</span>
        </span>
        <span className="text-[0.6rem] tracking-[0.18em] opacity-70">
          {book.chapters} {book.chapters === 1 ? "CHAPTER" : "CHAPTERS"}
        </span>
      </span>
      {/* sheen */}
      <span className="pointer-events-none absolute -inset-y-10 -left-1/2 w-1/3 rotate-12 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-all duration-[1200ms] group-hover:left-[120%] group-hover:opacity-100" />
      {progress !== undefined && progress > 0 && (
        <span className="absolute inset-x-[7%] bottom-[5%] h-[3px] overflow-hidden rounded-full bg-white/15">
          <span className="block h-full rounded-full" style={{ width: `${Math.round(progress * 100)}%`, background: t.gilt }} />
        </span>
      )}
    </Link>
  );
}
