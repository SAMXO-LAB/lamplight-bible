"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { Check, Palette } from "lucide-react";
import { actions, useLibrary } from "@/lib/library/store";
import { THEMES, type ThemeDef, type ThemeId } from "@/lib/themes";
import { Popover } from "./Popover";
import { Sheet } from "./Sheet";

type VTDocument = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

/**
 * Switch theme with a soft circular reveal that grows from the tap, where the browser
 * supports view transitions; elsewhere the colours cross-fade (see body transition in globals.css).
 */
export function applyTheme(id: ThemeId, e?: { clientX: number; clientY: number }) {
  const doc = document as VTDocument;
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!doc.startViewTransition || reduce || root.dataset.theme === id) {
    actions.setTheme(id);
    return;
  }
  const x = e?.clientX ?? window.innerWidth / 2;
  const y = e?.clientY ?? 0;
  root.style.setProperty("--vt-x", `${x}px`);
  root.style.setProperty("--vt-y", `${y}px`);
  root.style.setProperty("--vt-r", `${Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))}px`);
  root.dataset.themeSwitch = "";
  try {
    doc.startViewTransition(() => actions.setTheme(id)).finished.finally(() => delete root.dataset.themeSwitch);
  } catch {
    delete root.dataset.themeSwitch;
    actions.setTheme(id);
  }
}

/** A tiny page drawn in the theme's own colours. */
function Preview({ t }: { t: ThemeDef }) {
  const [bg, ink, accent] = t.swatch;
  return (
    <span className="relative block aspect-[16/10] w-full overflow-hidden rounded-[10px]" style={{ background: bg }}>
      <span className="absolute inset-0" style={{ background: t.dark ? `radial-gradient(120% 90% at 50% -20%, ${accent}38, transparent 60%)` : `radial-gradient(120% 90% at 50% -20%, #ffffff, transparent 60%)` }} />
      <span className="absolute left-[10%] top-[14%] font-display text-[1.35rem] leading-none" style={{ color: ink }}>Aa</span>
      <span className="absolute right-[10%] top-[17%] h-2.5 w-2.5 rounded-full" style={{ background: accent, boxShadow: `0 0 10px ${accent}88` }} />
      <span className="absolute inset-x-[10%] bottom-[16%] flex flex-col gap-[5px]">
        <span className="block h-[3px] w-[92%] rounded-full" style={{ background: ink, opacity: 0.32 }} />
        <span className="block h-[3px] w-[78%] rounded-full" style={{ background: ink, opacity: 0.22 }} />
        <span className="block h-[3px] w-[40%] rounded-full" style={{ background: accent, opacity: 0.9 }} />
      </span>
      <span className="absolute inset-0 rounded-[10px] ring-1 ring-inset" style={{ ["--tw-ring-color" as string]: t.dark ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.08)" }} />
    </span>
  );
}

export function ThemeSwatches({ onPick, compact }: { onPick?: () => void; compact?: boolean }) {
  const current = useLibrary((s) => s.theme);
  if (compact) {
    return (
      <div className="grid grid-cols-6 gap-2">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={(e) => { applyTheme(t.id, e); onPick?.(); }}
            aria-pressed={current === t.id}
            title={t.name}
            aria-label={t.name}
            className={`relative grid aspect-square place-items-center rounded-full ring-1 ring-line transition duration-300 hover:scale-105 ${current === t.id ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""}`}
            style={{ background: t.swatch[0] }}
          >
            <span className="font-display text-base leading-none" style={{ color: t.swatch[1] }}>A</span>
            <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full" style={{ background: t.swatch[2] }} />
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3">
      {THEMES.map((t) => {
        const on = current === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={(e: MouseEvent) => { applyTheme(t.id, e); onPick?.(); }}
            aria-pressed={on}
            className="group text-left outline-none"
          >
            <span className={`relative block rounded-[13px] p-[3px] transition duration-300 [transition-timing-function:var(--ease-soft)] group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-accent ${on ? "bg-accent shadow-[0_10px_30px_-12px_var(--accent)]" : "bg-transparent ring-1 ring-line group-hover:ring-ink/20"}`}>
              <Preview t={t} />
              {on && (
                <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-accent text-accent-ink shadow">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="mt-2 block truncate px-0.5 text-[0.86rem] font-medium text-ink">{t.name}</span>
            <span className="block truncate px-0.5 text-[0.72rem] text-muted">{t.mood}</span>
          </button>
        );
      })}
    </div>
  );
}

function useIsPhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 639px)");
    const on = () => setPhone(m.matches);
    on();
    m.addEventListener?.("change", on);
    return () => m.removeEventListener?.("change", on);
  }, []);
  return phone;
}

const triggerCls = "grid h-10 w-10 place-items-center rounded-full text-ink/80 transition hover:bg-ink/5 hover:text-ink";

export function ThemePicker() {
  const phone = useIsPhone();
  const [sheet, setSheet] = useState(false);

  // On a phone the themes open as a bottom sheet, within thumb reach and never off screen.
  if (phone) {
    return (
      <>
        <button type="button" aria-label="Choose a theme" aria-expanded={sheet} onClick={() => setSheet(true)} className={triggerCls}>
          <Palette className="h-[18px] w-[18px]" strokeWidth={1.6} />
        </button>
        <Sheet open={sheet} onClose={() => setSheet(false)} title="Reading atmosphere">
          <p className="mb-5 text-sm leading-relaxed text-muted">Tap a theme to try it. Your choice is saved on this device and synced when you sign in.</p>
          <ThemeSwatches />
        </Sheet>
      </>
    );
  }

  return (
    <Popover label="Choose a theme" trigger={() => <span className={triggerCls}><Palette className="h-[18px] w-[18px]" strokeWidth={1.6} /></span>}>
      {() => (
        <div className="w-[min(calc(100vw-1rem),34rem)] rounded-2xl border border-line bg-raised p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)]">
          <p className="eyebrow mb-4">Reading atmosphere</p>
          <ThemeSwatches />
        </div>
      )}
    </Popover>
  );
}
