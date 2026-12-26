/**
 * Timing of a chapter film. The film tells the whole chapter: a title card, then for each storyboard
 * section a short explanation followed by every verse in it, each verse a "beat" with its own camera
 * shots, then the Bible Comet end card.
 * Kept free of React so the server page can print the running time next to the chapter title.
 */
export const TITLE_SECONDS = 5;
export const END_SECONDS = 8;
/** A new section fades in over the one before it. */
export const SECTION_FADE = 0.7;

export interface FilmSection {
  verses: string;
  caption: string;
  scene: string;
  seed: number;
}

export interface FilmVerse {
  n: number;
  text: string;
}

export interface Beat {
  i: number;
  kind: "title" | "caption" | "verse" | "end";
  /** Section index; -1 for the title card, sections.length for the end card. */
  sec: number;
  start: number;
  dur: number;
  text?: string;
  n?: number;
}

export interface Timeline {
  beats: Beat[];
  total: number;
  /** Start time of each section, then of the end card. */
  sectionStarts: number[];
}

/** Characters a narrator reads a second: English, and the Indian scripts (which pack more sound into each letter). */
export const ENGLISH_READ_RATE = 15.5;
export const INDIC_READ_RATE = 11.5;
/** The same for any other text, by how much its letters say: one Chinese sign is a syllable or more. */
export function readRate(text: string) {
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Hangul}\p{Script=Ethiopic}\p{Script=Yi}]/u.test(text)) return 5;
  return /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u.test(text) ? 13.5 : INDIC_READ_RATE;
}

/** About how long a narrator takes to read a line, at an unhurried pace. */
export function readSeconds(text: string, rate = ENGLISH_READ_RATE) {
  return Math.max(3.4, 0.9 + text.length / rate);
}

/** KJV marks words the translators supplied with [brackets]; they are read and shown as plain words. */
export const cleanVerse = (s: string) => s.replace(/[[\]]/g, "").replace(/\s+/g, " ").trim();

/**
 * `silentCaptions`: the part explanations are not narrated (a film in a language they are not written in).
 * `rate`: characters read a second, for the verses.
 */
export function buildTimeline(sections: FilmSection[], verses: FilmVerse[], silentCaptions = false, rate = ENGLISH_READ_RATE): Timeline {
  const starts = sections.map((s) => parseInt(s.verses, 10) || 1);
  // every verse belongs to the last section that starts at or before it
  const bySection: FilmVerse[][] = sections.map(() => []);
  for (const v of verses) {
    let k = 0;
    for (let j = 0; j < starts.length; j++) if (starts[j] <= v.n) k = j;
    bySection[k]?.push(v);
  }
  const beats: Beat[] = [];
  let t = 0;
  const push = (b: Omit<Beat, "i" | "start">) => { beats.push({ ...b, i: beats.length, start: t }); t += b.dur; };
  push({ kind: "title", sec: -1, dur: TITLE_SECONDS });
  const sectionStarts: number[] = [];
  sections.forEach((s, k) => {
    sectionStarts.push(t);
    push({ kind: "caption", sec: k, text: s.caption, dur: silentCaptions ? 3.6 : Math.max(4.2, readSeconds(s.caption) + 0.6) });
    for (const v of bySection[k]) {
      const text = cleanVerse(v.text);
      push({ kind: "verse", sec: k, text, n: v.n, dur: readSeconds(text, rate) });
    }
    // without the chapter text, hold each section a little longer
    if (!bySection[k].length) { beats[beats.length - 1].dur += 4; t += 4; }
  });
  sectionStarts.push(t);
  push({ kind: "end", sec: sections.length, dur: END_SECONDS });
  return { beats, total: t, sectionStarts };
}

/** The beat playing at time t. */
export function beatAt(beats: Beat[], t: number) {
  let lo = 0, hi = beats.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (beats[mid].start <= t) lo = mid; else hi = mid - 1;
  }
  return beats[lo];
}

export function clock(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** "about 6 min" for a badge. */
export function roughLength(seconds: number) {
  return seconds < 90 ? `${Math.round(seconds)} sec` : `about ${Math.round(seconds / 60)} min`;
}
