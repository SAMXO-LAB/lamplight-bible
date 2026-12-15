import { BOOK_BY_ID, chapterLabel, type BookMeta } from "./books";

export interface Ref {
  book: BookMeta;
  chapter: number;
  from: number;
  to: number;
}

export function parseRef(ref: string): Ref | null {
  const m = /^([1-3]?[A-Z]{2,3})\.(\d+)\.(\d+)(?:-(\d+))?$/.exec(ref.trim());
  if (!m) return null;
  const book = BOOK_BY_ID.get(m[1]);
  if (!book) return null;
  const from = Number(m[3]);
  return { book, chapter: Number(m[2]), from, to: m[4] ? Number(m[4]) : from };
}

export function formatRef(r: Ref | string): string {
  const x = typeof r === "string" ? parseRef(r) : r;
  if (!x) return String(r);
  const base = x.book.chapters === 1 ? `${x.book.name}` : x.book.id === "PSA" ? `Psalm ${x.chapter}` : `${x.book.name} ${x.chapter}`;
  const verses = x.from === x.to ? `${x.from}` : `${x.from}–${x.to}`;
  return x.book.chapters === 1 ? `${base} ${verses}` : `${base}:${verses}`;
}

export function refHref(r: Ref | string): string {
  const x = typeof r === "string" ? parseRef(r) : r;
  if (!x) return "/bible";
  return `/bible/${x.book.slug}/${x.chapter}#v${x.from}`;
}

export function chapterHref(book: BookMeta, chapter: number) {
  return `/bible/${book.slug}/${chapter}`;
}

export { chapterLabel };

/** Day number since epoch in the given timezone offset-agnostic way (UTC). */
export function dayIndex(d = new Date()) {
  return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000);
}
export function pickDaily<T>(list: T[], salt = 0, d = new Date()): T {
  return list[(dayIndex(d) + salt) % list.length];
}
