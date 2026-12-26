import { formatRef, parseRef } from "@/lib/bible/refs";
import type { ChapterText, TranslationInfo } from "./types";

export interface Passage {
  ref: string;
  reference: string;
  text: string;
  translation: TranslationInfo;
}

/** A verse or a range of verses of a chapter, as plain text. */
export function passageOf(ch: ChapterText | null, from: number, to: number) {
  if (!ch) return null;
  const verses = ch.verses.filter((v) => v.n >= from && v.n <= to);
  return {
    translation: ch.translation,
    text: verses.map((v) => v.text.replace(/[[\]]/g, "")).join(" "),
    verses,
  };
}

/** The passage a reference such as "JHN.3.16" or "PSA.23.1-3" points to. */
export async function readPassage(chapterText: (bookId: string, chapter: number) => Promise<ChapterText | null>, ref: string): Promise<Passage | null> {
  const r = parseRef(ref);
  if (!r) return null;
  const p = passageOf(await chapterText(r.book.id, r.chapter), r.from, r.to);
  if (!p?.text) return null;
  return { ref, reference: formatRef(r), text: p.text, translation: p.translation };
}
