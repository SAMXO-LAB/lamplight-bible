import { SceneArt } from "@/components/art/SceneArt";
import type { ReactNode } from "react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[80vh] max-w-6xl items-center gap-10 px-5 py-12 md:grid-cols-2 md:px-8">
      <div className="relative hidden aspect-[4/5] overflow-hidden rounded-[28px] md:block">
        <SceneArt scene={{ motif: "road", time: "dawn" }} seed={77} className="h-full w-full" anchor="bottom" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <p className="absolute bottom-8 left-8 right-8 font-display text-3xl italic leading-snug text-[#fbf3e2]">Your highlights, notes and reading journey, kept safe on every device.</p>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="display text-5xl text-ink">{title}</h1>
        <p className="mt-3 font-serif text-lg text-muted">{subtitle}</p>
        <div className="mt-10">{children}</div>
      </div>
    </div>
  );
}

export const inputCls = "w-full rounded-2xl border border-line bg-transparent px-4 py-3.5 text-ink placeholder:text-faint focus:border-ink/40 focus:outline-none";
export const primaryBtn = "w-full rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-bg transition hover:opacity-90 disabled:opacity-50";
