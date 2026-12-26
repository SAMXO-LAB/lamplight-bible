"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { ArrowRight, LoaderCircle, Search } from "lucide-react";
import { IN_APP } from "@/lib/app/env";
import { cleanQuery } from "@/lib/bible/parseQuery";
import { fetchSearch } from "@/lib/data";
import type { SearchResponse, Testament } from "@/lib/search";

const EXAMPLES = ["love", "faith", "Jesus", "forgiveness", "fear", "anxiety", "hope", "\"eternal life\"", "God's promises", "John 3:16", "Psalm 23"];
/** How long typing must pause before the results are fetched ahead of the tap on Search. */
const TYPING_PAUSE = 350;

const cache = new Map<string, Promise<SearchResponse>>();

/** Results for one query, fetched once and kept while the site is open. */
function load(q: string, page = 1, t?: Testament): Promise<SearchResponse> {
  const params = toParams(q, page, t);
  let p = cache.get(params);
  if (!p) {
    p = fetchSearch(q, page, t);
    cache.set(params, p);
    p.catch(() => cache.delete(params)); // so the next try asks again
  }
  return p;
}

function toParams(q: string, page = 1, t?: Testament) {
  return new URLSearchParams({ q, ...(page > 1 ? { page: String(page) } : {}), ...(t ? { t } : {}) }).toString();
}

/** Change the address without asking the server for the page again; useSearchParams picks it up. */
function go(params: string) {
  if (window.location.search !== `?${params}`) window.history.pushState(null, "", `/search?${params}`);
}

/** Lets a link to another search open in place, while new-tab clicks still work as usual. */
function inPlace(params: string, toTop = false) {
  return (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(params);
    if (toTop) window.scrollTo({ top: 0, behavior: "instant" });
  };
}

function highlight(text: string, q: string) {
  const words = q.replace(/"/g, "").split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  const re = new RegExp(`\\b(${words.join("|")})`, "gi");
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i} className="rounded bg-mark px-0.5 text-ink">{part}</mark> : part));
}

export function SearchView() {
  const input = useRef<HTMLInputElement>(null);
  const shown = useRef("");
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => () => clearTimeout(typing.current), []);

  // Keep the box in step with the address, for back, forward and links to a search.
  const showQuery = useCallback((q: string) => {
    if (!input.current) return;
    // Words typed before the page finished loading are kept.
    if (q || shown.current) input.current.value = q;
    if (!input.current.value) input.current.focus();
    shown.current = q;
  }, []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    clearTimeout(typing.current);
    const q = cleanQuery(input.current?.value ?? "");
    if (!q) return;
    input.current?.blur(); // closes the phone keyboard so the results can be seen
    go(toParams(q));
    setAttempt((n) => n + 1);
  };
  const onType = () => {
    clearTimeout(typing.current);
    typing.current = setTimeout(() => {
      const q = cleanQuery(input.current?.value ?? "");
      if (q.length > 2) load(q).catch(() => {});
    }, TYPING_PAUSE);
  };

  return (
    <>
      <form action="/search" className="app-search relative mt-8 app:mt-0" role="search" onSubmit={onSubmit}>
        <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" strokeWidth={1.5} />
        <input ref={input} name="q" onChange={onType} enterKeyHint="search" autoComplete="off" placeholder={IN_APP ? "A word, or John 3:16" : "A word, a phrase in quotes, a topic, or a reference like John 3:16"} aria-label="Search the Bible"
          className="w-full rounded-full border border-line bg-raised py-4 pl-14 pr-32 font-serif text-xl text-ink placeholder:text-faint focus:border-ink/40 focus:outline-none" />
        <button aria-busy={busy} className="absolute right-2 top-1/2 grid -translate-y-1/2 place-items-center rounded-full bg-ink px-6 py-2.5 text-sm text-bg">
          <span className={busy ? "invisible" : undefined}>Search</span>
          {busy && <LoaderCircle className="absolute h-5 w-5 animate-spin" strokeWidth={1.75} aria-hidden />}
        </button>
      </form>
      <Suspense fallback={<Examples />}>
        <Results onQuery={showQuery} attempt={attempt} onBusy={setBusy} />
      </Suspense>
    </>
  );
}

function Examples() {
  return (
    <div className="mt-8 flex flex-wrap gap-2">
      {EXAMPLES.map((e) => <Link key={e} href={`/search?${toParams(e)}`} prefetch={false} onClick={inPlace(toParams(e))} className="rounded-full border border-line px-4 py-2 text-sm text-ink hover:bg-ink/5">{e}</Link>)}
    </div>
  );
}

