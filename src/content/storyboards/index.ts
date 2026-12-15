import { hash } from "@/lib/chapters";
import type { BookStoryboard, Panel } from "./types";
import { GEN } from "./GEN";
import { EXO } from "./EXO";
import { LEV } from "./LEV";
import { NUM } from "./NUM";
import { DEU } from "./DEU";
import { JOS } from "./JOS";
import { JDG } from "./JDG";
import { RUT } from "./RUT";
import { _1SA } from "./1SA";
import { _2SA } from "./2SA";
import { _1KI } from "./1KI";
import { _2KI } from "./2KI";

export * from "./types";

/** Storyboards by USFM book id. Books are added as they are drawn. */
export const STORYBOARDS: Record<string, BookStoryboard> = { GEN, EXO, LEV, NUM, DEU, JOS, JDG, RUT, "1SA": _1SA, "2SA": _2SA, "1KI": _1KI, "2KI": _2KI };

export interface ChapterStory {
  panels: { verses: string; caption: string; scene: string; seed: number }[];
}

export function getChapterStory(bookId: string, chapter: number): ChapterStory | null {
  const panels: readonly Panel[] | undefined = STORYBOARDS[bookId]?.chapters[chapter];
  if (!panels?.length) return null;
  return { panels: panels.map(([verses, caption, scene], i) => ({ verses, caption, scene, seed: hash(`${bookId}.${chapter}#${i}`) })) };
}

export function storyCoverage() {
  let chapters = 0, scenes = 0;
  for (const b of Object.values(STORYBOARDS)) for (const p of Object.values(b.chapters)) { chapters++; scenes += p.length; }
  return { chapters, scenes };
}
