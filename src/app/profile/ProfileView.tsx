"use client";

import Link from "next/link";
import { useMemo } from "react";
import { LogOut } from "lucide-react";
import { DailyReminder } from "@/components/app/DailyReminder";
import { IN_APP } from "@/lib/app/env";
import { useAuth } from "@/components/providers/AppProviders";
import { ReadingJourney } from "@/components/home/ReadingJourney";
import { ThemeSwatches } from "@/components/ui/ThemePicker";
import { BOOKS, BOOK_BY_ID } from "@/lib/bible/books";
import { live, useLibrary } from "@/lib/library/store";

function fmt(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function ProfileView() {
  const { user, configured, signOut } = useAuth();
  const days = useLibrary((s) => s.readingDays);
  const completed = useLibrary((s) => s.completed);
  const highlights = useLibrary((s) => s.highlights);
  const notes = useLibrary((s) => s.notes);
  const history = useLibrary((s) => s.history);

  const grid = useMemo(() => {
    const set = new Set(days);
    const out: { day: string; on: boolean }[] = [];
    const d = new Date();
    d.setDate(d.getDate() - 7 * 16 + 1);
    for (let i = 0; i < 7 * 16; i++) {
      out.push({ day: fmt(d), on: set.has(fmt(d)) });
      d.setDate(d.getDate() + 1);
    }
    return out;
  }, [days]);

  const books = useMemo(
    () => BOOKS.map((b) => ({ b, n: Object.keys(completed).filter((k) => k.startsWith(`${b.id}.`)).length })).filter((x) => x.n > 0).sort((a, b) => b.n / b.b.chapters - a.n / a.b.chapters),
    [completed],
  );

  return (
    <div className="space-y-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">{user ? "Signed in" : "Reading on this device"}</p>
          <h1 className="display mt-2 text-5xl text-ink md:text-6xl">{user ? (user.user_metadata?.full_name as string) || user.email : "Your reading journey"}</h1>
        </div>
        {user ? (
          <button type="button" onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm text-ink hover:bg-ink/5"><LogOut className="h-4 w-4" /> Sign out</button>
        ) : configured ? (
          <Link href="/auth/sign-in" className="rounded-full bg-ink px-5 py-2.5 text-sm text-bg">Sign in to sync</Link>
        ) : null}
      </div>

      <ReadingJourney />

      {IN_APP && <DailyReminder />}

      <section>
        <p className="eyebrow mb-4">Last 16 weeks</p>
        <div className="grid w-fit grid-flow-col grid-rows-7 gap-1" role="img" aria-label={`${days.length} days with reading activity`}>
          {grid.map((g) => <span key={g.day} title={g.day} className={`h-3.5 w-3.5 rounded-[3px] ${g.on ? "bg-accent" : "bg-ink/[0.07]"}`} />)}
        </div>
        <dl className="mt-8 grid max-w-xl grid-cols-3 gap-6">
          <div><dt className="eyebrow">Highlights</dt><dd className="font-display text-4xl text-ink">{live(highlights).length}</dd></div>
          <div><dt className="eyebrow">Notes</dt><dd className="font-display text-4xl text-ink">{live(notes).length}</dd></div>
          <div><dt className="eyebrow">Books begun</dt><dd className="font-display text-4xl text-ink">{books.length}</dd></div>
        </dl>
      </section>

      <section aria-labelledby="history-h">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <p id="history-h" className="eyebrow">Reading history</p>
          <p className="text-xs text-faint">{user ? "Synced to your account" : "Saved on this device. Sign in to keep it everywhere."}</p>
        </div>
        {history.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-6 text-sm text-muted">Chapters you open will appear here. <Link href="/bible" className="text-ink underline underline-offset-4">Start reading</Link></p>
        ) : (
          <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
            {history.slice(0, 30).map((h, i) => {
              const b = BOOK_BY_ID.get(h.bookId);
              if (!b) return null;
              return (
                <li key={`${h.bookId}.${h.chapter}`} className="history-row" style={{ animationDelay: `${Math.min(i, 12) * 0.04}s` }}>
                  <Link href={`/bible/${b.slug}/${h.chapter}`} className="flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-surface">
                    <span className="font-display text-xl text-ink">{b.name} {h.chapter}</span>
                    <time dateTime={new Date(h.at).toISOString()} className="text-xs text-muted">{ago(h.at)}</time>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {books.length > 0 && (
        <section>
          <p className="eyebrow mb-4">Books in progress</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {books.map(({ b, n }) => (
              <li key={b.id}>
                <Link href={`/bible/${b.slug}`} className="block rounded-2xl border border-line p-5 hover:bg-surface">
                  <div className="flex items-baseline justify-between"><span className="font-display text-2xl text-ink">{b.name}</span><span className="text-xs text-muted">{n}/{b.chapters}</span></div>
                  <div className="mt-3 h-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent" style={{ width: `${(n / b.chapters) * 100}%` }} /></div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <p className="eyebrow mb-4">Reading atmosphere</p>
        <div className="max-w-2xl"><ThemeSwatches /></div>
        <p className="mt-3 text-sm text-muted">Typography and layout can be adjusted from the <span className="font-medium">Aa</span> button in any chapter. {user ? "Your preferences sync to your account." : "Preferences are saved on this device."}</p>
      </section>
    </div>
  );
}
