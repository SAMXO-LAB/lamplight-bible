"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { BOOK_BY_ID, chapterLabel } from "@/lib/bible/books";
import { useLibrary } from "@/lib/library/store";
import { BookGrid } from "./BookPicker";

/** Phone app only: carry on, or pick a book. */
export function BibleScreen() {
  const last = useLibrary((s) => s.history[0]);
  const book = last && BOOK_BY_ID.get(last.bookId);
  return (
    <div className="app-page">
      {book && (
        <Link href={`/bible/${book.slug}/${last.chapter}`} className="app-press mb-4 mt-1 flex min-h-14 items-center justify-between rounded-2xl bg-accent px-5 text-accent-ink">
          <span className="font-semibold">Continue {chapterLabel(book, last.chapter)}</span>
          <ChevronRight className="h-5 w-5" aria-hidden />
        </Link>
      )}
      <BookGrid key={book?.testament} start={book?.testament} />
    </div>
  );
}
