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
import { _1CH } from "./1CH";
import { _2CH } from "./2CH";
import { EZR } from "./EZR";
import { NEH } from "./NEH";
import { EST } from "./EST";
import { JOB } from "./JOB";
import { PSA } from "./PSA";
import { PRO } from "./PRO";
import { ECC } from "./ECC";
import { SNG } from "./SNG";
import { ISA } from "./ISA";
import { JER } from "./JER";
import { LAM } from "./LAM";
import { EZK } from "./EZK";
import { DAN } from "./DAN";
import { HOS } from "./HOS";
import { JOL } from "./JOL";
import { AMO } from "./AMO";
import { OBA } from "./OBA";
import { JON } from "./JON";
import { MIC } from "./MIC";
import { NAM } from "./NAM";
import { HAB } from "./HAB";
import { ZEP } from "./ZEP";
import { HAG } from "./HAG";
import { ZEC } from "./ZEC";
import { MAL } from "./MAL";
import { MAT } from "./MAT";
import { MRK } from "./MRK";
import { LUK } from "./LUK";
import { JHN } from "./JHN";
import { ACT } from "./ACT";
import { ROM } from "./ROM";
import { _1CO } from "./1CO";
import { _2CO } from "./2CO";
import { GAL } from "./GAL";
import { EPH } from "./EPH";
import { PHP } from "./PHP";
import { COL } from "./COL";
import { _1TH } from "./1TH";
import { _2TH } from "./2TH";
import { _1TI } from "./1TI";
import { _2TI } from "./2TI";
import { TIT } from "./TIT";
import { PHM } from "./PHM";
import { HEB } from "./HEB";
import { JAS } from "./JAS";
import { _1PE } from "./1PE";
import { _2PE } from "./2PE";
import { _1JN } from "./1JN";
import { _2JN } from "./2JN";
import { _3JN } from "./3JN";
import { JUD } from "./JUD";
import { REV } from "./REV";

export * from "./types";

/** Storyboards by USFM book id. Books are added as they are drawn. */
export const STORYBOARDS: Record<string, BookStoryboard> = { GEN, EXO, LEV, NUM, DEU, JOS, JDG, RUT, "1SA": _1SA, "2SA": _2SA, "1KI": _1KI, "2KI": _2KI, "1CH": _1CH, "2CH": _2CH, EZR, NEH, EST, JOB, PSA, PRO, ECC, SNG, ISA, JER, LAM, EZK, DAN, HOS, JOL, AMO, OBA, JON, MIC, NAM, HAB, ZEP, HAG, ZEC, MAL, MAT, MRK, LUK, JHN, ACT, ROM, "1CO": _1CO, "2CO": _2CO, GAL, EPH, PHP, COL, "1TH": _1TH, "2TH": _2TH, "1TI": _1TI, "2TI": _2TI, TIT, PHM, HEB, JAS, "1PE": _1PE, "2PE": _2PE, "1JN": _1JN, "2JN": _2JN, "3JN": _3JN, JUD, REV };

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
