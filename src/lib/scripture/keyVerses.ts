/**
 * Key verses: single verses that readers most often treasure, memorise and return to.
 * The reader sets them in gold. The list is by book, chapter and verse, so it works in every translation.
 * Keep it to single verses (no whole chapters), roughly a few per book at most.
 */
const LIST: Record<string, string> = {
  GEN: "1:1 1:27 2:7 12:2 15:6 50:20",
  EXO: "3:14 14:14 20:3 33:14",
  LEV: "19:18",
  NUM: "6:24 6:25 6:26",
  DEU: "6:4 6:5 31:6 31:8",
  JOS: "1:8 1:9 24:15",
  RUT: "1:16",
  "1SA": "16:7",
  "2SA": "22:31",
  "1KI": "19:12",
  "1CH": "16:11 16:34",
  "2CH": "7:14",
  NEH: "8:10",
  EST: "4:14",
  JOB: "1:21 19:25",
  PSA: "1:1 1:2 16:11 19:1 19:14 23:1 23:4 23:6 27:1 34:8 37:4 46:1 46:10 51:10 55:22 90:12 91:1 91:11 103:12 118:24 119:11 119:105 121:1 121:2 127:1 139:14 145:18 147:3",
  PRO: "3:5 3:6 4:23 9:10 16:3 16:9 18:10 22:6 27:17 31:30",
  ECC: "3:1 3:11 12:13",
  SNG: "8:6 8:7",
  ISA: "6:8 7:14 9:6 26:3 40:8 40:29 40:31 41:10 43:2 53:5 53:6 55:8 55:9 61:1",
  JER: "1:5 17:7 29:11 29:13 31:3 33:3",
  LAM: "3:22 3:23",
  EZK: "36:26",
  DAN: "3:17 3:18 12:3",
  HOS: "6:6",
  JOL: "2:28",
  AMO: "5:24",
  JON: "2:9",
  MIC: "6:8",
  NAM: "1:7",
  HAB: "2:4 3:17 3:18",
  ZEP: "3:17",
  ZEC: "4:6",
  MAL: "3:10",
  MAT: "4:4 5:9 5:14 5:16 6:21 6:33 6:34 7:7 7:12 11:28 11:29 16:26 19:26 22:37 22:39 28:19 28:20",
  MRK: "8:36 9:23 10:27 10:45 12:30 16:15",
  LUK: "1:37 2:11 2:14 6:31 9:23 19:10 23:34",
  JHN: "1:1 1:14 3:16 3:17 8:12 8:32 10:10 10:11 11:25 13:34 14:1 14:6 14:27 15:5 15:13 16:33",
  ACT: "1:8 2:38 4:12 16:31 20:35",
  ROM: "1:16 3:23 5:1 5:8 6:23 8:1 8:18 8:28 8:31 8:38 8:39 10:9 10:17 12:1 12:2 12:12 15:13",
  "1CO": "2:9 10:13 13:4 13:7 13:13 15:57 16:14",
  "2CO": "4:18 5:7 5:17 12:9",
  GAL: "2:20 5:1 5:22 5:23 6:9",
  EPH: "2:8 2:9 2:10 3:20 4:32 6:10",
  PHP: "1:6 1:21 4:6 4:7 4:8 4:13 4:19",
  COL: "3:2 3:17 3:23",
  "1TH": "5:16 5:17 5:18",
  "2TI": "1:7 3:16",
  HEB: "4:12 4:16 11:1 11:6 12:1 12:2 13:5 13:8",
  JAS: "1:5 1:17 1:22 4:8",
  "1PE": "2:9 5:7",
  "1JN": "1:9 3:1 4:8 4:18 4:19",
  REV: "3:20 21:4 22:13",
};

const KEY = new Set<string>(
  Object.entries(LIST).flatMap(([book, refs]) => refs.split(/\s+/).filter(Boolean).map((r) => `${book}.${r.replace(":", ".")}`)),
);

/** Is this verse one of the key verses set in gold? */
export function isKeyVerse(bookId: string, chapter: number, verse: number) {
  return KEY.has(`${bookId}.${chapter}.${verse}`);
}

/** All key verses of a chapter, by verse number. */
export function keyVersesOf(bookId: string, chapter: number): Set<number> {
  const out = new Set<number>();
  const prefix = `${bookId}.${chapter}.`;
  for (const k of KEY) if (k.startsWith(prefix)) out.add(Number(k.slice(prefix.length)));
  return out;
}

export const KEY_VERSE_COUNT = KEY.size;
