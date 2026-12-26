import { NextResponse } from "next/server";
import { loadPassages } from "@/lib/scripture/passages";

/** GET /api/passages?refs=JHN.3.16,PSA.23.1-3  →  verse text from the active provider. */
export async function GET(req: Request) {
  const refs = (new URL(req.url).searchParams.get("refs") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 100);
  const passages = await loadPassages(refs);
  return NextResponse.json({ passages }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
