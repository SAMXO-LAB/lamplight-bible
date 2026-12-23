"use client";

import Link from "next/link";
import { Copy, Heart, ImageDown, Share2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { useSavedVerse } from "./useSaveVerse";
import { copyText } from "@/lib/clipboard";

export async function shareOrCopy(text: string, url: string, toast: (t: string) => void) {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ text, url });
      return;
    } catch {
      /* cancelled */
      return;
    }
  }
  toast((await copyText(`${text}\n${url}`)) ? "Link copied to clipboard" : "Could not copy on this device");
}

export function VerseActions({ refId, reference, text, abbreviation, href, tone = "ink" }: { refId: string; reference: string; text: string; abbreviation: string; href: string; tone?: "ink" | "light" | "quiet" }) {
  const toast = useToast();
  const { saved, toggle } = useSavedVerse(refId);
  const full = `“${text}” — ${reference} (${abbreviation})`;
  const base = tone === "light" ? "border-white/25 text-white hover:bg-white/10" : tone === "quiet" ? "border-transparent text-muted hover:bg-ink/5 hover:text-ink" : "border-line text-ink hover:bg-ink/5";
  const btn = `inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${base}`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={btn} onClick={() => shareOrCopy(full, new URL(href, window.location.origin).toString(), toast)}>
        <Share2 className="h-4 w-4" strokeWidth={1.5} /> Share
      </button>
      <button type="button" className={btn} onClick={async () => { toast((await copyText(full)) ? "Verse copied" : "Could not copy on this device"); }}>
        <Copy className="h-4 w-4" strokeWidth={1.5} /> Copy
      </button>
      <button type="button" className={btn} aria-pressed={saved} onClick={() => toast(toggle() ? "Saved to your library" : "Removed from saved verses")}>
        <Heart className={`h-4 w-4 ${saved ? "fill-current text-accent" : ""}`} strokeWidth={1.5} /> {saved ? "Saved" : "Save"}
      </button>
      <Link href={`/verse-card?ref=${encodeURIComponent(refId)}`} className={btn}>
        <ImageDown className="h-4 w-4" strokeWidth={1.5} /> Create image
      </Link>
    </div>
  );
}
