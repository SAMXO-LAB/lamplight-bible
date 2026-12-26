import { IN_APP } from "@/lib/app/env";
import type { SearchResponse, Testament } from "@/lib/search";
import type { ChapterText } from "@/lib/scripture/types";
import type { Passage } from "@/lib/scripture/passage";

/** Scripture asked for by the page itself: from the website's /api, or from the files inside the phone app. */

async function api<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

/** A chapter in one of the bundled English translations. */
export async function fetchChapter(code: "kjv" | "bsb" | "web", bookId: string, chapter: number): Promise<ChapterText> {
  if (!IN_APP) return api(`/api/chapter/${code}/${bookId}/${chapter}`);
  const text = await (await import("@/lib/app/scripture")).chapter(code, bookId, chapter);
  if (!text) throw new Error("Not found");
  return text;
}

/** At most 80 references at a time. */
export async function fetchPassages(refs: string[]): Promise<Passage[]> {
  if (IN_APP) return (await import("@/lib/app/scripture")).passages(refs);
  return (await api<{ passages: Passage[] }>(`/api/passages?refs=${encodeURIComponent(refs.join(","))}`)).passages;
}

export async function fetchSearch(q: string, page: number, testament?: Testament): Promise<SearchResponse> {
  if (IN_APP) return (await import("@/lib/app/scripture")).search(q, page, testament);
  return api(`/api/search?${new URLSearchParams({ q, ...(page > 1 ? { page: String(page) } : {}), ...(testament ? { t: testament } : {}) })}`);
}
