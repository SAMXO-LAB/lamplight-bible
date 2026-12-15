import "server-only";
import { parseRef, formatRef } from "@/lib/bible/refs";
import { getPassage } from "./index";
import type { TranslationInfo } from "./types";

export interface Passage {
  ref: string;
  reference: string;
  text: string;
  translation: TranslationInfo;
}

export async function loadPassage(ref: string): Promise<Passage | null> {
  const r = parseRef(ref);
  if (!r) return null;
  const p = await getPassage(r.book.id, r.chapter, r.from, r.to);
  if (!p || !p.text) return null;
  return { ref, reference: formatRef(r), text: p.text, translation: p.translation };
}

export async function loadPassages(refs: string[]): Promise<Passage[]> {
  const out = await Promise.all(refs.map(loadPassage));
  return out.filter((x): x is Passage => Boolean(x));
}
