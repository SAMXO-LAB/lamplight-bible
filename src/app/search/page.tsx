import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { BOOKS, BOOK_BY_ID, chapterLabel } from "@/lib/bible/books";
import { parseReferenceQuery } from "@/lib/bible/parseQuery";
import { allChapterExperiences } from "@/lib/chapters";
import { getChapterText, getScripture } from "@/lib/scripture";
import { TOPICS } from "@/content/curated";
import { STORIES } from "@/content/stories";

export const metadata: Metadata = { title: "Search the Bible", description: "Search books, chapters, verses, words, phrases and topics." };

const PAGE = 25;
const EXAMPLES = ["love", "faith", "Jesus", "forgiveness", "fear", "anxiety", "hope", "\"eternal life\"", "God's promises", "John 3:16", "Psalm 23"];

function highlight(text: string, q: string) {
  const words = q.replace(/"/g, "").split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  const re = new RegExp(`\\b(${words.join("|")})`, "gi");
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i} className="rounded bg-mark px-0.5 text-ink">{part}</mark> : part));
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; t?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const page = Math.max(1, Number(sp.page) || 1);
  const testament = sp.t === "OT" || sp.t === "NT" ? sp.t : undefined;
  const provider = getScripture();

  const refHit = q ? parseReferenceQuery(q) : null;
  const ql = q.toLowerCase().replace(/"/g, "");
  const topicHits = q ? TOPICS.filter((t) => t.name.toLowerCase().includes(ql) || ql.includes(t.name.toLowerCase()) || t.blurb.toLowerCase().includes(ql)) : [];
  const bookHits = q && !refHit ? BOOKS.filter((b) => b.name.toLowerCase().includes(ql)) : [];
  const guideHits = q.length > 2 ? allChapterExperiences().filter((c) => c.entry && `${c.entry.title} ${c.entry.overview} ${c.entry.characters.join(" ")}`.toLowerCase().includes(ql)).slice(0, 8) : [];
  const storyHits = q.length > 2 ? STORIES.filter((s) => `${s.title} ${s.characters.join(" ")} ${s.summary.join(" ")}`.toLowerCase().includes(ql)).slice(0, 6) : [];

  const bookIds = testament ? BOOKS.filter((b) => b.testament === testament).map((b) => b.id) : undefined;
  const result = q && !(refHit && refHit.chapter) ? await provider.search(q, { limit: PAGE, offset: (page - 1) * PAGE, bookIds }) : null;

  // Surrounding context for each hit (previous and next verse).
  const withContext = result
    ? await Promise.all(
        result.hits.map(async (h) => {
          const ch = await getChapterText(h.bookId, h.chapter);
          const clean = (s?: string) => s?.replace(/[[\]]/g, "");
          return { ...h, before: clean(ch?.verses.find((v) => v.n === h.verse - 1)?.text), after: clean(ch?.verses.find((v) => v.n === h.verse + 1)?.text) };
        }),
      )
    : [];
  const pages = result ? Math.ceil(result.total / PAGE) : 0;
  const qs = (p: number, t = testament) => `/search?${new URLSearchParams({ q, ...(p > 1 ? { page: String(p) } : {}), ...(t ? { t } : {}) })}`;

  return (
    <div className="mx-auto max-w-5xl px-5 pb-10 pt-12 md:px-8 md:pt-16">
      <p className="eyebrow">Search</p>
      <h1 className="display mt-3 text-5xl text-ink md:text-6xl">Search the Scriptures</h1>
      <form action="/search" className="relative mt-8" role="search">
        <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" strokeWidth={1.5} />
        <input name="q" defaultValue={q} autoFocus={!q} placeholder="A word, a phrase in quotes, a topic, or a reference like John 3:16" aria-label="Search the Bible"
          className="w-full rounded-full border border-line bg-raised py-4 pl-14 pr-32 font-serif text-xl text-ink placeholder:text-faint focus:border-ink/40 focus:outline-none" />
        <button className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-ink px-6 py-2.5 text-sm text-bg">Search</button>
      </form>
      {!q && (
        <div className="mt-8 flex flex-wrap gap-2">
          {EXAMPLES.map((e) => <Link key={e} href={`/search?q=${encodeURIComponent(e)}`} className="rounded-full border border-line px-4 py-2 text-sm text-ink hover:bg-ink/5">{e}</Link>)}
        </div>
      )}

      {q && (
        <div className="mt-12 space-y-14">
          {refHit && (
            <Link href={`/bible/${refHit.book.slug}${refHit.chapter ? `/${refHit.chapter}${refHit.from ? `#v${refHit.from}` : ""}` : ""}`} className="group flex items-center justify-between rounded-3xl bg-ink p-7 text-bg">
              <span>
                <span className="text-xs uppercase tracking-[0.25em] opacity-60">Go to</span>
                <span className="mt-1 block font-display text-4xl">{refHit.chapter ? `${chapterLabel(refHit.book, refHit.chapter)}${refHit.from ? `:${refHit.from}${refHit.to ? `–${refHit.to}` : ""}` : ""}` : refHit.book.name}</span>
              </span>
              <ArrowRight className="h-6 w-6 transition group-hover:translate-x-1" />
            </Link>
          )}

          {(bookHits.length > 0 || topicHits.length > 0) && (
            <div className="grid gap-8 md:grid-cols-2">
              {bookHits.length > 0 && (
                <div>
                  <p className="eyebrow mb-3">Books</p>
                  <div className="flex flex-wrap gap-2">{bookHits.map((b) => <Link key={b.id} href={`/bible/${b.slug}`} className="rounded-full border border-line px-4 py-2 text-ink hover:bg-ink/5">{b.name}</Link>)}</div>
                </div>
              )}
              {topicHits.length > 0 && (
                <div>
                  <p className="eyebrow mb-3">Topics</p>
                  <div className="flex flex-wrap gap-2">{topicHits.map((t) => <Link key={t.slug} href={`/explore/themes/${t.slug}`} className="rounded-full bg-ink/5 px-4 py-2 text-ink hover:bg-ink/10">{t.name} · {t.refs.length} passages</Link>)}</div>
                </div>
              )}
            </div>
          )}

          {(guideHits.length > 0 || storyHits.length > 0) && (
            <div className="grid gap-8 md:grid-cols-2">
              {guideHits.length > 0 && (
                <div>
                  <p className="eyebrow mb-3">Chapters</p>
                  <ul className="space-y-2">{guideHits.map((c) => <li key={c.id}><Link href={`/bible/${c.book.slug}/${c.chapter}`} className="block rounded-xl border border-line px-4 py-3 hover:bg-surface"><span className="font-display text-xl text-ink">{chapterLabel(c.book, c.chapter)}</span> <span className="text-sm text-muted">· {c.entry!.title}</span></Link></li>)}</ul>
                </div>
              )}
              {storyHits.length > 0 && (
                <div>
                  <p className="eyebrow mb-3">Stories</p>
                  <ul className="space-y-2">{storyHits.map((s) => <li key={s.slug}><Link href={`/stories/${s.slug}`} className="block rounded-xl border border-line px-4 py-3 hover:bg-surface"><span className="font-display text-xl text-ink">{s.title}</span> <span className="text-sm text-muted">· {s.passage}</span></Link></li>)}</ul>
                </div>
              )}
            </div>
          )}

          {result && (
            <section aria-labelledby="verses">
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
                <h2 id="verses" className="display text-3xl text-ink">{result.total.toLocaleString()} verse{result.total === 1 ? "" : "s"} <span className="text-lg text-muted">in the {result.translation.abbreviation}</span></h2>
                <div className="flex gap-1 text-sm">
                  {[undefined, "OT", "NT"].map((t) => (
                    <Link key={t ?? "all"} href={qs(1, t as "OT" | "NT" | undefined)} className={`rounded-full px-3 py-1.5 ${testament === t ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}>{t ?? "All"}</Link>
                  ))}
                </div>
              </div>
              {withContext.length ? (
                <ol className="space-y-4">
                  {withContext.map((h) => {
                    const book = BOOK_BY_ID.get(h.bookId)!;
                    return (
                      <li key={`${h.bookId}.${h.chapter}.${h.verse}`}>
                        <Link href={`/bible/${book.slug}/${h.chapter}#v${h.verse}`} className="block rounded-2xl border border-line p-5 transition hover:bg-surface">
                          <p className="font-display text-xl text-ink">{chapterLabel(book, h.chapter)}:{h.verse}</p>
                          <p className="mt-2 font-serif text-lg leading-relaxed">
                            {h.before && <span className="text-faint">{h.before.length > 140 ? `…${h.before.slice(-140)}` : h.before} </span>}
                            <span className="text-ink">{highlight(h.text, q)}</span>
                            {h.after && <span className="text-faint"> {h.after.length > 140 ? `${h.after.slice(0, 140)}…` : h.after}</span>}
                          </p>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="text-muted">No verses matched. Try a single word, or put a phrase in quotes.</p>
              )}
              {pages > 1 && (
                <nav className="mt-10 flex items-center justify-center gap-4 text-sm" aria-label="Pagination">
                  {page > 1 && <Link href={qs(page - 1)} className="rounded-full border border-line px-4 py-2 hover:bg-ink/5">Previous</Link>}
                  <span className="text-muted">Page {page} of {pages}</span>
                  {page < pages && <Link href={qs(page + 1)} className="rounded-full border border-line px-4 py-2 hover:bg-ink/5">Next</Link>}
                </nav>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
