"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Flame } from "lucide-react";
import { BOOKS, BOOK_BY_ID, chapterLabel, TOTAL_CHAPTERS } from "@/lib/bible/books";
import { streak, useLibrary } from "@/lib/library/store";
import { useAuth } from "@/components/providers/AppProviders";

export function ProgressRing({ value, size = 132, stroke = 6, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: "stroke-dashoffset 1.2s var(--ease-soft)" }} />
    </svg>
  );
}

export function useJourney() {
  const completed = useLibrary((s) => s.completed);
  const days = useLibrary((s) => s.readingDays);
  return useMemo(() => {
    const keys = Object.keys(completed);
    const ot = BOOKS.filter((b) => b.testament === "OT");
    const otTotal = ot.reduce((n, b) => n + b.chapters, 0);
    const otDone = keys.filter((k) => BOOK_BY_ID.get(k.split(".")[0])?.testament === "OT").length;
    const recent = Object.entries(completed).sort((a, b) => b[1] - a[1]).slice(0, 6);
    return { done: keys.length, otDone, otTotal, ntDone: keys.length - otDone, ntTotal: TOTAL_CHAPTERS - otTotal, recent, streak: streak(days), days: days.length };
  }, [completed, days]);
}

export function ReadingJourney() {
  const { user, configured } = useAuth();
  const j = useJourney();
  const pct = j.done / TOTAL_CHAPTERS;
  return (
    <div className="grid gap-6 rounded-3xl border border-line bg-surface/60 p-6 md:grid-cols-[auto_1fr_1fr] md:items-center md:gap-12 md:p-10">
      <div className="relative mx-auto grid place-items-center">
        <ProgressRing value={pct} label={`${j.done} of ${TOTAL_CHAPTERS} chapters read`} />
        <div className="absolute text-center">
          <p className="font-display text-3xl text-ink">{(pct * 100).toFixed(pct < 0.1 ? 1 : 0)}%</p>
          <p className="text-[0.65rem] uppercase tracking-[0.2em] text-muted">of the Bible</p>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-4 text-center md:text-left">
        {[
          ["Chapters", j.done],
          ["Day streak", j.streak],
          ["Days read", j.days],
        ].map(([k, v]) => (
          <div key={k as string}>
            <dt className="text-[0.65rem] uppercase tracking-[0.2em] text-muted">{k}</dt>
            <dd className="mt-1 flex items-center justify-center gap-1 font-display text-4xl text-ink md:justify-start">
              {k === "Day streak" && Number(v) > 0 && <Flame className="h-5 w-5 text-accent" strokeWidth={1.5} />}
              {v}
            </dd>
          </div>
        ))}
        <div className="col-span-3 space-y-2 text-left">
          {[["Old Testament", j.otDone, j.otTotal], ["New Testament", j.ntDone, j.ntTotal]].map(([l, d, t]) => (
            <div key={l as string}>
              <div className="flex justify-between text-xs text-muted"><span>{l}</span><span>{d} / {t}</span></div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent" style={{ width: `${(Number(d) / Number(t)) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </dl>
      <div>
        <p className="eyebrow mb-3">Recently completed</p>
        {j.recent.length ? (
          <ul className="flex flex-wrap gap-2">
            {j.recent.map(([k]) => {
              const [b, c] = k.split(".");
              const book = BOOK_BY_ID.get(b);
              return book ? (
                <li key={k}><Link href={`/bible/${book.slug}/${c}`} className="inline-block rounded-full border border-line px-3 py-1.5 text-sm text-ink hover:bg-ink/5">{chapterLabel(book, Number(c))}</Link></li>
              ) : null;
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">Mark a chapter as read at the end of any chapter to start your journey.</p>
        )}
        {!user && (
          <p className="mt-6 text-sm text-muted">
            Your progress is saved on this device.{" "}
            {configured ? <Link href="/auth/sign-in" className="text-ink underline underline-offset-4">Sign in</Link> : <span>Sign in (once accounts are enabled)</span>} to keep it in sync everywhere.
          </p>
        )}
      </div>
    </div>
  );
}
