"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_READER, DEFAULT_THEME, seasonalTheme, type HighlightColor, type ReaderPrefs, type ThemeId } from "@/lib/themes";
import type { Bookmark, Collection, Highlight, LibraryState, Note, PlanProgress, VerseKey } from "./types";

/**
 * Local-first personal library.
 *
 * Everything works without an account and is persisted to localStorage.
 * When the reader signs in, `sync.ts` merges this state with their Supabase
 * rows and pushes later changes, so it follows them across devices.
 */

const STORAGE_KEY = "lamplight:library:v1";
const HISTORY_CAP = 200;

const empty = (): LibraryState => ({
  version: 1,
  highlights: {},
  bookmarks: {},
  notes: {},
  collections: {},
  plans: {},
  history: [],
  completed: {},
  readingDays: [],
  theme: DEFAULT_THEME,
  reader: DEFAULT_READER,
  prefsUpdatedAt: 0,
});

let state: LibraryState = empty();
let hydrated = false;
const listeners = new Set<() => void>();
const changeListeners = new Set<(kind: ChangeKind, id?: string) => void>();

export type ChangeKind = "highlights" | "bookmarks" | "notes" | "collections" | "plans" | "history" | "completed" | "prefs";

function load() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LibraryState>;
      state = { ...empty(), ...parsed, reader: { ...DEFAULT_READER, ...(parsed.reader ?? {}) } };
    }
    // Nobody has chosen a look yet: follow the season (Christmas in December).
    if (!state.prefsUpdatedAt) state = { ...state, theme: seasonalTheme() };
  } catch {
    state = empty();
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or disabled: keep working in memory */
  }
}

function commit(next: LibraryState, kind: ChangeKind, id?: string, silent = false) {
  state = next;
  persist();
  listeners.forEach((l) => l());
  if (!silent) changeListeners.forEach((l) => l(kind, id));
}

export function getState(): LibraryState {
  load();
  return state;
}

/** Replace state wholesale (used by sync after merging remote data). Does not re-trigger pushes. */
export function replaceState(next: LibraryState) {
  commit(next, "prefs", undefined, true);
}

