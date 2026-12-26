"use client";

import { Heart, ImageDown, Share2 } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";
import { useSavedVerse } from "@/components/verse/useSaveVerse";
import { shareOrCopy } from "@/components/verse/VerseActions";
import { publicUrl } from "@/lib/app/env";
import { refHref } from "@/lib/bible/refs";

interface Passage { ref: string; reference: string; text: string; translation: { abbreviation: string } }

/** Phone app only: chosen verses. A tap on one opens its chapter. */
export function VerseList({ intro, passages }: { intro?: string; passages: Passage[] }) {
  return (
    <div className="app-page">
      {intro && <p className="mb-4 mt-1 px-1 text-[0.95rem] leading-relaxed text-muted">{intro}</p>}
      <ul className="space-y-3">{passages.map((p) => <Verse key={p.ref} p={p} />)}</ul>
    </div>
  );
}

function Verse({ p }: { p: Passage }) {
  const toast = useToast();
  const { saved, toggle } = useSavedVerse(p.ref);
  return (
    <li className="app-card">
      <Link href={refHref(p.ref)} className="app-press block px-4 pt-4 font-serif text-[1.15rem] leading-relaxed text-ink">{p.text}</Link>
      <div className="flex items-center pb-1 pl-4 pr-1.5">
        <span className="flex-1 text-[0.88rem] font-semibold text-accent">{p.reference}</span>
        <button type="button" aria-label={saved ? "Remove from Saved" : "Save"} aria-pressed={saved} onClick={() => toast(toggle() ? "Saved" : "Removed from Saved")} className="app-icon text-muted!"><Heart className={`h-[19px] w-[19px] ${saved ? "fill-current text-accent" : ""}`} strokeWidth={1.8} /></button>
        <Link href={`/verse-card?ref=${encodeURIComponent(p.ref)}`} aria-label="Make a verse card" className="app-icon text-muted!"><ImageDown className="h-[19px] w-[19px]" strokeWidth={1.8} /></Link>
        <button type="button" aria-label="Share" onClick={() => shareOrCopy(`“${p.text}” — ${p.reference} (${p.translation.abbreviation})`, publicUrl(refHref(p.ref)), toast)} className="app-icon text-muted!"><Share2 className="h-[19px] w-[19px]" strokeWidth={1.8} /></button>
      </div>
    </li>
  );
}
