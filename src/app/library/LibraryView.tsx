"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Bookmark, FolderOpen, Highlighter, History, NotebookPen, Trash2, X } from "lucide-react";
import { actions, live, useLibrary } from "@/lib/library/store";
import { BOOK_BY_ID, chapterLabel } from "@/lib/bible/books";
import { formatRef, refHref } from "@/lib/bible/refs";
import { HIGHLIGHT_COLORS } from "@/lib/themes";
import { usePassages } from "@/lib/usePassages";
import { useAuth } from "@/components/providers/AppProviders";

const TABS = [
  { id: "collections", label: "Collections", icon: FolderOpen },
  { id: "highlights", label: "Highlights", icon: Highlighter },
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
  { id: "history", label: "History", icon: History },
] as const;
type Tab = (typeof TABS)[number]["id"];

function PassageCard({ refId, text, children, accent }: { refId: string; text?: string; children?: React.ReactNode; accent?: string }) {
  return (
    <li className="group rounded-2xl border border-line bg-surface/50 p-5 transition hover:bg-surface" style={accent ? { boxShadow: `inset 3px 0 0 ${accent}` } : undefined}>
      <Link href={refHref(refId)} className="font-display text-xl text-ink hover:underline">{formatRef(refId)}</Link>
      <p className="mt-2 font-serif text-lg leading-relaxed text-ink/85">{text ?? <span className="text-faint">Loading…</span>}</p>
      {children}
    </li>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-muted">{children}</p>;
}

export function LibraryView() {
  const [tab, setTab] = useState<Tab>("collections");
  const [openCol, setOpenCol] = useState<string | null>(null);
  const { user, configured, sync } = useAuth();
  const s = useLibrary((x) => x);

  const collections = useMemo(() => live(s.collections).sort((a, b) => b.updatedAt - a.updatedAt), [s.collections]);
  const highlights = useMemo(() => live(s.highlights).sort((a, b) => b.updatedAt - a.updatedAt), [s.highlights]);
  const notes = useMemo(() => live(s.notes).sort((a, b) => b.updatedAt - a.updatedAt), [s.notes]);
  const bookmarks = useMemo(() => live(s.bookmarks).sort((a, b) => b.updatedAt - a.updatedAt), [s.bookmarks]);
  const current = collections.find((c) => c.id === openCol);

  const refs = useMemo(() => {
    if (tab === "highlights") return highlights.map((h) => h.key);
    if (tab === "notes") return notes.map((n) => n.key);
    if (tab === "bookmarks") return bookmarks.filter((b) => b.verse).map((b) => `${b.bookId}.${b.chapter}.${b.verse}`);
    if (tab === "collections" && current) return current.keys;
    return [];
  }, [tab, highlights, notes, bookmarks, current]);
  const passages = usePassages(refs);

  const counts: Record<Tab, number> = { collections: collections.length, highlights: highlights.length, notes: notes.length, bookmarks: bookmarks.length, history: s.history.length };

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 app:hidden rounded-2xl border border-line bg-surface/60 px-5 py-4 text-sm">
        {user ? (
          <p className="text-muted">Signed in as <span className="text-ink">{user.email}</span>. {sync === "synced" ? "Synced across your devices." : sync === "syncing" ? "Syncing…" : sync === "error" ? "Sync paused: we'll keep trying. Your changes are safe on this device." : ""}</p>
        ) : (
          <p className="text-muted">Your library lives on this device. {configured ? <><Link href="/auth/sign-in" className="text-ink underline underline-offset-4">Sign in</Link> to sync it everywhere.</> : "Accounts will let you sync it across devices once they're enabled."}</p>
        )}
      </div>

      <div role="tablist" aria-label="Library sections" className="no-scrollbar -mx-5 mb-10 flex gap-1 overflow-x-auto px-5 app:-mx-4 app:mb-4 app:px-4">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setOpenCol(null); }} className="relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm">
            {tab === id && <motion.span layoutId="lib-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <Icon className={`relative h-4 w-4 ${tab === id ? "text-bg" : "text-muted"}`} strokeWidth={1.5} />
            <span className={`relative ${tab === id ? "text-bg" : "text-muted"}`}>{label}</span>
            <span className={`relative text-xs ${tab === id ? "text-bg/70" : "text-faint"}`}>{counts[id]}</span>
          </button>
        ))}
      </div>

      {tab === "collections" && !current && (
        collections.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => setOpenCol(c.id)} className="flex h-full w-full flex-col rounded-3xl border border-line bg-surface/50 p-6 text-left transition hover:-translate-y-0.5 hover:bg-surface">
                  <FolderOpen className="h-5 w-5 text-accent" strokeWidth={1.4} />
                  <span className="mt-6 font-display text-3xl text-ink">{c.name}</span>
                  {c.description && <span className="mt-1 text-sm text-muted">{c.description}</span>}
                  <span className="mt-auto pt-6 text-xs uppercase tracking-[0.2em] text-faint">{c.keys.length} passage{c.keys.length === 1 ? "" : "s"}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <Empty>Collections gather verses around a theme. Select verses while reading and choose <em>Collect</em>, or save the Verse of the Day.</Empty>
      )}

      {tab === "collections" && current && (
        <div>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <button type="button" onClick={() => setOpenCol(null)} className="mb-2 text-sm text-muted hover:text-ink">← All collections</button>
              <input defaultValue={current.name} onBlur={(e) => e.target.value.trim() && actions.updateCollection(current.id, { name: e.target.value.trim() })} className="block w-full bg-transparent font-display text-4xl text-ink focus:outline-none" aria-label="Collection name" />
            </div>
            <button type="button" onClick={() => { actions.deleteCollection(current.id); setOpenCol(null); }} className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-muted hover:text-ink"><Trash2 className="h-4 w-4" /> Delete collection</button>
          </div>
          {current.keys.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {current.keys.map((k) => (
                <PassageCard key={k} refId={k} text={passages[k]?.text}>
                  <button type="button" onClick={() => actions.removeFromCollection(current.id, k)} className="mt-3 inline-flex items-center gap-1 text-xs text-muted opacity-0 transition group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 hover:text-ink"><X className="h-3 w-3" /> Remove</button>
                </PassageCard>
              ))}
            </ul>
          ) : <Empty>This collection is empty.</Empty>}
        </div>
      )}

      {tab === "highlights" && (highlights.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {highlights.map((h) => (
            <PassageCard key={h.id} refId={h.key} text={passages[h.key]?.text} accent={HIGHLIGHT_COLORS.find((c) => c.id === h.color)?.value}>
              <button type="button" onClick={() => actions.clearHighlight([h.key])} className="mt-3 text-xs text-muted opacity-0 transition group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 hover:text-ink">Remove highlight</button>
            </PassageCard>
          ))}
        </ul>
      ) : <Empty>Tap any verse while reading and choose a colour to highlight it.</Empty>)}

      {tab === "notes" && (notes.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {notes.map((n) => (
            <PassageCard key={n.id} refId={n.key} text={passages[n.key]?.text}>
              <div className="mt-4 rounded-xl bg-ink/[0.04] p-4">
                <p className="whitespace-pre-wrap font-serif text-lg italic text-ink">{n.body}</p>
                <p className="mt-2 text-xs text-faint">{new Date(n.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</p>
              </div>
              <button type="button" onClick={() => actions.deleteNote(n.id)} className="mt-3 text-xs text-muted opacity-0 transition group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 hover:text-ink">Delete note</button>
            </PassageCard>
          ))}
        </ul>
      ) : <Empty>Notes you write on verses will appear here.</Empty>)}

      {tab === "bookmarks" && (bookmarks.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {bookmarks.map((b) => {
            const book = BOOK_BY_ID.get(b.bookId);
            if (!book) return null;
            if (b.verse) {
              const k = `${b.bookId}.${b.chapter}.${b.verse}`;
              return (
                <PassageCard key={b.id} refId={k} text={passages[k]?.text}>
                  <button type="button" onClick={() => actions.toggleBookmark(b.bookId, b.chapter, b.verse)} className="mt-3 text-xs text-muted opacity-0 transition group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100 hover:text-ink">Remove bookmark</button>
                </PassageCard>
              );
            }
            return (
              <li key={b.id} className="group flex items-center justify-between rounded-2xl border border-line bg-surface/50 p-5">
                <Link href={`/bible/${book.slug}/${b.chapter}`} className="font-display text-2xl text-ink hover:underline">{chapterLabel(book, b.chapter)}</Link>
                <button type="button" onClick={() => actions.toggleBookmark(b.bookId, b.chapter, null)} className="text-xs text-muted hover:text-ink">Remove</button>
              </li>
            );
          })}
        </ul>
      ) : <Empty>Bookmark chapters from the reader toolbar, or individual verses from the verse menu.</Empty>)}

      {tab === "history" && (s.history.length ? (
        <ol className="divide-y divide-line rounded-2xl border border-line">
          {s.history.slice(0, 60).map((h) => {
            const book = BOOK_BY_ID.get(h.bookId);
            if (!book) return null;
            return (
              <li key={`${h.bookId}.${h.chapter}`} className="flex items-center justify-between px-5 py-4">
                <Link href={`/bible/${book.slug}/${h.chapter}`} className="font-display text-xl text-ink hover:underline">{chapterLabel(book, h.chapter)}</Link>
                <span className="flex items-center gap-3 text-xs text-muted">
                  {s.completed[`${h.bookId}.${h.chapter}`] && <span className="rounded-full bg-accent/15 px-2 py-0.5 text-accent">Read</span>}
                  {new Date(h.at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </li>
            );
          })}
        </ol>
      ) : <Empty>Chapters you open will be listed here.</Empty>)}
    </div>
  );
}
