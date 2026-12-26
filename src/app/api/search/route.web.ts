import { NextResponse } from "next/server";
import { cleanQuery } from "@/lib/bible/parseQuery";
import { getChapterText, getScripture } from "@/lib/scripture";
import { searchSite } from "@/lib/search";

/** GET /api/search?q=love&page=2&t=NT  →  everything the search page shows for that query. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = cleanQuery(sp.get("q") ?? "");
  if (!q) return NextResponse.json({ error: "Missing q" }, { status: 400 });
  const t = sp.get("t");
  const result = await searchSite({ scripture: getScripture(), chapterText: getChapterText }, q, Math.max(1, Math.floor(Number(sp.get("page"))) || 1), t === "OT" || t === "NT" ? t : undefined);
  // The same words always give the same answer, so copies near the reader can serve repeat searches.
  return NextResponse.json(result, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
