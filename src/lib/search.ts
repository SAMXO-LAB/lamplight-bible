import { BOOKS, BOOK_BY_ID, chapterLabel } from "@/lib/bible/books";
import { parseReferenceQuery } from "@/lib/bible/parseQuery";
import { allChapterExperiences } from "@/lib/chapters";
import type { ChapterText, ScriptureProvider } from "@/lib/scripture/types";
import { TOPICS } from "@/content/curated";
import { STORIES } from "@/content/stories";

export const SEARCH_PAGE_SIZE = 25;

export type Testament = "OT" | "NT";

/** Everything the search page shows for one query. Plain data, so it can travel as JSON. */
export interface SearchResponse {
  /** "Go to" card when the query is a reference such as John 3:16 or a book name. */
  goTo: { label: string; href: string } | null;
  books: { id: string; name: string; href: string }[];
  topics: { slug: string; name: string; count: number }[];
  chapters: { id: string; label: string; title: string; href: string }[];
  stories: { slug: string; title: string; passage: string }[];
  /** Null when the query is a chapter or verse reference, which needs no word search. */
  verses: {
    total: number;
    pages: number;
    abbreviation: string;
    hits: { id: string; label: string; href: string; text: string; before?: string; after?: string }[];
  } | null;
}

const clean = (s?: string) => s?.replace(/[[\]]/g, "");

/** Where the words come from: the website's scripture provider, or the texts inside the phone app. */
export interface SearchSource {
  scripture: ScriptureProvider;
  chapterText: (bookId: string, chapter: number) => Promise<ChapterText | null>;
}

export async function searchSite({ scripture, chapterText }: SearchSource, q: string, page: number, testament?: Testament): Promise<SearchResponse> {
  const ref = parseReferenceQuery(q);
  const ql = q.toLowerCase().replace(/"/g, "");
  const has = (s: string) => s.toLowerCase().includes(ql);

  const topics = TOPICS.filter((t) => has(t.name) || ql.includes(t.name.toLowerCase()) || has(t.blurb));
  const books = ref ? [] : BOOKS.filter((b) => has(b.name));
  const chapters = q.length > 2 ? allChapterExperiences().filter((c) => c.entry && has(`${c.entry.title} ${c.entry.overview} ${c.entry.characters.join(" ")}`)).slice(0, 8) : [];
  const stories = q.length > 2 ? STORIES.filter((s) => has(`${s.title} ${s.characters.join(" ")} ${s.summary.join(" ")}`)).slice(0, 6) : [];

  let verses: SearchResponse["verses"] = null;
  if (!ref?.chapter) {
    const bookIds = testament ? BOOKS.filter((b) => b.testament === testament).map((b) => b.id) : undefined;
    const result = await scripture.search(q, { limit: SEARCH_PAGE_SIZE, offset: (page - 1) * SEARCH_PAGE_SIZE, bookIds });
    verses = {
      total: result.total,
      pages: Math.ceil(result.total / SEARCH_PAGE_SIZE),
      abbreviation: result.translation.abbreviation,
      hits: await Promise.all(
        result.hits.map(async (h) => {
          const book = BOOK_BY_ID.get(h.bookId)!;
          // The verses either side, so each hit can be read in context.
          const ch = await chapterText(h.bookId, h.chapter);
          const near = (n: number) => clean(ch?.verses.find((v) => v.n === n)?.text);
          return { id: `${h.bookId}.${h.chapter}.${h.verse}`, label: `${chapterLabel(book, h.chapter)}:${h.verse}`, href: `/bible/${book.slug}/${h.chapter}#v${h.verse}`, text: h.text, before: near(h.verse - 1), after: near(h.verse + 1) };
        }),
      ),
    };
  }

  return {
    goTo: ref && {
      label: ref.chapter ? `${chapterLabel(ref.book, ref.chapter)}${ref.from ? `:${ref.from}${ref.to ? `–${ref.to}` : ""}` : ""}` : ref.book.name,
      href: `/bible/${ref.book.slug}${ref.chapter ? `/${ref.chapter}${ref.from ? `#v${ref.from}` : ""}` : ""}`,
    },
    books: books.map((b) => ({ id: b.id, name: b.name, href: `/bible/${b.slug}` })),
    topics: topics.map((t) => ({ slug: t.slug, name: t.name, count: t.refs.length })),
    chapters: chapters.map((c) => ({ id: c.id, label: chapterLabel(c.book, c.chapter), title: c.entry!.title, href: `/bible/${c.book.slug}/${c.chapter}` })),
    stories: stories.map((s) => ({ slug: s.slug, title: s.title, passage: s.passage })),
    verses,
  };
}
