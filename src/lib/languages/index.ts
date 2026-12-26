"use client";

import { useEffect, useState } from "react";
import { IN_APP, remote } from "@/lib/app/env";
import { FILM_LANGUAGES, IRV_CREDIT, languageOf, loadChapter as loadIndian } from "@/components/film/languages";

/**
 * The languages the Bible can be read in: English and the Indian languages of the chapter films, and about
 * a thousand more from eBible.org (built by scripts/build-world.py). The world list and its texts are only
 * fetched when someone opens the list or has chosen one of them.
 */

/** One Bible of src/content/world-bibles.json. */
interface WorldEntry {
  id: string;
  /** ISO 639-3 */
  iso: string;
  en: string;
  /** Its own name, where it differs. */
  n?: string;
  /** Title of the translation, copyright line and licence. */
  t: string;
  c: string;
  l: keyof typeof LICENCES;
  /** One bit per book, Genesis first, as hexadecimal. */
  b: string;
  /** The country it is listed under. */
  p?: string;
  /** The voice that can read it aloud (scripts/build-world-voices.mjs). */
  v?: string;
  r?: 1;
}

export interface ReadingLanguage {
  /** What the reader's settings store: "en", "te", or "w:fraLSG". */
  code: string;
  name: string;
  english: string;
  title: string;
  credit: string;
  licence?: { name: string; href: string };
  place: string;
  /** ISO 639-3; two Bibles of one language share it. */
  iso: string;
  /** For the lang attribute, which also chooses the right letter shapes. */
  tag: string;
  rtl: boolean;
  /** Books it has, in the order of BOOK_IDS. */
  books: boolean[];
  count: number;
  /** BCP 47 tag to look for a voice of the device's own with. */
  speech: string;
  /** Bible Comet's own narrator voice for it (components/film/voice.ts), if there is one. */
  voice: string | null;
  /** The word for "Part" on a film's title cards, where it is known. */
  part?: string;
}

export interface LanguageVerse { n: number; text: string }

const LICENCES = {
  pd: { name: "Public domain", href: "https://creativecommons.org/publicdomain/mark/1.0/" },
  by: { name: "CC BY 4.0", href: "https://creativecommons.org/licenses/by/4.0/" },
  "by-sa": { name: "CC BY-SA 4.0", href: "https://creativecommons.org/licenses/by-sa/4.0/" },
  "by-nd": { name: "CC BY-ND 4.0", href: "https://creativecommons.org/licenses/by-nd/4.0/" },
  "by-nc": { name: "CC BY-NC 4.0", href: "https://creativecommons.org/licenses/by-nc/4.0/" },
  "by-nc-nd": { name: "CC BY-NC-ND 4.0", href: "https://creativecommons.org/licenses/by-nc-nd/4.0/" },
  nc: { name: "non-commercial use, with the Bible Society's permission", href: "https://ebible.org/amh/" },
} as const;

const BOOK_IDS = ("GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN "
  + "HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI "
  + "2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV").split(" ");
const MATTHEW = BOOK_IDS.indexOf("MAT");
/** First book of each file; keep in step with PACKS in scripts/build-world.py. */
const PACK_STARTS = ["GEN", "JOS", "JOB", "ISA", "MAT", "ROM"].map((b) => BOOK_IDS.indexOf(b));

/** Letter shapes and voices follow the two-letter tags; the rest use their ISO 639-3 code. */
const TAGS: Record<string, string> = {
  "w:JapKougo": "ja", "w:KorRV": "ko", "w:cmncbs": "zh-Hans", "w:cmn-cu89s": "zh-Hans", "w:cmncbt": "zh-Hant", "w:cmn-cu89t": "zh-Hant",
  "w:urdoucv": "ur", "w:arbnav": "ar", "w:arb-vd": "ar", "w:pesopcb": "fa", "w:pesOPV": "fa", "w:russyn": "ru", "w:srp1868": "sr-Cyrl", "w:srp1865": "sr-Latn",
};

