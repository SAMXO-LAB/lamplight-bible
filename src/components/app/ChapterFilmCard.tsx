"use client";

import { Play } from "lucide-react";
import { useEffect, useState } from "react";
import { ChapterFilm, type ChapterFilmProps } from "@/components/film/ChapterFilm";
import { PaintedStill } from "@/components/film/painted/PaintedStill";

/** One row that opens the chapter's film over the whole screen. */
export function ChapterFilmCard({ length, ...film }: ChapterFilmProps & { length: string }) {
  const [open, setOpen] = useState(false);
  // "Watch" on a story, and "Watch the next chapter" at the end of a film, come here with the film asked for.
  useEffect(() => {
    if (window.location.hash !== "#chapter-film") return;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    const id = window.setTimeout(() => setOpen(true), 0);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="app-press app-card mt-4 flex w-full items-center gap-3.5 p-2 text-left">
        <PaintedStill section={film.sections[0]} className="h-16 w-26 shrink-0 rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink">Watch {film.label}</span>
          <span className="block text-[0.85rem] text-muted">{length[0].toUpperCase() + length.slice(1)}, told aloud</span>
        </span>
        <span className="mr-2 grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-ink"><Play className="h-4 w-4 translate-x-px fill-current" aria-hidden /></span>
      </button>
      {open && <ChapterFilm {...film} onClose={() => setOpen(false)} />}
    </>
  );
}
