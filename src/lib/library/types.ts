import type { HighlightColor, ReaderPrefs, ThemeId } from "@/lib/themes";

/** Verse key format: BOOK.CHAPTER.VERSE, e.g. "JHN.3.16" (USFM book code). */
export type VerseKey = string;

interface Base {
  id: string;
  updatedAt: number;
  deleted?: boolean;
}

export interface Highlight extends Base { key: VerseKey; color: HighlightColor }
export interface Bookmark extends Base { bookId: string; chapter: number; verse: number | null; label?: string }
export interface Note extends Base { key: VerseKey; body: string; createdAt: number }
export interface Collection extends Base { name: string; description: string; keys: VerseKey[]; createdAt: number }
export interface HistoryEntry { bookId: string; chapter: number; at: number }
export interface PlanProgress extends Base { planId: string; startedAt: number; completedDays: number[] }

export interface LibraryState {
  version: 1;
  highlights: Record<string, Highlight>;
  bookmarks: Record<string, Bookmark>;
  notes: Record<string, Note>;
  collections: Record<string, Collection>;
  plans: Record<string, PlanProgress>;
  /** Most recent first, capped. */
  history: HistoryEntry[];
  /** "BOOK.CHAPTER" → completed timestamp */
  completed: Record<string, number>;
  /** Local calendar days (YYYY-MM-DD) on which the reader opened or completed a chapter. */
  readingDays: string[];
  theme: ThemeId;
  reader: ReaderPrefs;
  prefsUpdatedAt: number;
}

export function verseKey(bookId: string, chapter: number, verse: number): VerseKey {
  return `${bookId}.${chapter}.${verse}`;
}
export function parseVerseKey(key: VerseKey) {
  const [bookId, c, v] = key.split(".");
  return { bookId, chapter: Number(c), verse: Number(v) };
}
