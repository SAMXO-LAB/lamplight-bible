import { NextResponse } from "next/server";
import { getLocalChapter } from "@/lib/scripture/kjv";

/** GET /api/chapter/bsb/JHN/3 → a chapter in one of the bundled public-domain translations (bsb, web, kjv). */
export async function GET(_req: Request, { params }: { params: Promise<{ t: string; book: string; chapter: string }> }) {
  const { t, book, chapter } = await params;
  const code = t.toLowerCase();
  if (code !== "bsb" && code !== "web" && code !== "kjv") return NextResponse.json({ error: "Unknown translation" }, { status: 404 });
  const text = await getLocalChapter(code, book.toUpperCase(), Number(chapter));
  if (!text) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(text, { headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" } });
}
