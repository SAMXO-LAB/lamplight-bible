import "server-only";
import { ApiBibleProvider } from "./apibible";
import { diskLoader, KjvProvider } from "./kjv";
import { passageOf } from "./passage";
import type { ScriptureProvider } from "./types";

export * from "./types";

let primary: ScriptureProvider | null = null;
let fallback: ScriptureProvider | null = null;

/** Whether a licensed NKJV source has been configured. */
export function nkjvConfigured(): boolean {
  return Boolean(process.env.API_BIBLE_KEY && process.env.API_BIBLE_BIBLE_ID && process.env.API_BIBLE_IS_NKJV === "true");
}

/**
 * The scripture provider used across the site.
 * - With API_BIBLE_KEY + API_BIBLE_BIBLE_ID set, text comes from API.Bible (licensed).
 * - Otherwise the public-domain KJV is used and the UI clearly says NKJV is not yet available.
 * Text is never generated or paraphrased.
 */
export function getScripture(): ScriptureProvider {
  if (primary) return primary;
  const key = process.env.API_BIBLE_KEY;
  const id = process.env.API_BIBLE_BIBLE_ID;
  primary = key && id ? new ApiBibleProvider(key, id, process.env.API_BIBLE_IS_NKJV === "true") : getFallback();
  return primary;
}

export function getFallback(): ScriptureProvider {
  return (fallback ??= new KjvProvider(diskLoader));
}

/** Fetch a chapter from the primary provider, falling back to KJV (labelled) if the licensed source fails. */
export async function getChapterText(bookId: string, chapter: number) {
  const p = getScripture();
  const text = await p.getChapter(bookId, chapter);
  if (text || p === getFallback()) return text;
  return getFallback().getChapter(bookId, chapter);
}

/** Fetch a single verse (or range) as plain text, for verse-of-the-day and cards. */
export async function getPassage(bookId: string, chapter: number, from: number, to = from) {
  return passageOf(await getChapterText(bookId, chapter), from, to);
}
