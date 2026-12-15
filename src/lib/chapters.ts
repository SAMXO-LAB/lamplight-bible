import { allChapters, BOOK_BY_ID, type BookMeta } from "@/lib/bible/books";
import { CHAPTER_GUIDES, type ArtStatus, type ChapterEntry, type ContentStatus, type SceneSpec, type SceneTime } from "@/content/chapters";

/**
 * The chapter-experience content system.
 *
 * Every one of the 1,189 chapters resolves to a ChapterExperience. Chapters with
 * an editorial guide get their authored content; the rest are explicitly marked
 * `contentStatus: "missing"` and `art.status: "needed"` so the UI and the admin
 * dashboard never pretend they are finished.
 */

export interface ChapterExperience {
  id: string; // GEN.1
  book: BookMeta;
  chapter: number;
  entry: ChapterEntry | null;
  contentStatus: ContentStatus;
  art: { status: ArtStatus; src?: string; alt?: string; artist?: string; license?: string };
  scene: SceneSpec;
  seed: number;
  brief: string;
}

export function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const TIMES: SceneTime[] = ["dawn", "day", "dusk", "night", "dawn", "day"];

export function getChapterExperience(bookId: string, chapter: number): ChapterExperience | null {
  const book = BOOK_BY_ID.get(bookId);
  if (!book || chapter < 1 || chapter > book.chapters) return null;
  const id = `${bookId}.${chapter}`;
  const entry = CHAPTER_GUIDES[bookId]?.[chapter] ?? null;
  const seed = hash(id);
  const scene: SceneSpec = entry?.scene ?? { motif: "none", time: TIMES[seed % TIMES.length], water: seed % 3 === 0 };
  return {
    id,
    book,
    chapter,
    entry,
    contentStatus: entry?.status ?? "missing",
    art: entry?.art ?? { status: "needed" },
    scene,
    seed,
    brief:
      entry?.brief ??
      `${book.name} ${chapter}: illustration brief not yet written. Read the chapter and depict its central scene in the site's fine-art style (classical composition, cinematic light, watercolour texture).`,
  };
}

export function allChapterExperiences(): ChapterExperience[] {
  return allChapters().map(({ book, chapter }) => getChapterExperience(book.id, chapter)!);
}

export function coverageStats() {
  const all = allChapterExperiences();
  const count = (f: (c: ChapterExperience) => boolean) => all.filter(f).length;
  return {
    total: all.length,
    guides: count((c) => c.contentStatus !== "missing"),
    guidesReviewed: count((c) => c.contentStatus === "reviewed" || c.contentStatus === "published"),
    artApproved: count((c) => c.art.status === "approved"),
    artInProgress: count((c) => c.art.status === "commissioned" || c.art.status === "in_review"),
    artNeeded: count((c) => c.art.status === "needed"),
  };
}

export function parseChapterId(id: string) {
  const [bookId, c] = id.split(".");
  const book = BOOK_BY_ID.get(bookId);
  return book ? { book, chapter: Number(c) } : null;
}