/** Where a language is spoken in more than one way, the one the text is written for. */
const SPEECH: Record<string, string> = { "zh-Hans": "zh-CN", "zh-Hant": "zh-TW", "sr-Cyrl": "sr-RS", "sr-Latn": "sr-RS", por: "pt-BR" };
/** "swh" is "sw" to a browser or phone. */
function speechTag(tag: string) {
  try { return SPEECH[tag] ?? Intl.getCanonicalLocales(tag)[0]; } catch { return tag; }
}

/** Offered first in the list, after English and the Indian languages: the most widely spoken. */
const WIDELY_SPOKEN = ["cmncbs", "cmn-cu89t", "spaRV1909", "arbnav", "poronbv", "fraLSG", "russyn", "urdoucv", "indayt", "deu1951", "JapKougo", "swhonen", "KorRV",
  "turytc", "vieovcb", "pesopcb", "tglulb", "thaKJV", "ita1927", "hausa", "yor", "ibo", "amh", "npioncb", "myajvb", "ukr1871", "polubg", "zul"].map((id) => `w:${id}`);

const ALL_BOOKS = BOOK_IDS.map(() => true);

/** Languages that are part of the page itself. */
const BUILT_IN: ReadingLanguage[] = FILM_LANGUAGES.map((l) => ({
  code: l.code,
  name: l.name,
  // the Indian Revised Version's Urdu is written in Devanagari; "Urdu" itself is on the world list
  english: l.code === "ur" ? "Urdu (Devanagari)" : l.english,
  title: l.code === "en" ? "King James Version, with BSB and WEB" : "Indian Revised Version",
  credit: l.code === "en" ? "" : IRV_CREDIT,
  place: l.code === "en" ? "" : "India",
  iso: l.code === "ur" ? "urd" : l.code,
  tag: l.code,
  rtl: Boolean(l.rtl),
  books: ALL_BOOKS,
  count: 66,
  speech: l.speech,
  voice: l.code,
  part: l.part,
}));

/** 66 bits, padded to 17 hexadecimal digits. */
const bits = (hex: string) => {
  const all = [...hex].flatMap((h) => { const d = parseInt(h, 16); return [d & 8, d & 4, d & 2, d & 1]; });
  return all.slice(all.length - 66).map(Boolean);
};

function fromEntry(e: WorldEntry): ReadingLanguage {
  const books = bits(e.b);
  const code = `w:${e.id}`;
  return {
    code, name: e.n ?? e.en, english: e.en, title: e.t, credit: e.c, licence: LICENCES[e.l], place: e.p ?? "",
    iso: e.iso, tag: TAGS[code] ?? e.iso, rtl: Boolean(e.r), books, count: books.filter(Boolean).length,
    speech: speechTag(TAGS[code] ?? e.iso), voice: e.v ? `mms-${e.v}` : null,
  };
}

let world: Promise<ReadingLanguage[]> | null = null;
/** Every language: English, the Indian languages, the most widely spoken, then the rest from A to Z. */
export function loadLanguages(): Promise<ReadingLanguage[]> {
  world ??= import("@/content/world-bibles.json")
    .then((m) => {
      const all = (m.default as WorldEntry[]).map(fromEntry);
      const first = WIDELY_SPOKEN.flatMap((c) => all.find((l) => l.code === c) ?? []);
      return [...BUILT_IN, ...first, ...all.filter((l) => !WIDELY_SPOKEN.includes(l.code))];
    })
    .catch((e) => { world = null; throw e; });
  return world;
}
/** How many of loadLanguages() come before the A to Z part. */
export const FIRST_LANGUAGES = BUILT_IN.length + WIDELY_SPOKEN.length;

const builtIn = (code: string) => BUILT_IN.find((l) => l.code === code);

