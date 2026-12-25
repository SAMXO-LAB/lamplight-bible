import { BOOKS, type BookMeta } from "./books";

const EXTRA: Record<string, string> = {
  psalm: "PSA", ps: "PSA", pss: "PSA", song: "SNG", "song of songs": "SNG", canticles: "SNG", sos: "SNG", qoheleth: "ECC",
  jn: "JHN", jhn: "JHN", mt: "MAT", mk: "MRK", lk: "LUK", rev: "REV", revelations: "REV", apocalypse: "REV",
  // Common misspellings.
  mathew: "MAT", jhon: "JHN", revalation: "REV", galations: "GAL", phillipians: "PHP", collosians: "COL",
  gen: "GEN", ex: "EXO", exod: "EXO", deut: "DEU", dt: "DEU", phil: "PHP", philem: "PHM", jas: "JAS", heb: "HEB",
};

function norm(s: string) {
  return s.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").replace(/^(i{1,3})\s/, (m) => `${m.trim().length} `).replace(/^([1-3])(?=[a-z])/, "$1 ").trim();
}

const INDEX: [string, BookMeta][] = (() => {
  const out: [string, BookMeta][] = [];
  for (const b of BOOKS) {
    for (const n of [b.name, b.short, b.slug.replace(/-/g, " "), b.id]) out.push([norm(n), b]);
  }
  for (const [k, id] of Object.entries(EXTRA)) out.push([k, BOOKS.find((b) => b.id === id)!]);
  return out.sort((a, b) => b[0].length - a[0].length);
})();

export function findBook(q: string): BookMeta | undefined {
  const n = norm(q);
  return INDEX.find(([k]) => k === n)?.[1] ?? (n.length >= 3 ? INDEX.find(([k]) => k.startsWith(n))?.[1] : undefined);
}

/** Tidy what was typed: plain quotes, single spaces, no trailing punctuation, a sensible length. Empty if there is no word. */
export function cleanQuery(q: string) {
  const s = q.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim().slice(0, 120).replace(/[\s?!.,;:]+$/, "");
  return /[\p{L}\p{N}]/u.test(s) ? s : ""; // nothing to look for in punctuation alone
}

/** Parse "John 3:16", "John 3 16", "1 Cor 13", "ps 23:1-3", "Jude 3" into a location. */
export function parseReferenceQuery(q: string): { book: BookMeta; chapter?: number; from?: number; to?: number } | null {
  const m = /^\s*((?:[1-3]|i{1,3})?\s*[a-z][a-z .]*?)\s*(\d+)?(?:(?:\s*[:.]\s*|\s+)(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/i.exec(q);
  if (!m) return null;
  const book = findBook(m[1]);
  if (!book) return null;
  let chapter = m[2] ? Number(m[2]) : undefined;
  let from = m[3] ? Number(m[3]) : undefined;
  const to = m[4] ? Number(m[4]) : undefined;
  if (book.chapters === 1 && chapter && !from) {
    from = chapter;
    chapter = 1;
  }
  if (chapter && (chapter < 1 || chapter > book.chapters)) return null;
  return { book, chapter, from, to };
}
