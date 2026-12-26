"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { BOOKS, SECTIONS, type BookMeta, type Testament } from "@/lib/bible/books";
import { useLibrary } from "@/lib/library/store";
import { Segments } from "./ui";

const TESTAMENTS = [["OT", "Old Testament"], ["NT", "New Testament"]] as const;

/** All 66 books on about one screen, by testament and kind. A tap opens the book's page. */
export function BookGrid({ start = "OT" }: { start?: Testament }) {
  const [t, setT] = useState<Testament>(start);
  return (
    <div>
      <Segments label="Testament" value={t} options={TESTAMENTS} onChange={setT} />
      {SECTIONS.filter((s) => BOOKS.some((b) => b.section === s && b.testament === t)).map((s) => (
        <section key={s} className="mt-5">
          <h2 className="mb-2 px-1 text-[0.82rem] font-medium text-muted">{s}</h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {BOOKS.filter((b) => b.section === s && b.testament === t).map((b) => (
              <Link key={b.id} href={`/bible/${b.slug}`} className="app-press app-card flex min-h-12 items-center justify-center rounded-xl px-1.5 text-center text-[0.86rem] leading-tight text-ink">{b.name}</Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** The chapters of a book as numbers; the ones already read are tinted. */
export function ChapterNumbers({ book, current, replace, onPick, narrow }: { book: BookMeta; current?: number; replace?: boolean; onPick?: () => void; narrow?: boolean }) {
  const completed = useLibrary((s) => s.completed);
  return (
    <ol className={`grid gap-2 ${narrow ? "grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))]" : "grid-cols-5 sm:grid-cols-8"}`}>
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

/**
 * Go to another chapter from inside a chapter: every book on the left, the chapters of the chosen one on the
 * right. It takes the place of the one on screen, so Back still leaves the reader.
 */
export function BookPicker({ open, onClose, book, chapter }: { open: boolean; onClose: () => void; book: BookMeta; chapter: number }) {
  const [picked, setPicked] = useState(book);
  const close = () => { onClose(); window.setTimeout(() => setPicked(book), 300); };
  return (
    <Sheet open={open} onClose={close} title={picked.name}>
      <div className="flex h-[min(62dvh,36rem)] gap-3">
        <BookList picked={picked} onPick={setPicked} />
        {/* the key starts the chapters of another book from the top */}
        <div key={picked.id} className="no-scrollbar min-w-0 flex-1 overflow-y-auto overscroll-contain p-px pb-2">
          <ChapterNumbers book={picked} current={picked.id === book.id ? chapter : undefined} replace narrow onPick={close} />
        </div>
      </div>
    </Sheet>
  );
}

function BookList({ picked, onPick }: { picked: BookMeta; onPick: (b: BookMeta) => void }) {
  const box = useRef<HTMLDivElement>(null);
  // Opens with the book being read in the middle, its neighbours around it.
  useLayoutEffect(() => {
    const el = box.current;
    const on = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (el && on) el.scrollTop = on.offsetTop - (el.clientHeight - on.offsetHeight) / 2;
  }, []);
  return (
    <div ref={box} role="group" aria-label="Books" className="no-scrollbar relative -ml-2 w-[8.75rem] shrink-0 overflow-y-auto overscroll-contain border-r border-line pb-2 pr-2">
      {TESTAMENTS.map(([t, name]) => (
        <section key={t}>
          <h3 className="sticky top-0 z-10 bg-raised px-3 py-2 text-[0.75rem] font-medium text-muted">{name}</h3>
          {BOOKS.filter((b) => b.testament === t).map((b) => (
            <button key={b.id} type="button" aria-pressed={b.id === picked.id} onClick={() => onPick(b)}
              className={`app-press flex min-h-11 w-full items-center rounded-xl px-3 text-left text-[0.92rem] leading-tight ${b.id === picked.id ? "bg-accent font-semibold text-accent-ink" : "text-ink"}`}>
              {b.name}
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}
