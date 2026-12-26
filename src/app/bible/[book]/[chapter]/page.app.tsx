import { BOOKS } from "@/lib/bible/books";
import { ChapterScreen } from "@/components/app/ChapterScreen";
import { generateMetadata, loadChapter, type Params } from "./ChapterPage";

export { generateMetadata };

/** The phone app carries every chapter with it, so all 1,189 are made when the app is built. */
export const dynamicParams = false;
export function generateStaticParams() {
  return BOOKS.flatMap((b) => Array.from({ length: b.chapters }, (_, i) => ({ book: b.slug, chapter: String(i + 1) })));
}

export default async function ChapterPage({ params }: { params: Params }) {
  return <ChapterScreen {...await loadChapter(params)} />;
}
