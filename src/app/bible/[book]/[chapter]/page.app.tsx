import { BOOKS } from "@/lib/bible/books";
import ChapterPage, { generateMetadata } from "./ChapterPage";

export { generateMetadata };
export default ChapterPage;

/** The phone app carries every chapter with it, so all 1,189 are made when the app is built. */
export const dynamicParams = false;
export function generateStaticParams() {
  return BOOKS.flatMap((b) => Array.from({ length: b.chapters }, (_, i) => ({ book: b.slug, chapter: String(i + 1) })));
}