/** English, which is always at hand. */
export const ENGLISH = BUILT_IN[0];
/** The language with this code, or null if there is none; rejects when the list cannot be fetched. */
export async function findLanguage(code: string): Promise<ReadingLanguage | null> {
  return builtIn(code) ?? (await loadLanguages()).find((l) => l.code === code) ?? null;
}

/** The language with this code; null while the world list is on its way. An unknown code is English. */
export function useLanguage(code: string): ReadingLanguage | null {
  const here = builtIn(code) ?? (code.startsWith("w:") ? null : BUILT_IN[0]);
  const [found, setFound] = useState<ReadingLanguage | null>(null);
  useEffect(() => {
    if (here) return;
    let live = true;
    loadLanguages()
      .then((all) => { if (live) setFound(all.find((l) => l.code === code) ?? BUILT_IN[0]); })
      .catch(() => { if (live) setFound(BUILT_IN[0]); });
    return () => { live = false; };
  }, [here, code]);
  return here ?? (found && (found.code === code || found.code === "en") ? found : null);
}

export const hasBook = (l: ReadingLanguage, bookId: string) => l.books[BOOK_IDS.indexOf(bookId)] ?? false;

/** "Whole Bible", "New Testament", "12 books"… */
export function coverage(l: ReadingLanguage) {
  if (l.count === 66) return "Whole Bible";
  const nt = l.books.slice(MATTHEW).filter(Boolean).length;
  const ot = l.count - nt;
  if (nt === 27) return ot ? `New Testament + ${ot}` : "New Testament";
  if (ot === MATTHEW && !nt) return "Old Testament";
  return l.count === 1 ? "1 book" : `${l.count} books`;
}

type Pack = Record<string, Record<string, string[]>>;
const packs = new Map<string, Promise<Pack>>();

/** The website keeps opened texts with its service worker; the app keeps them itself, to be read without internet later. */
async function fetchPack(url: string): Promise<Response> {
  if (!IN_APP) return fetch(url);
  const kept = await caches.open("bc-texts").catch(() => null);
  const hit = await kept?.match(url);
  if (hit) return hit;
  const res = await fetch(url);
  if (res.ok) await kept?.put(url, res.clone()).catch(() => {}); // no room is not a reason to show nothing
  return res;
}

/** The verses of one chapter. Empty when this Bible does not have the chapter; rejects when it cannot be fetched. */
export async function loadVerses(l: ReadingLanguage, bookId: string, chapter: number): Promise<LanguageVerse[]> {
  if (!l.code.startsWith("w:")) return loadIndian(languageOf(l.code).code, bookId, chapter);
  if (!hasBook(l, bookId)) return [];
  const book = BOOK_IDS.indexOf(bookId);
  const url = remote(`/texts/world/${l.code.slice(2)}/${PACK_STARTS.findLastIndex((s) => s <= book)}.json.br`);
  if (!packs.has(url)) {
    packs.set(url, fetchPack(url).then((r) => {
      if (!r.ok) throw new Error(`No text at ${url}`);
      return r.json() as Promise<Pack>;
    }));
  }
  try {
    const pack = await packs.get(url)!;
    return (pack[bookId]?.[String(chapter)] ?? []).map((text, i) => ({ n: i + 1, text })).filter((v) => v.text);
  } catch (e) {
    packs.delete(url);
    throw e;
  }
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Languages whose name, own name, country or translation match; names that start with the words come first. */
export function searchLanguages(all: ReadingLanguage[], query: string) {
  const q = fold(query.trim());
  if (!q) return all;
  const rank = (l: ReadingLanguage) => {
    const names = [l.english, l.name].map(fold);
    if (names.some((n) => n === q)) return 0;
    if (names.some((n) => n.startsWith(q))) return 1;
    if (names.some((n) => n.includes(q))) return 2;
    if (fold(l.place).startsWith(q)) return 3;
    return fold(`${l.title} ${l.tag}`).includes(q) ? 4 : 9;
  };
  return all.map((l) => ({ l, r: rank(l) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r).map((x) => x.l);
}
