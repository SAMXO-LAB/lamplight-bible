"use client";

import { Check, Palette } from "lucide-react";
import { actions, useLibrary } from "@/lib/library/store";
import { THEMES } from "@/lib/themes";
import { Popover } from "./Popover";

export function ThemeSwatches({ onPick, compact }: { onPick?: () => void; compact?: boolean }) {
  const current = useLibrary((s) => s.theme);
  return (
    <div className={`grid gap-2 ${compact ? "grid-cols-5" : "grid-cols-2"}`}>
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => {
            actions.setTheme(t.id);
            onPick?.();
          }}
          aria-pressed={current === t.id}
          title={t.name}
          className={`group flex items-center gap-3 rounded-xl p-2 text-left transition hover:bg-ink/5 ${current === t.id ? "bg-ink/5" : ""}`}
        >
          <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-line" style={{ background: t.swatch[0] }}>
            <span className="font-display text-lg leading-none" style={{ color: t.swatch[1] }}>A</span>
            <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full" style={{ background: t.swatch[2] }} />
            {current === t.id && <Check className="absolute inset-0 m-auto h-4 w-4 opacity-0" aria-hidden />}
          </span>
          {!compact && (
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-ink">{t.name}</span>
              <span className="block truncate text-xs text-muted">{t.mood}</span>
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function ThemePicker() {
  return (
    <Popover label="Choose a theme" trigger={() => <span className="grid h-10 w-10 place-items-center rounded-full text-ink/80 transition hover:bg-ink/5 hover:text-ink"><Palette className="h-[18px] w-[18px]" strokeWidth={1.6} /></span>}>
      {(close) => (
        <div className="w-[min(92vw,30rem)] rounded-2xl border border-line bg-raised p-4 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)]">
          <p className="eyebrow mb-3 px-2">Reading atmosphere</p>
          <ThemeSwatches onPick={close} />
        </div>
      )}
    </Popover>
  );
}
