"use client";

/** Goes up to a verse of the chapter on screen without adding a step for Back. */
export function VerseLink({ n, children }: { n: number; children: string }) {
  return (
    <button type="button" onClick={() => document.getElementById(`v${n}`)?.scrollIntoView({ behavior: "smooth", block: "center" })} className="app-press text-left font-serif text-[1.08rem] leading-snug">
      <span className="mr-1.5 font-sans text-[0.8rem] font-semibold text-accent">{n}</span>{children}
    </button>
  );
}
