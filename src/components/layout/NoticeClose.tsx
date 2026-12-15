"use client";

import { X } from "lucide-react";

export function NoticeClose() {
  return (
    <button type="button" aria-label="Close this notice" onClick={() => { try { localStorage.setItem("bg:notice-off", "1"); } catch {} document.documentElement.setAttribute("data-notice-off", ""); }}
      className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-ink/5 hover:text-ink">
      <X className="h-3.5 w-3.5" strokeWidth={1.8} />
    </button>
  );
}
