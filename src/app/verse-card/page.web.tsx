import type { Metadata } from "next";
import { DAILY_VERSES } from "@/content/curated";
import { parseRef, pickDaily } from "@/lib/bible/refs";
import { loadPassage } from "@/lib/scripture/passages";
import { CardPage } from "./CardPage";

export const metadata: Metadata = { title: "Verse card studio", description: "Create beautiful Scripture images for Instagram, WhatsApp and more." };

export default async function VerseCardPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref: q } = await searchParams;
  const ref = q && parseRef(q) ? q : pickDaily(DAILY_VERSES);
  return <CardPage refId={ref} passage={await loadPassage(ref)} />;
}