export function subscribe(l: () => void) {
  load();
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function onLocalChange(l: (kind: ChangeKind, id?: string) => void) {
  changeListeners.add(l);
  return () => { changeListeners.delete(l); };
}

const serverSnapshot = empty();

export function useLibrary<T>(select: (s: LibraryState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => select(getState()),
    () => select(serverSnapshot),
  );
}

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// ───────────────────────── Actions ─────────────────────────

export const actions = {
  setTheme(theme: ThemeId) {
    const s = getState();
    commit({ ...s, theme, prefsUpdatedAt: Date.now() }, "prefs");
  },
  setReader(patch: Partial<ReaderPrefs>) {
    const s = getState();
    commit({ ...s, reader: { ...s.reader, ...patch }, prefsUpdatedAt: Date.now() }, "prefs");
  },
  resetReader() {
    const s = getState();
    commit({ ...s, reader: DEFAULT_READER, prefsUpdatedAt: Date.now() }, "prefs");
  },

  highlight(keys: VerseKey[], color: HighlightColor) {
    const s = getState();
    const highlights = { ...s.highlights };
    for (const key of keys) {
      const existing = Object.values(highlights).find((h) => h.key === key && !h.deleted);
      const h: Highlight = { id: existing?.id ?? uid(), key, color, updatedAt: Date.now() };
      highlights[h.id] = h;
      commit({ ...getState(), highlights }, "highlights", h.id);
    }
  },
  clearHighlight(keys: VerseKey[]) {
    const s = getState();
    const highlights = { ...s.highlights };
    for (const h of Object.values(highlights)) {
      if (keys.includes(h.key) && !h.deleted) {
        highlights[h.id] = { ...h, deleted: true, updatedAt: Date.now() };
        commit({ ...getState(), highlights }, "highlights", h.id);
      }
    }
  },

  toggleBookmark(bookId: string, chapter: number, verse: number | null) {
    const s = getState();
    const existing = Object.values(s.bookmarks).find(
      (b) => !b.deleted && b.bookId === bookId && b.chapter === chapter && b.verse === verse,
    );
    const b: Bookmark = existing
      ? { ...existing, deleted: true, updatedAt: Date.now() }
      : { id: uid(), bookId, chapter, verse, updatedAt: Date.now() };
    commit({ ...s, bookmarks: { ...s.bookmarks, [b.id]: b } }, "bookmarks", b.id);
    return !existing;
  },

  saveNote(key: VerseKey, body: string, id?: string) {
    const s = getState();
    const prev = id ? s.notes[id] : undefined;
    const n: Note = { id: id ?? uid(), key, body, createdAt: prev?.createdAt ?? Date.now(), updatedAt: Date.now() };
    commit({ ...s, notes: { ...s.notes, [n.id]: n } }, "notes", n.id);
    return n.id;
  },
  deleteNote(id: string) {
    const s = getState();
    const n = s.notes[id];
    if (!n) return;
    commit({ ...s, notes: { ...s.notes, [id]: { ...n, deleted: true, updatedAt: Date.now() } } }, "notes", id);
  },

  createCollection(name: string, description = "", keys: VerseKey[] = []) {
    const s = getState();
    const c: Collection = { id: uid(), name, description, keys, createdAt: Date.now(), updatedAt: Date.now() };
    commit({ ...s, collections: { ...s.collections, [c.id]: c } }, "collections", c.id);
    return c.id;
  },
  updateCollection(id: string, patch: Partial<Pick<Collection, "name" | "description" | "keys">>) {
    const s = getState();
    const c = s.collections[id];
    if (!c) return;
    commit({ ...s, collections: { ...s.collections, [id]: { ...c, ...patch, updatedAt: Date.now() } } }, "collections", id);
  },
  addToCollection(id: string, keys: VerseKey[]) {
    const c = getState().collections[id];
    if (!c) return;
    actions.updateCollection(id, { keys: Array.from(new Set([...c.keys, ...keys])) });
  },
  removeFromCollection(id: string, key: VerseKey) {
    const c = getState().collections[id];
    if (!c) return;
    actions.updateCollection(id, { keys: c.keys.filter((k) => k !== key) });
  },
  deleteCollection(id: string) {
    const s = getState();
    const c = s.collections[id];
    if (!c) return;
    commit({ ...s, collections: { ...s.collections, [id]: { ...c, deleted: true, updatedAt: Date.now() } } }, "collections", id);
  },

  recordVisit(bookId: string, chapter: number) {
    const s = getState();
    const history = [{ bookId, chapter, at: Date.now() }, ...s.history.filter((h) => !(h.bookId === bookId && h.chapter === chapter))].slice(0, HISTORY_CAP);
    const day = today();
    const readingDays = s.readingDays.includes(day) ? s.readingDays : [...s.readingDays, day].slice(-800);
    commit({ ...s, history, readingDays }, "history");
  },
  setCompleted(bookId: string, chapter: number, done: boolean) {
    const s = getState();
    const completed = { ...s.completed };
    const k = `${bookId}.${chapter}`;
    if (done) completed[k] = Date.now();
    else delete completed[k];
    const day = today();
    const readingDays = done && !s.readingDays.includes(day) ? [...s.readingDays, day] : s.readingDays;
    commit({ ...s, completed, readingDays }, "completed", k);
  },

  startPlan(planId: string) {
    const s = getState();
    const existing = Object.values(s.plans).find((p) => p.planId === planId && !p.deleted);
    if (existing) return existing.id;
    const p: PlanProgress = { id: uid(), planId, startedAt: Date.now(), completedDays: [], updatedAt: Date.now() };
    commit({ ...s, plans: { ...s.plans, [p.id]: p } }, "plans", p.id);
    return p.id;
  },
  togglePlanDay(id: string, day: number) {
    const s = getState();
    const p = s.plans[id];
    if (!p) return;
    const completedDays = p.completedDays.includes(day) ? p.completedDays.filter((d) => d !== day) : [...p.completedDays, day].sort((a, b) => a - b);
    commit({ ...s, plans: { ...s.plans, [id]: { ...p, completedDays, updatedAt: Date.now() } } }, "plans", id);
  },
  leavePlan(id: string) {
    const s = getState();
    const p = s.plans[id];
    if (!p) return;
    commit({ ...s, plans: { ...s.plans, [id]: { ...p, deleted: true, updatedAt: Date.now() } } }, "plans", id);
  },
};

// ───────────────────────── Selectors ─────────────────────────

export const live = <T extends { deleted?: boolean }>(r: Record<string, T>) => Object.values(r).filter((x) => !x.deleted);

export function highlightMap(s: LibraryState): Map<VerseKey, HighlightColor> {
  const m = new Map<VerseKey, HighlightColor>();
  for (const h of Object.values(s.highlights)) if (!h.deleted) m.set(h.key, h.color);
  return m;
}

/** Consecutive days with reading activity ending today (or yesterday). */
export function streak(days: string[]): number {
  if (!days.length) return 0;
  const set = new Set(days);
  const d = new Date();
  const fmt = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  if (!set.has(fmt(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(fmt(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
