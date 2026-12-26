"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DICTIONARY, type DictEntry } from "@/content/explore";
import { chapterLabel } from "@/lib/bible/books";
import { BOOK_BY_ID } from "@/lib/bible/books";

const KINDS: (DictEntry["kind"] | "All")[] = ["All", "Word", "Concept", "Person", "Place", "Object"];

export function DictionaryView() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const list = useMemo(
    () => DICTIONARY.filter((d) => (kind === "All" || d.kind === kind) && `${d.term} ${d.def}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.term.localeCompare(b.term)),
    [q, kind],
  );
  const letters = Array.from(new Set(list.map((d) => d.term[0].toUpperCase())));
  return (
    <div className="mt-10 app:mt-0">
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a word, place or idea" aria-label="Filter dictionary" className="flex-1 rounded-full border border-line bg-raised px-5 py-3 text-ink placeholder:text-faint focus:border-ink/40 focus:outline-none" />
        <div className="flex flex-wrap gap-1">{KINDS.map((k) => <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k} className={`rounded-full px-3 py-1.5 text-sm ${kind === k ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}>{k}</button>)}</div>
      </div>
      {letters.map((L) => (
        <section key={L} className="mt-12 app:mt-6">
          <h2 className="font-display text-5xl text-accent">{L}</h2>
          <dl className="mt-4 divide-y divide-line border-y border-line">
            {list.filter((d) => d.term[0].toUpperCase() === L).map((d) => (
              <div key={d.term} className="grid gap-2 py-5 md:grid-cols-[220px_1fr]">
                <dt><span className="font-display text-2xl text-ink">{d.term}</span><span className="ml-2 text-[0.65rem] uppercase tracking-[0.2em] text-faint">{d.kind}</span></dt>
                <dd>
                  <p className="font-serif text-lg text-ink/85">{d.def}</p>
                  <p className="mt-2 flex flex-wrap gap-x-3 text-sm">
                    {d.refs.map((id) => {
                      const [b, c] = id.split(".");
                      const book = BOOK_BY_ID.get(b);
                      return book ? <Link key={id} href={`/bible/${book.slug}/${c}`} className="text-accent hover:underline">{chapterLabel(book, Number(c))}</Link> : null;
                    })}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      {!list.length && <p className="mt-12 text-muted">No entries match.</p>}
    </div>
  );
}