function Results({ onQuery, attempt, onBusy }: { onQuery: (q: string) => void; attempt: number; onBusy: (busy: boolean) => void }) {
  const sp = useSearchParams();
  const q = cleanQuery(sp.get("q") ?? "");
  const page = Math.max(1, Math.floor(Number(sp.get("page"))) || 1);
  const t = sp.get("t");
  const testament = t === "OT" || t === "NT" ? t : undefined;
  const params = q ? toParams(q, page, testament) : "";
  const [state, setState] = useState<{ params: string; data?: SearchResponse; failed?: boolean }>({ params: "" });

  useEffect(() => onQuery(q), [q, onQuery]);

  useEffect(() => {
    if (!params) return onBusy(false);
    let alive = true;
    onBusy(true);
    load(q, page, testament)
      .then((data) => alive && setState({ params, data }), () => alive && setState({ params, failed: true }))
      .finally(() => alive && onBusy(false));
    return () => {
      alive = false;
    };
  }, [params, q, page, testament, attempt, onBusy]);

  if (!q) return <Examples />;
  if (state.params !== params) return <Skeleton />;
  if (!state.data)
    return <p role="alert" className="mt-12 text-muted">The search could not be loaded. Check your connection, then tap Search to try again.</p>;

  const { goTo, books, topics, chapters, stories, verses } = state.data;
  return (
    <div className="mt-12 space-y-14">
      {goTo && (
        <Link href={goTo.href} className="group flex items-center justify-between rounded-3xl bg-ink p-7 text-bg">
          <span>
            <span className="text-xs uppercase tracking-[0.25em] opacity-60">Go to</span>
            <span className="mt-1 block font-display text-4xl">{goTo.label}</span>
          </span>
          <ArrowRight className="h-6 w-6 transition group-hover:translate-x-1" />
        </Link>
      )}

      {(books.length > 0 || topics.length > 0) && (
        <div className="grid gap-8 md:grid-cols-2">
          {books.length > 0 && (
            <div>
              <p className="eyebrow mb-3">Books</p>
              <div className="flex flex-wrap gap-2">{books.map((b) => <Link key={b.id} href={b.href} className="rounded-full border border-line px-4 py-2 text-ink hover:bg-ink/5">{b.name}</Link>)}</div>
            </div>
          )}
          {topics.length > 0 && (
            <div>
              <p className="eyebrow mb-3">Topics</p>
              <div className="flex flex-wrap gap-2">{topics.map((x) => <Link key={x.slug} href={`/explore/themes/${x.slug}`} className="rounded-full bg-ink/5 px-4 py-2 text-ink hover:bg-ink/10">{x.name} · {x.count} passages</Link>)}</div>
            </div>
          )}
        </div>
      )}

      {(chapters.length > 0 || stories.length > 0) && (
        <div className="grid gap-8 md:grid-cols-2">
          {chapters.length > 0 && (
            <div>
              <p className="eyebrow mb-3">Chapters</p>
              <ul className="space-y-2">{chapters.map((c) => <li key={c.id}><Link href={c.href} className="block rounded-xl border border-line px-4 py-3 hover:bg-surface"><span className="font-display text-xl text-ink">{c.label}</span> <span className="text-sm text-muted">· {c.title}</span></Link></li>)}</ul>
            </div>
          )}
          {stories.length > 0 && (
            <div>
              <p className="eyebrow mb-3">Stories</p>
              <ul className="space-y-2">{stories.map((s) => <li key={s.slug}><Link href={`/stories/${s.slug}`} className="block rounded-xl border border-line px-4 py-3 hover:bg-surface"><span className="font-display text-xl text-ink">{s.title}</span> <span className="text-sm text-muted">· {s.passage}</span></Link></li>)}</ul>
            </div>
          )}
        </div>
      )}

      {verses && (
        <section aria-labelledby="verses">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
            <h2 id="verses" className="display text-3xl text-ink">{verses.total.toLocaleString("en")} verse{verses.total === 1 ? "" : "s"} <span className="text-lg text-muted">in the {verses.abbreviation}</span></h2>
            <div className="flex gap-1 text-sm">
              {([undefined, "OT", "NT"] as const).map((x) => (
                <Link key={x ?? "all"} href={`/search?${toParams(q, 1, x)}`} prefetch={false} onClick={inPlace(toParams(q, 1, x))} className={`rounded-full px-3 py-1.5 ${testament === x ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}>{x ?? "All"}</Link>
              ))}
            </div>
          </div>
          {verses.hits.length ? (
            <ol className="space-y-4">
              {verses.hits.map((h) => (
                <li key={h.id}>
                  <Link href={h.href} className="block rounded-2xl border border-line p-5 transition hover:bg-surface">
                    <p className="font-display text-xl text-ink">{h.label}</p>
                    <p className="mt-2 font-serif text-lg leading-relaxed">
                      {h.before && <span className="text-faint">{h.before.length > 140 ? `…${h.before.slice(-140)}` : h.before} </span>}
                      <span className="text-ink">{highlight(h.text, q)}</span>
                      {h.after && <span className="text-faint"> {h.after.length > 140 ? `${h.after.slice(0, 140)}…` : h.after}</span>}
                    </p>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-muted">No verses matched. Try a single word, or put a phrase in quotes.</p>
          )}
          {verses.pages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-4 text-sm" aria-label="Pagination">
              {page > 1 && <Link href={`/search?${toParams(q, page - 1, testament)}`} prefetch={false} onClick={inPlace(toParams(q, page - 1, testament), true)} className="rounded-full border border-line px-4 py-2 hover:bg-ink/5">Previous</Link>}
              <span className="text-muted">Page {page} of {verses.pages}</span>
              {page < verses.pages && <Link href={`/search?${toParams(q, page + 1, testament)}`} prefetch={false} onClick={inPlace(toParams(q, page + 1, testament), true)} className="rounded-full border border-line px-4 py-2 hover:bg-ink/5">Next</Link>}
            </nav>
          )}
        </section>
      )}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="mt-12" role="status">
      <p className="text-muted">Searching…</p>
      <div className="mt-6 space-y-4 motion-safe:animate-pulse" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-2xl border border-line p-5">
            <div className="h-5 w-32 rounded-full bg-ink/10" />
            <div className="mt-4 h-4 w-full rounded-full bg-ink/5" />
            <div className="mt-2 h-4 w-3/4 rounded-full bg-ink/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
