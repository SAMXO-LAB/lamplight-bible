import "server-only";
import { BOOK_BY_ID } from "@/lib/bible/books";
import type { ChapterText, ScriptureProvider, SearchHit, SearchResult, TranslationInfo, Verse } from "./types";

/**
 * API.Bible provider (https://api.bible). Serves a licensed translation — intended
 * for the NKJV once the site owner has an approved key from API.Bible / HarperCollins.
 *
 * Env:
 *   API_BIBLE_KEY        – your API.Bible key
 *   API_BIBLE_BIBLE_ID   – the Bible ID of the licensed NKJV in your account
 *   API_BIBLE_IS_NKJV    – "true" only if that Bible ID is the NKJV
 *   API_BIBLE_COPYRIGHT  – optional override of the copyright line
 *   API_BIBLE_BASE_URL   – optional, defaults to https://rest.api.bible/v1
 */
export class ApiBibleProvider implements ScriptureProvider {
  readonly info: TranslationInfo;
  private base: string;

  constructor(private key: string, private bibleId: string, isNKJV: boolean) {
    this.base = process.env.API_BIBLE_BASE_URL || "https://rest.api.bible/v1";
    this.info = isNKJV
      ? {
          abbreviation: "NKJV",
          name: "New King James Version",
          isNKJV: true,
          publicDomain: false,
          copyright:
            process.env.API_BIBLE_COPYRIGHT ||
            "Scripture taken from the New King James Version®. Copyright © 1982 by Thomas Nelson. Used by permission. All rights reserved.",
        }
      : {
          abbreviation: process.env.API_BIBLE_ABBREVIATION || "API",
          name: process.env.API_BIBLE_NAME || "Licensed translation",
          isNKJV: false,
          publicDomain: false,
          copyright: process.env.API_BIBLE_COPYRIGHT || "Used by permission via API.Bible.",
        };
  }

  private async get<T>(pathname: string, revalidate = 60 * 60 * 24): Promise<T | null> {
    const res = await fetch(`${this.base}${pathname}`, {
      headers: { "api-key": this.key },
      next: { revalidate },
    });
    if (!res.ok) {
      console.error(`[api.bible] ${res.status} on ${pathname}`);
      return null;
    }
    return (await res.json()) as T;
  }

  async getChapter(bookId: string, chapter: number): Promise<ChapterText | null> {
    if (!BOOK_BY_ID.has(bookId)) return null;
    const q = "content-type=text&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=true";
    const json = await this.get<{ data: { content: string; copyright?: string }; meta?: { fumsToken?: string } }>(
      `/bibles/${this.bibleId}/chapters/${bookId}.${chapter}?${q}`,
    );
    if (!json) return null;
    const verses = parseNumberedText(json.data.content);
    const info = json.data.copyright ? { ...this.info, copyright: json.data.copyright.trim() } : this.info;
    return { translation: info, bookId, chapter, verses, fumsToken: json.meta?.fumsToken };
  }

  async search(query: string, opts: { limit?: number; offset?: number } = {}): Promise<SearchResult> {
    const params = new URLSearchParams({ query, limit: String(opts.limit ?? 50), offset: String(opts.offset ?? 0), sort: "canonical" });
    const json = await this.get<{ data: { total?: number; verses?: { id: string; reference: string; text: string }[] } }>(
      `/bibles/${this.bibleId}/search?${params}`,
      60 * 60,
    );
    const hits: SearchHit[] = (json?.data.verses ?? []).map((v) => {
      const [bookId, c, n] = v.id.split(".");
      return { bookId, chapter: Number(c), verse: Number(n), text: v.text, reference: v.reference };
    });
    return { translation: this.info, total: json?.data.total ?? hits.length, hits };
  }
}

/** Parse API.Bible text output: "     [1] In the beginning ... [2] And ..." */
export function parseNumberedText(content: string): Verse[] {
  const verses: Verse[] = [];
  const re = /\[(\d+)\]\s*([\s\S]*?)(?=\s*\[\d+\]|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) {
    const raw = m[2];
    verses.push({ n: Number(m[1]), text: raw.replace(/\s+/g, " ").trim(), paragraph: /\n\s*$/.test(content.slice(0, m.index)) });
  }
  return verses;
}
