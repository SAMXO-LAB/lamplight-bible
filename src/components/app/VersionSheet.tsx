"use client";

import { Check } from "lucide-react";
import { LanguageList } from "@/components/languages/LanguageList";
import { Sheet } from "@/components/ui/Sheet";
import { hasBook, useLanguage } from "@/lib/languages";
import { actions, useLibrary } from "@/lib/library/store";
import type { TranslationChoice } from "@/lib/themes";
import { Toggle } from "./ui";

const ENGLISH: { id: TranslationChoice; short: string; name: string }[] = [
  { id: "default", short: "KJV", name: "King James Version" },
  { id: "bsb", short: "BSB", name: "Berean Standard Bible" },
  { id: "web", short: "WEB", name: "World English Bible" },
];

/** The Bible being read, in a word or two: "KJV", or the language's own name. */
export function useVersionName() {
  const code = useLibrary((s) => s.reader.language) ?? "en";
  const choice = useLibrary((s) => s.reader.translation) ?? "default";
  const lang = useLanguage(code);
  return code === "en" ? ENGLISH.find((e) => e.id === choice)!.short : lang?.name ?? "…";
}

/** One place to choose the Bible to read: three in English, then every other language. */
export function VersionSheet({ open, onClose, bookId, bookName }: { open: boolean; onClose: () => void; bookId?: string; bookName?: string }) {
  const code = useLibrary((s) => s.reader.language) ?? "en";
  const choice = useLibrary((s) => s.reader.translation) ?? "default";
  const parallel = useLibrary((s) => Boolean(s.reader.parallel));
  const lang = useLanguage(code);
  return (
    <Sheet open={open} onClose={onClose} title="Bible to read">
      <div className="app-card divide-y divide-line overflow-hidden">
        {ENGLISH.map((e) => {
          const on = code === "en" && choice === e.id;
          return (
            <button key={e.id} type="button" aria-pressed={on} onClick={() => { actions.setReader({ translation: e.id, language: "en" }); onClose(); }} className="app-row">
              <span className="w-10 text-[0.95rem] font-semibold text-accent">{e.short}</span>
              <span className="flex-1 text-[1rem] text-ink">{e.name}</span>
              {on && <Check className="h-5 w-5 text-accent" aria-hidden />}
            </button>
          );
        })}
      </div>
      {code !== "en" && lang && (!bookId || hasBook(lang, bookId)) && (
        <div className="app-card mt-3 overflow-hidden"><Toggle label="Show English under each verse" on={parallel} onChange={(v) => actions.setReader({ parallel: v })} /></div>
      )}
      <h3 className="mb-2 mt-6 px-1 text-[0.82rem] font-medium text-muted">Other languages</h3>
      <LanguageList current={code} bookId={bookId} bookName={bookName} onPick={(l) => { actions.setReader({ language: l.code }); onClose(); }} />
    </Sheet>
  );
}
