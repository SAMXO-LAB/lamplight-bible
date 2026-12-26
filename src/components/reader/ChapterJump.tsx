"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BOOKS, adjacentChapter, type BookMeta } from "@/lib/bible/books";

/** Book and chapter selectors, plus ← / → keyboard navigation between chapters. */
export function ChapterJump({ book, chapter }: { book: BookMeta; chapter: number }) {
  const router = useRouter();
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as Partial<HTMLElement>)?.closest?.("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!dir) return;
      const t = adjacentChapter(book, chapter, dir as 1 | -1);
      if (t) router.push(`/bible/${t.book.slug}/${t.chapter}`);
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [book, chapter, router]);

  const sel = "appearance-none rounded-full border border-line bg-transparent py-2 pl-4 pr-8 text-sm text-ink focus:border-ink/40 focus:outline-none";
  return (
    <div className="mt-8 flex flex-wrap items-center gap-2 text-sm text-muted">
      <label className="relative">
        <span className="sr-only">Book</span>
        <select className={sel} value={book.slug} onChange={(e) => router.push(`/bible/${e.target.value}/1`)}>
          {BOOKS.map((b) => <option key={b.id} value={b.slug}>{b.name}</option>)}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs">▾</span>
      </label>
      <label className="relative">
        <span className="sr-only">Chapter</span>
        <select className={sel} value={chapter} onChange={(e) => router.push(`/bible/${book.slug}/${e.target.value}`)}>
          {Array.from({ length: book.chapters }, (_, i) => <option key={i} value={i + 1}>Chapter {i + 1}</option>)}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs">▾</span>
      </label>
      <span className="hidden text-xs text-faint md:inline">Use ← → to turn the page</span>
    </div>
  );
}
