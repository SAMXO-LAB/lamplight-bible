import Link from "next/link";
import { refHref } from "@/lib/bible/refs";
import type { Passage } from "@/lib/scripture/passages";
import { VerseActions } from "./VerseActions";

export function PassageList({ passages }: { passages: Passage[] }) {
  return (
    <ol className="space-y-5">
      {passages.map((p, i) => (
        <li key={p.ref} className="rounded-3xl border border-line bg-surface/40 p-7 md:p-9">
          <div className="flex items-baseline gap-4">
            <span className="font-display text-lg text-faint">{String(i + 1).padStart(2, "0")}</span>
            <div className="flex-1">
              <p className="font-serif text-xl leading-relaxed text-ink md:text-[1.45rem] md:leading-[1.65]">{p.text}</p>
              <p className="mt-4 text-sm text-muted"><Link href={refHref(p.ref)} className="hover:text-ink hover:underline">{p.reference}</Link> · {p.translation.abbreviation}</p>
              <div className="mt-5"><VerseActions refId={p.ref} reference={p.reference} text={p.text} abbreviation={p.translation.abbreviation} href={refHref(p.ref)} /></div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
