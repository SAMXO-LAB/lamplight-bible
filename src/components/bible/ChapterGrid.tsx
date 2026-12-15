"use client";

import Link from "next/link";
import { useLibrary } from "@/lib/library/store";

export function ChapterGrid({ bookId, slug, chapters }: { bookId: string; slug: string; chapters: { n: number; title: string | null }[] }) {
  const completed = useLibrary((s) => s.completed);
  const titled = chapters.some((c) => c.title);
  return (
    <ol className={`grid gap-2 ${titled ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" : "grid-cols-5 sm:grid-cols-8 lg:grid-cols-12"}`}>
      {chapters.map((c) => {
        const done = Boolean(completed[`${bookId}.${c.n}`]);
        return (
          <li key={c.n}>
            <Link
              href={`/bible/${slug}/${c.n}`}
              className={`group relative flex h-full items-center gap-3 rounded-xl border px-3 py-3 transition hover:-translate-y-0.5 hover:border-ink/25 hover:bg-surface ${done ? "border-accent/40 bg-accent/[0.06]" : "border-line"}`}
              aria-label={`Chapter ${c.n}${c.title ? `: ${c.title}` : ""}${done ? " (read)" : ""}`}
            >
              <span className={`font-display text-2xl tabular-nums ${done ? "text-accent" : "text-ink"} ${titled ? "w-9 shrink-0 text-center" : "mx-auto"}`}>{c.n}</span>
              {titled && <span className={`text-sm leading-snug ${c.title ? "text-ink/80" : "text-faint"}`}>{c.title ?? "Guide in preparation"}</span>}
              {done && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
