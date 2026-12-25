"use client";

import { Play } from "lucide-react";
import { startTour } from "./tour";

export function TourButton() {
  return (
    <button type="button" onClick={startTour} className="inline-flex items-center gap-2.5 rounded-full bg-accent px-6 py-3 text-[0.95rem] font-medium text-accent-ink transition hover:brightness-105">
      <Play className="h-4 w-4 fill-current" aria-hidden /> Take the tour
    </button>
  );
}
