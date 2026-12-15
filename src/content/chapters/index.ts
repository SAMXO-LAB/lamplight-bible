import type { BookChapters } from "./types";
import * as OT from "./ot";
import * as NT from "./nt";

/** Registry of editorial chapter guides, keyed by USFM book id. */
export const CHAPTER_GUIDES: Record<string, BookChapters> = {
  GEN: OT.GEN, EXO: OT.EXO, RUT: OT.RUT, "1SA": OT.SA1, PSA: OT.PSA, PRO: OT.PRO, ECC: OT.ECC,
  ISA: OT.ISA, JER: OT.JER, LAM: OT.LAM, EZK: OT.EZK, DAN: OT.DAN, JON: OT.JON, MIC: OT.MIC,
  MAT: NT.MAT, MRK: NT.MRK, LUK: NT.LUK, JHN: NT.JHN, ACT: NT.ACT, ROM: NT.ROM, "1CO": NT.CO1,
  EPH: NT.EPH, PHP: NT.PHP, HEB: NT.HEB, JAS: NT.JAS, "1JN": NT.JN1, REV: NT.REV,
};

export * from "./types";
