"use client";

import { useRouter } from "next/navigation";
import { LanguageList } from "@/components/languages/LanguageList";
import { actions, useLibrary } from "@/lib/library/store";
import { hasBook } from "@/lib/languages";

/** Picking a language here opens the Bible in it, at John 1 where it has John. */
export function ReadIn() {
  const router = useRouter();
  const current = useLibrary((s) => s.reader.language) ?? "en";
  return (
    <LanguageList page current={current} onPick={(l) => {
      actions.setReader({ language: l.code });
      const [, slug] = [["JHN", "john"], ["LUK", "luke"], ["MRK", "mark"], ["MAT", "matthew"], ["GEN", "genesis"], ["RUT", "ruth"], ["JON", "jonah"]].find(([id]) => hasBook(l, id)) ?? ["", "john"];
      router.push(`/bible/${slug}/1`);
    }} />
  );
}
