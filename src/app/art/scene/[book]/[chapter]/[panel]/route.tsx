import { CartoonScene } from "@/components/story/cartoon/CartoonScene";
import { getChapterStory } from "@/content/storyboards";
import { getBook } from "@/lib/bible/books";
import { svgMarkup } from "@/lib/svg/serialize";

/**
 * A still picture-story frame as a standalone SVG image. Used for thumbnails, where an
 * <img> is far lighter than inline SVG: the browser decodes it once and never repaints it.
 */
export const dynamic = "force-static";

export async function GET(_req: Request, { params }: { params: Promise<{ book: string; chapter: string; panel: string }> }) {
  const { book, chapter, panel } = await params;
  const b = getBook(book);
  const p = b && getChapterStory(b.id, Number(chapter))?.panels[Number(panel.replace(/\.svg$/, ""))];
  if (!p) return new Response("Not found", { status: 404 });
  const svg = svgMarkup(<CartoonScene scene={p.scene} seed={p.seed} still />).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" } });
}
