"use client";

import Link from "next/link";
import { useMemo } from "react";
import { LogOut } from "lucide-react";
import { useAuth } from "@/components/providers/AppProviders";
import { ReadingJourney } from "@/components/home/ReadingJourney";
import { ThemeSwatches } from "@/components/ui/ThemePicker";
import { BOOKS } from "@/lib/bible/books";
import { live, useLibrary } from "@/lib/library/store";

function fmt(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function ProfileView() {
  const { user, configured, signOut } = useAuth();
  const days = useLibrary((s) => s.readingDays);
  const completed = useLibrary((s) => s.completed);
  const highlights = useLibrary((s) => s.highlights);
  const notes = useLibrary((s) => s.notes);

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
