import { ImageResponse } from "next/og";
import { SceneArt } from "@/components/art/SceneArt";
import { chapterLabel } from "@/lib/bible/books";
import { getChapterExperience } from "@/lib/chapters";
import { ogFonts } from "@/lib/og/fonts";
import { flatten } from "@/lib/og/flatten";

export const revalidate = 604800;

export async function GET(_req: Request, ctx: { params: Promise<{ book: string; chapter: string }> }) {
  const { book, chapter } = await ctx.params;
  const x = getChapterExperience(book.toUpperCase(), Number(chapter));
  if (!x) return new Response("Not found", { status: 404 });
  const title = chapterLabel(x.book, x.chapter);
  const subtitle = x.entry?.title ?? x.book.keyThemes.slice(0, 3).join(" · ");

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Cormorant" }}>
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex" }}>
          {flatten(<SceneArt scene={x.scene} seed={x.seed} anchor="bottom" size={{ width: 1200, height: 630 }} />)}
        </div>
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", background: "linear-gradient(90deg, rgba(10,8,14,0.78) 0%, rgba(10,8,14,0.45) 55%, rgba(10,8,14,0.05) 100%)" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "64px 72px", color: "#fbf3e2", width: "100%" }}>
          <div style={{ fontSize: 22, letterSpacing: 6, textTransform: "uppercase", opacity: 0.8 }}>{`Bible Gallery · ${x.book.name}`}</div>
          <div style={{ fontSize: 104, fontWeight: 600, lineHeight: 1, marginTop: 18 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 44, fontStyle: "italic", fontWeight: 500, marginTop: 14, opacity: 0.9, maxWidth: 900 }}>{subtitle}</div>}
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await ogFonts() },
  );
}
