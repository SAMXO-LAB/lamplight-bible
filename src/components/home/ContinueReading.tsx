"use client";

import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { BOOK_BY_ID, chapterLabel } from "@/lib/bible/books";
import { useLibrary } from "@/lib/library/store";

function ago(at: number) {
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

export function ContinueReading() {
  const history = useLibrary((s) => s.history);
  const recent = history.slice(0, 4);
  if (!recent.length) {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { href: "/bible/genesis/1", t: "Begin at the beginning", s: "Genesis 1 · Creation" },
          { href: "/bible/john/1", t: "Meet Jesus", s: "John 1 · The Word became flesh" },
          { href: "/bible/psalms/23", t: "Find rest", s: "Psalm 23 · The Lord is my shepherd" },
        ].map((x) => (
          <Link key={x.href} href={x.href} className="group rounded-2xl border border-line bg-surface/60 p-6 transition hover:border-ink/20 hover:bg-surface">
            <BookOpen className="h-5 w-5 text-accent" strokeWidth={1.4} />
            <p className="mt-6 font-display text-2xl text-ink">{x.t}</p>
            <p className="mt-1 text-sm text-muted">{x.s}</p>
          </Link>
        ))}
      </div>
    );
  }
  const [first, ...rest] = recent;
  const fb = BOOK_BY_ID.get(first.bookId);
  return (
    <div className="grid gap-4 md:grid-cols-[1.5fr_1fr]">
      {fb && (
        <Link href={`/bible/${fb.slug}/${first.chapter}`} className="group relative overflow-hidden rounded-3xl bg-ink p-8 text-bg md:p-10">
          <p className="text-[0.7rem] uppercase tracking-[0.3em] opacity-60">Pick up where you left off · {ago(first.at)}</p>
          <p className="mt-10 font-display text-5xl md:text-6xl">{chapterLabel(fb, first.chapter)}</p>
          <p className="mt-3 max-w-md font-serif text-lg opacity-75">{fb.intro.split(". ")[0]}.</p>
          <span className="mt-8 inline-flex items-center gap-2 text-sm">Continue reading <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
        </Link>
      )}
      <ul className="grid gap-3">
        {rest.map((h) => {
          const b = BOOK_BY_ID.get(h.bookId);
          if (!b) return null;
          return (
            <li key={`${h.bookId}.${h.chapter}`}>
              <Link href={`/bible/${b.slug}/${h.chapter}`} className="flex items-center justify-between rounded-2xl border border-line px-6 py-5 transition hover:bg-surface">
                <span>
                  <span className="block font-display text-2xl text-ink">{chapterLabel(b, h.chapter)}</span>
                  <span className="text-xs text-muted">{ago(h.at)}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            </li>
          );
        })}
        {!rest.length && (
          <li className="rounded-2xl border border-dashed border-line px-6 py-5 text-sm text-muted">Your recently opened chapters will gather here.</li>
        )}
      </ul>
    </div>
  );
}
