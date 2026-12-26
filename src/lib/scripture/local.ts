import { BOOKS, BOOK_BY_ID } from "@/lib/bible/books";
import type { ChapterText, ScriptureProvider, SearchHit, SearchResult, TranslationInfo } from "./types";

/*
 * The public-domain translations that come with the site, as one JSON file per book in /data.
 */

/**
 * King James Version (1769 Oxford edition). Public domain in most of the world.
 * (In the United Kingdom the KJV is under Crown patent; it may be quoted freely
 * for non-commercial purposes.) Source data: npm package `es-kjv` (MIT-packaged).
 */
export const KJV_INFO: TranslationInfo = {
  abbreviation: "KJV",
  name: "King James Version",
  isNKJV: false,
  publicDomain: true,
  copyright: "King James Version (1769). Public domain.",
};

/** Berean Standard Bible. Dedicated to the public domain in 2023. Source data: scrollmapper/bible_databases. */
export const BSB_INFO: TranslationInfo = {
  abbreviation: "BSB",
  name: "Berean Standard Bible",
  isNKJV: false,
  publicDomain: true,
  copyright: "The Holy Bible, Berean Standard Bible (BSB). Public domain.",
};

/** World English Bible. Public domain. Source data: npm package `world-english-bible`. */
export const WEB_INFO: TranslationInfo = {
  abbreviation: "WEB",
  name: "World English Bible",
  isNKJV: false,
  publicDomain: true,
  copyright: "World English Bible (WEB). Public domain.",
};

export const LOCAL_TRANSLATIONS = { kjv: KJV_INFO, bsb: BSB_INFO, web: WEB_INFO } as const;
export type LocalCode = keyof typeof LOCAL_TRANSLATIONS;

export type RawBook = { id: string; chapters: { n: number; t: string; p?: 1; j?: 1 | [number, number][] }[][] };
/** Gets one book's file. The website reads it from disk (kjv.ts), the phone app from its own files (lib/app/scripture.ts). */
export type BookLoader = (code: LocalCode, bookId: string) => Promise<RawBook>;

/** Keeps each book once it has been read. */
export function cachedLoader(read: BookLoader): BookLoader {
  const cache = new Map<string, Promise<RawBook>>();
  return (code, bookId) => {
    const key = `${code}/${bookId}`;
    let p = cache.get(key);
    if (!p) {
      p = read(code, bookId);
      cache.set(key, p);
      p.catch(() => cache.delete(key));
    }
    return p;
  };
}

/** A chapter from one of the bundled public-domain translations. */
export async function readChapter(load: BookLoader, code: LocalCode, bookId: string, chapter: number): Promise<ChapterText | null> {
  if (!BOOK_BY_ID.has(bookId) || !(code in LOCAL_TRANSLATIONS)) return null;
  const book = await load(code, bookId);
  const raw = book.chapters[chapter - 1];
  if (!raw) return null;
  return { translation: LOCAL_TRANSLATIONS[code], bookId, chapter, verses: raw.map((v) => ({ n: v.n, text: v.t, paragraph: v.p === 1, ...(v.j ? { jesus: v.j === 1 ? (true as const) : v.j } : {}) })) };
}

export class KjvProvider implements ScriptureProvider {
  readonly info = KJV_INFO;
  constructor(private load: BookLoader) {}

  async getChapter(bookId: string, chapter: number): Promise<ChapterText | null> {
    return readChapter(this.load, "kjv", bookId, chapter);
  }

  async search(query: string, opts: { limit?: number; offset?: number; bookIds?: string[] } = {}): Promise<SearchResult> {
    const limit = opts.limit ?? 50;
    const offset = opts.offset ?? 0;
    const q = query.trim().toLowerCase().replace(/\s+/g, " ");
    if (!q) return { translation: KJV_INFO, total: 0, hits: [] };
    // Phrase in quotes → exact phrase; otherwise every word must appear (word-boundary match).
    const phrase = /^".*"$/.test(q) ? q.slice(1, -1) : null;
    const words = phrase ? [] : q.split(" ").map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")).filter(Boolean);
    if (!phrase && !words.length) return { translation: KJV_INFO, total: 0, hits: [] };
    const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regs = phrase ? [new RegExp(`\\b${esc(phrase)}\\b`, "i")] : words.map((w) => new RegExp(`\\b${esc(w)}`, "i"));
    const hits: SearchHit[] = [];
    let total = 0;
    const ids = opts.bookIds?.length ? opts.bookIds : BOOKS.map((b) => b.id);
    for (const id of ids) {
      const book = await this.load("kjv", id);
      const meta = BOOK_BY_ID.get(id)!;
      book.chapters.forEach((ch, ci) => {
        for (const v of ch) {
          const plain = v.t.replace(/[[\]]/g, "");
          if (regs.every((r) => r.test(plain))) {
            if (total >= offset && hits.length < limit)
              hits.push({ bookId: id, chapter: ci + 1, verse: v.n, text: plain, reference: `${meta.name} ${ci + 1}:${v.n}` });
            total++;
          }
        }
      });
    }
    return { translation: KJV_INFO, total, hits };
  }
}
