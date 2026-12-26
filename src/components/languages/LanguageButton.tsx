"use client";

import { ChevronDown, Languages } from "lucide-react";
import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import type { ReadingLanguage } from "@/lib/languages";
import { LanguageList } from "./LanguageList";

/** Shows the language in use and opens the list of all of them. */
export function LanguageButton({ language, onPick, bookId, bookName, large }: {
  language: ReadingLanguage | null;
  onPick: (l: ReadingLanguage) => void;
  bookId?: string;
  bookName?: string;
  large?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Language: ${language?.english ?? "loading"}. Change`}
        className={`inline-flex items-center rounded-full border border-line text-ink transition hover:border-ink/40 ${large ? "w-full gap-3 bg-raised px-4 py-3 text-base" : "gap-1.5 px-3 py-2 text-xs font-medium"}`}>
        <Languages className={`shrink-0 text-muted ${large ? "h-4 w-4" : "h-3.5 w-3.5"}`} strokeWidth={1.6} aria-hidden />
        <span className={large ? "flex-1 truncate text-left" : "max-w-[11rem] truncate"} lang={language?.tag}>{language?.name ?? "…"}</span>
        <ChevronDown className={`shrink-0 text-muted ${large ? "h-4 w-4" : "h-3.5 w-3.5"}`} strokeWidth={1.8} aria-hidden />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Choose a language">
        <LanguageList current={language?.code ?? "en"} bookId={bookId} bookName={bookName} onPick={(l) => { onPick(l); setOpen(false); }} />
      </Sheet>
    </>
  );
}

/** Where a text comes from and what its licence is. */
export function LanguageCredit({ language: l }: { language: ReadingLanguage }) {
  return (
    <>
      {l.english}: {l.title}{l.credit && l.credit !== l.title ? `. ${l.credit}` : ""}
      {l.licence && <>. <a href={l.licence.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">{l.licence.name}</a></>}.
    </>
  );
}
