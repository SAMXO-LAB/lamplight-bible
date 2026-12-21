import type { FilmVideo } from "@/components/film/ChapterFilm";

/**
 * Finished video files for chapters, keyed "BOOK.chapter" (USFM book id).
 * A chapter listed here shows its video; every other chapter plays the film drawn from its storyboard.
 *
 * To add one: export a 16:9 MP4 (H.264 + AAC, ideally under 15 MB), put it and a poster frame in
 * public/videos/, and add a line below.
 */
export const CHAPTER_VIDEOS: Record<string, FilmVideo> = {
  "GEN.1": { src: "/videos/genesis-1.mp4", poster: "/videos/genesis-1.jpg" },
};

export function getChapterVideo(bookId: string, chapter: number): FilmVideo | undefined {
  return CHAPTER_VIDEOS[`${bookId}.${chapter}`];
}
