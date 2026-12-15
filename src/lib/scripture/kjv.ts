import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { BOOKS, BOOK_BY_ID } from "@/lib/bible/books";
import type { ChapterText, ScriptureProvider, SearchHit, SearchResult, TranslationInfo, Verse } from "./types";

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

type RawBook = { id: string; chapters: { n: number; t: string; p?: 1 }[][] };
const cache = new Map<string, Promise<RawBook>>();

function loadBook(bookId: string): Promise<RawBook> {
  let p = cache.get(bookId);
  if (!p) {
    p = readFile(path.join(process.cwd(), "data", "kjv", `${bookId}.json`), "utf8").then((s) => JSON.parse(s) as RawBook);
    cache.set(bookId, p);
  }
  return p;
}

export class KjvProvider implements ScriptureProvider {
  readonly info = KJV_INFO;

  async getChapter(bookId: string, chapter: number): Promise<ChapterText | null> {
    if (!BOOK_BY_ID.has(bookId)) return null;
    const book = await loadBook(bookId);
    const raw = book.chapters[chapter - 1];
    if (!raw) return null;
    const verses: Verse[] = raw.map((v) => ({ n: v.n, text: v.t, paragraph: v.p === 1 }));
    return { translation: KJV_INFO, bookId, chapter, verses };
  }

  async search(query: string, opts: { limit?: number; offset?: number; bookIds?: string[] } = {}): Promise<SearchResult> {
    const limit = opts.limit ?? 50;
    const offset = opts.offset ?? 0;
    const q = query.trim().toLowerCase().replace(/\s+/g, " ");
    if (!q) return { translation: KJV_INFO, total: 0, hits: [] };
    // Phrase in quotes → exact phrase; otherwise every word must appear (word-boundary match).
    const phrase = /^".*"$/.test(q) ? q.slice(1, -1) : null;
    const words = phrase ? [] : q.split(" ").filter(Boolean);
    const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regs = phrase ? [new RegExp(`\\b${esc(phrase)}\\b`, "i")] : words.map((w) => new RegExp(`\\b${esc(w)}`, "i"));
    const hits: SearchHit[] = [];
    let total = 0;
    const ids = opts.bookIds?.length ? opts.bookIds : BOOKS.map((b) => b.id);
    for (const id of ids) {
      const book = await loadBook(id);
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
