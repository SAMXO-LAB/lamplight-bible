"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { BOOKS, SECTIONS, type BookMeta, type Testament } from "@/lib/bible/books";
import { useLibrary } from "@/lib/library/store";
import { Segments } from "./ui";

const TESTAMENTS = [["OT", "Old Testament"], ["NT", "New Testament"]] as const;

/** All 66 books on about one screen, by testament and kind. A tap opens the book's page, or calls onPick. */
export function BookGrid({ start = "OT", current, onPick }: { start?: Testament; current?: string; onPick?: (b: BookMeta) => void }) {
  const [t, setT] = useState<Testament>(start);
  return (
    <div>
      <Segments label="Testament" value={t} options={TESTAMENTS} onChange={setT} />
      {SECTIONS.filter((s) => BOOKS.some((b) => b.section === s && b.testament === t)).map((s) => (
        <section key={s} className="mt-5">
          <h2 className="mb-2 px-1 text-[0.82rem] font-medium text-muted">{s}</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {BOOKS.filter((b) => b.section === s && b.testament === t).map((b) => {
              const cls = `app-press flex min-h-12 items-center justify-center rounded-xl px-1.5 text-center text-[0.86rem] leading-tight ${b.id === current ? "bg-accent font-semibold text-accent-ink" : "app-card text-ink"}`;
              return onPick
                ? <button key={b.id} type="button" onClick={() => onPick(b)} className={cls}>{b.name}</button>
                : <Link key={b.id} href={`/bible/${b.slug}`} className={cls}>{b.name}</Link>;
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** The chapters of a book as numbers; the ones already read are tinted. */
export function ChapterNumbers({ book, current, replace, onPick }: { book: BookMeta; current?: number; replace?: boolean; onPick?: () => void }) {
  const completed = useLibrary((s) => s.completed);
  return (
    <ol className="grid grid-cols-5 gap-2 sm:grid-cols-8">
      {Array.from({ length: book.chapters }, (_, i) => {
        const n = i + 1;
        const read = Boolean(completed[`${book.id}.${n}`]);
        return (
          <li key={n}>
            <Link href={`/bible/${book.slug}/${n}`} replace={replace} onClick={onPick} aria-label={`Chapter ${n}${read ? ", read" : ""}`} aria-current={n === current ? "page" : undefined}
              className={`app-press grid h-12 place-items-center rounded-xl text-[1rem] font-medium tabular-nums ${n === current ? "bg-accent text-accent-ink" : read ? "bg-accent/20 text-accent" : "app-card text-ink"}`}>
              {n}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** Go to another chapter from inside a chapter. It takes the place of the one on screen, so Back still leaves the reader. */
export function BookPicker({ open, onClose, book, chapter }: { open: boolean; onClose: () => void; book: BookMeta; chapter: number }) {
  const [picked, setPicked] = useState<BookMeta | null>(book);
  const close = () => { onClose(); window.setTimeout(() => setPicked(book), 300); };
  return (
    <Sheet open={open} onClose={close} title={picked?.name ?? "Choose a book"}>
      <div className="pb-2 pt-0.5">
        {picked ? (
          <>
            <button type="button" onClick={() => setPicked(null)} className="app-press mb-4 flex min-h-10 items-center gap-2 text-[0.95rem] font-medium text-accent"><ArrowLeft className="h-4 w-4" aria-hidden /> All books</button>
            <ChapterNumbers book={picked} current={picked.id === book.id ? chapter : undefined} replace onPick={close} />
          </>
        ) : <BookGrid start={book.testament} current={book.id} onPick={setPicked} />}
      </div>
    </Sheet>
  );
}
