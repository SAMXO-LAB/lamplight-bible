import "server-only";
import { getChapterText } from "./index";
import { readPassage, type Passage } from "./passage";

export type { Passage };

export const loadPassage = (ref: string): Promise<Passage | null> => readPassage(getChapterText, ref);

export async function loadPassages(refs: string[]): Promise<Passage[]> {
  const out = await Promise.all(refs.map(loadPassage));
  return out.filter((x): x is Passage => Boolean(x));
}
