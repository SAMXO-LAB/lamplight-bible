import { CHRISTMAS_PICTURES } from "@/components/home/christmas";
import { GET } from "./route.web";

export { GET };
export const dynamic = "force-static";

/** The app only carries the pictures its home page shows. */
export function generateStaticParams() {
  return CHRISTMAS_PICTURES.map(({ slug, chapter, panel }) => ({ book: slug, chapter: String(chapter), panel: `${panel}.svg` }));
}
