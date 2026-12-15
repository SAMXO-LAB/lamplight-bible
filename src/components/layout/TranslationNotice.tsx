import Link from "next/link";
import { getScripture } from "@/lib/scripture";

/** Site-wide, honest statement of which translation is being displayed. */
export function TranslationNotice() {
  const info = getScripture().info;
  if (info.isNKJV) return null;
  return (
    <div data-chrome className="border-b border-line bg-surface/70 text-center text-[0.78rem] leading-snug text-muted">
      <p className="mx-auto max-w-7xl px-5 py-2">
        <span className="font-medium text-ink">NKJV text is not yet available.</span> Until a licensed NKJV source is connected, Scripture appears in the{" "}
        <span className="text-ink">{info.name} ({info.abbreviation})</span>, {info.publicDomain ? "which is in the public domain" : "used by permission"}.{" "}
        <Link href="/about#licensing" className="underline decoration-line underline-offset-4 hover:text-ink">Why?</Link>
      </p>
    </div>
  );
}
