"use client";

import { Check, Search, Volume2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Narrator } from "@/components/film/narrator";
import { FIRST_LANGUAGES, coverage, hasBook, loadLanguages, searchLanguages, type ReadingLanguage } from "@/lib/languages";

const PAGE = 60;

/** Every language in a list that can be searched by its name, its own name or a country. */
export function LanguageList({ current, onPick, bookId, bookName, page, narration }: {
  current: string;
  onPick: (l: ReadingLanguage) => void;
  /** Says so on languages that do not have this book yet. */
  bookId?: string;
  bookName?: string;
  /** On a page of its own rather than in a sheet: names each translation's owner and licence too. */
  page?: boolean;
  /** For a film: marks the languages that can be heard, not only read. */
  narration?: boolean;
}) {
  const [all, setAll] = useState<ReadingLanguage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [device] = useState(() => (narration ? Narrator.languages() : new Set<string>()));
  const more = useRef<HTMLLIElement>(null);

  useEffect(() => {
    let live = true;
    loadLanguages().then((l) => live && setAll(l)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, []);

  const searching = Boolean(query.trim());
  const found = useMemo(() => {
    if (!all) return [];
    if (searching) return searchLanguages(all, query);
    // the language in use comes first
    return [...all].sort((a, b) => Number(b.code === current) - Number(a.code === current));
  }, [all, query, searching, current]);
  const languages = useMemo(() => new Set(all?.map((l) => l.iso)).size, [all]);
  const atoz = all?.slice(FIRST_LANGUAGES).find((l) => l.code !== current)?.code;
  const rows = found.slice(0, shown);

  // The rest of the list is added as its end comes near.
  useEffect(() => {
    const end = more.current;
    if (!end) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setShown((n) => n + PAGE); }, { rootMargin: "600px" });
    io.observe(end);
    return () => io.disconnect();
  }, [rows.length, found.length]);

  return (
    <div>
      <div className={`sticky z-10 pb-3 ${page ? "top-[calc(4rem+env(safe-area-inset-top))] bg-bg pt-3 md:top-[calc(72px+env(safe-area-inset-top))] app:top-(--app-top)" : "-top-px -mx-1 bg-raised px-1 pt-1"}`}>
        <label className="relative block">
          <span className="sr-only">Search languages</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.7} aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }}
            placeholder="Language or country"
            autoComplete="off"
            className="w-full rounded-full border border-line bg-bg py-3 pl-11 pr-4 text-base text-ink placeholder:text-faint focus:border-ink/40 focus:outline-none"
          />
        </label>
        <p className="mt-2 pl-4 text-xs text-muted" role="status">
          {failed ? "The list could not be loaded. Check your connection and try again." : !all ? "Getting the list…" : searching ? (found.length ? `${found.length} found` : "Nothing found. Try the English name, or a country.") : `${all.length.toLocaleString("en")} Bibles in ${languages.toLocaleString("en")} languages`}
        </p>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((l) => {
          const missing = bookId ? !hasBook(l, bookId) : false;
          return (
            <li key={l.code}>
              {!searching && l.code === atoz && <p className="eyebrow pb-2 pt-7">All others, A to Z</p>}
              <button type="button" onClick={() => onPick(l)} aria-current={l.code === current || undefined}
                className="flex w-full items-center gap-4 rounded-xl px-2 py-3 text-left transition hover:bg-ink/5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[1.05rem] text-ink" lang={l.tag} dir="auto" style={{ textAlign: "left" }}>{l.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {l.name !== l.english && `${l.english} · `}{l.title}{l.place && !l.title.includes(l.place) && ` · ${l.place}`}
                  </span>
                  {page && (l.credit || l.licence) && <span className="mt-0.5 block text-xs text-faint">{[l.credit, l.licence?.name].filter(Boolean).join(" · ")}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-right text-xs text-muted">
                  {missing ? `No ${bookName} yet` : !narration ? coverage(l) : l.voice || device.has(l.speech.split("-")[0]) ? <><Volume2 className="h-3.5 w-3.5 text-accent" aria-hidden /> Voice</> : "Subtitles"}
                </span>
                <Check className={`h-4 w-4 shrink-0 text-accent ${l.code === current ? "" : "invisible"}`} strokeWidth={2} aria-hidden />
              </button>
            </li>
          );
        })}
        {rows.length < found.length && <li ref={more} className="h-16" aria-hidden />}
      </ul>
    </div>
  );
}
