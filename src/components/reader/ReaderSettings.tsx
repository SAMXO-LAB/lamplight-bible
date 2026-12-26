"use client";

import { RotateCcw } from "lucide-react";
import { IN_APP } from "@/lib/app/env";
import { actions, useLibrary } from "@/lib/library/store";
import { ALT_TRANSLATIONS, READER_FONTS, type HighlightStyle, type TranslationChoice } from "@/lib/themes";
import { ThemeSwatches } from "@/components/ui/ThemePicker";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="eyebrow">{label}</p>
      {children}
    </div>
  );
}

function Seg<T extends string | boolean>({ value, options, onChange }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-full border border-line p-0.5">
      {options.map((o) => (
        <button key={String(o.v)} type="button" onClick={() => onChange(o.v)} aria-pressed={value === o.v}
          className={`flex-1 rounded-full px-3 py-1.5 text-xs transition ${value === o.v ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}>
          {o.l}
        </button>
      ))}
    </div>
  );
}

/** How the text looks. The app shows it in a sheet and keeps the Bible to read in a place of its own. */
export function ReaderSettings() {
  const r = useLibrary((s) => s.reader);
  return (
    <div className={`${IN_APP ? "" : "no-scrollbar max-h-[min(70dvh,40rem)] w-[min(calc(100vw-1rem),24rem)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-raised p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)]"} space-y-6`}>
      <Row label="Theme">
        <ThemeSwatches compact />
      </Row>

      {!IN_APP && (
        <Row label="Translation">
          <Seg<TranslationChoice> value={r.translation ?? "default"} onChange={(v) => actions.setReader({ translation: v })}
            options={[{ v: "default", l: "KJV" }, ...ALT_TRANSLATIONS.map((t) => ({ v: t.id as TranslationChoice, l: t.abbreviation }))]} />
        </Row>
      )}

      <Row label="Typeface">
        <div className="grid grid-cols-3 gap-1.5">
          {READER_FONTS.map((f) => (
            <button key={f.id} type="button" onClick={() => actions.setReader({ font: f.id })} aria-pressed={r.font === f.id}
              className={`rounded-lg border px-2 py-2 text-[0.95rem] transition ${r.font === f.id ? "border-ink bg-ink/5 text-ink" : "border-line text-muted hover:text-ink"}`}
              style={{ fontFamily: f.css }}>
              {f.name.replace(" (sans)", "")}
            </button>
          ))}
        </div>
      </Row>

      <div className="grid grid-cols-2 gap-5">
        <Row label={`Size · ${r.size}px`}>
          <input type="range" min={15} max={32} value={r.size} onChange={(e) => actions.setReader({ size: Number(e.target.value) })} className="w-full accent-[var(--accent)]" aria-label="Font size" />
        </Row>
        <Row label={`Spacing · ${r.leading.toFixed(2)}`}>
          <input type="range" min={1.4} max={2.4} step={0.05} value={r.leading} onChange={(e) => actions.setReader({ leading: Number(e.target.value) })} className="w-full accent-[var(--accent)]" aria-label="Line spacing" />
        </Row>
        {!IN_APP && (
          <Row label={`Width · ${r.width}ch`}>
            <input type="range" min={42} max={84} value={r.width} onChange={(e) => actions.setReader({ width: Number(e.target.value) })} className="w-full accent-[var(--accent)]" aria-label="Reading width" />
          </Row>
        )}
        <Row label="Highlight style">
          <Seg<HighlightStyle> value={r.highlightStyle} onChange={(v) => actions.setReader({ highlightStyle: v })} options={[{ v: "marker", l: "Marker" }, { v: "underline", l: "Line" }, { v: "glow", l: "Glow" }]} />
        </Row>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <Row label="Layout">
          <Seg<boolean> value={r.paragraphs} onChange={(v) => actions.setReader({ paragraphs: v })} options={[{ v: true, l: "Prose" }, { v: false, l: "Verses" }]} />
        </Row>
        <Row label="Verse numbers">
          <Seg<boolean> value={r.verseNumbers} onChange={(v) => actions.setReader({ verseNumbers: v })} options={[{ v: true, l: "Show" }, { v: false, l: "Hide" }]} />
        </Row>
      </div>

      {!IN_APP && (
        <Row label="Custom colours">
          <div className="flex items-center gap-4 text-sm text-muted">
            <label className="flex items-center gap-2">
              <input type="color" value={r.customBg ?? "#f8f3ea"} onChange={(e) => actions.setReader({ customBg: e.target.value })} className="h-8 w-8 cursor-pointer rounded-full border border-line bg-transparent" aria-label="Background colour" />
              Page
            </label>
            <label className="flex items-center gap-2">
              <input type="color" value={r.customInk ?? "#2b2219"} onChange={(e) => actions.setReader({ customInk: e.target.value })} className="h-8 w-8 cursor-pointer rounded-full border border-line bg-transparent" aria-label="Text colour" />
              Text
            </label>
            {(r.customBg || r.customInk) && (
              <button type="button" className="text-xs underline underline-offset-4 hover:text-ink" onClick={() => actions.setReader({ customBg: null, customInk: null })}>Use theme colours</button>
            )}
          </div>
        </Row>
      )}

      <Row label="Coloured verses">
        <div className="flex flex-col gap-2 text-sm text-muted">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={r.redLetter ?? true} onChange={(e) => actions.setReader({ redLetter: e.target.checked })} className="accent-[var(--accent)]" />
            <span>Words of Jesus in <span className="wj font-medium">red</span> <span className="text-faint">(KJV, WEB)</span></span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={r.keyVerses ?? true} onChange={(e) => actions.setReader({ keyVerses: e.target.checked })} className="accent-[var(--accent)]" />
            <span>Key verses in <span className="key-verse font-medium">gold</span></span>
          </label>
        </div>
      </Row>

      <div className="flex items-center justify-between border-t border-line pt-4">
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={r.dropCap} onChange={(e) => actions.setReader({ dropCap: e.target.checked })} className="accent-[var(--accent)]" /> Illuminated first letter
        </label>
        <button type="button" onClick={actions.resetReader} className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink">
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>
    </div>
  );
}
