import Link from "next/link";
import { getScripture } from "@/lib/scripture";
import { NoticeClose } from "./NoticeClose";

/**
 * Site-wide, honest statement of which translation is being displayed. It can be closed;
 * the choice is remembered and applied before first paint (see themeInit in layout.tsx),
 * and every verse still carries its translation badge.
 */
export function TranslationNotice() {
  const info = getScripture().info;
  if (info.isNKJV) return null;
  return (
    <div data-chrome className="translation-notice relative border-b border-line bg-surface/70 text-center text-[0.76rem] leading-snug text-muted">
      <p className="mx-auto max-w-7xl truncate px-10 py-2 sm:hidden">
        Reading the <span className="text-ink">{info.abbreviation}</span>{info.publicDomain ? ", public domain" : ""} ·{" "}
        <Link href="/about#licensing" className="underline decoration-line underline-offset-4 hover:text-ink">Why?</Link>
      </p>
      <p className="mx-auto hidden max-w-7xl px-10 py-1.5 sm:block">
        Scripture is shown in the <span className="text-ink">{info.name} ({info.abbreviation})</span>{info.publicDomain ? ", which is in the public domain" : ""}. NKJV will appear once a licensed source is connected.{" "}
        <Link href="/about#licensing" className="underline decoration-line underline-offset-4 hover:text-ink">Why?</Link>
      </p>
      <NoticeClose />
    </div>
  );
}
