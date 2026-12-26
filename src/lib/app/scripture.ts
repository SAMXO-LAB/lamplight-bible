import { searchSite, type Testament } from "@/lib/search";
import { cachedLoader, KjvProvider, readChapter, type LocalCode, type RawBook } from "@/lib/scripture/local";
import { readPassage, type Passage } from "@/lib/scripture/passage";

/**
 * What the website's /api routes do, done on the phone: the app carries the three English
 * translations as files (scripts/app-web.mjs puts them there), so nothing here needs the internet.
 */
const load = cachedLoader(async (code, bookId) => {
  const res = await fetch(`/scripture/${code}/${bookId}.json`);
  if (!res.ok) throw new Error(`No ${code} text for ${bookId}`);
  return res.json() as Promise<RawBook>;
});
const kjv = new KjvProvider(load);
const chapterText = (bookId: string, chapter: number) => kjv.getChapter(bookId, chapter);

export const chapter = (code: LocalCode, bookId: string, n: number) => readChapter(load, code, bookId, n);

export async function passages(refs: string[]): Promise<Passage[]> {
  const out = await Promise.all(refs.map((r) => readPassage(chapterText, r)));
  return out.filter((x): x is Passage => Boolean(x));
}

export const search = (q: string, page: number, testament?: Testament) => searchSite({ scripture: kjv, chapterText }, q, page, testament);
