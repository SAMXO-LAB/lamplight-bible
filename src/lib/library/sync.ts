"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_READER, type ThemeId } from "@/lib/themes";
import { getState, onLocalChange, replaceState, type ChangeKind } from "./store";
import type { Bookmark, Collection, Highlight, LibraryState, Note, PlanProgress } from "./types";

/**
 * Two-way sync between the local library and Supabase for a signed-in reader.
 * Strategy: last-write-wins per record using `updated_at`; deletions are soft
 * (a `deleted` flag) so they propagate between devices.
 */

const ts = (iso: string) => new Date(iso).getTime();
const iso = (n: number) => new Date(n).toISOString();

function mergeRecords<T extends { id: string; updatedAt: number }>(local: Record<string, T>, remote: T[]) {
  const out: Record<string, T> = { ...local };
  const toPush: T[] = [];
  const remoteIds = new Set<string>();
  for (const r of remote) {
    remoteIds.add(r.id);
    const l = out[r.id];
    if (!l || r.updatedAt >= l.updatedAt) out[r.id] = r;
    else toPush.push(l);
  }
  for (const l of Object.values(local)) if (!remoteIds.has(l.id)) toPush.push(l);
  return { merged: out, toPush };
}

export async function initialSync(sb: SupabaseClient, userId: string) {
  const [hl, bm, nt, co, ci, rp, rh, rd, pp, pref] = await Promise.all([
    sb.from("highlights").select("*"),
    sb.from("bookmarks").select("*"),
    sb.from("notes").select("*"),
    sb.from("collections").select("*"),
    sb.from("collection_items").select("*").order("position"),
    sb.from("reading_progress").select("*"),
    sb.from("reading_history").select("*").order("read_at", { ascending: false }).limit(200),
    sb.from("reading_days").select("*"),
    sb.from("user_plan_progress").select("*"),
    sb.from("user_preferences").select("*").maybeSingle(),
  ]);
  const firstError = [hl, bm, nt, co, ci, rp, rh, rd, pp, pref].find((r) => r.error)?.error;
  if (firstError) throw firstError;

  const local = getState();

  const remoteHighlights: Highlight[] = (hl.data ?? []).map((r) => ({ id: r.id, key: r.verse_key, color: r.color, deleted: r.deleted, updatedAt: ts(r.updated_at) }));
  const remoteBookmarks: Bookmark[] = (bm.data ?? []).map((r) => ({ id: r.id, bookId: r.book_id, chapter: r.chapter, verse: r.verse, label: r.label ?? undefined, deleted: r.deleted, updatedAt: ts(r.updated_at) }));
  const remoteNotes: Note[] = (nt.data ?? []).map((r) => ({ id: r.id, key: r.verse_key, body: r.body, deleted: r.deleted, createdAt: ts(r.created_at), updatedAt: ts(r.updated_at) }));
  const itemsBy = new Map<string, string[]>();
  for (const it of ci.data ?? []) itemsBy.set(it.collection_id, [...(itemsBy.get(it.collection_id) ?? []), it.verse_key]);
  const remoteCollections: Collection[] = (co.data ?? []).map((r) => ({ id: r.id, name: r.name, description: r.description, keys: itemsBy.get(r.id) ?? [], deleted: r.deleted, createdAt: ts(r.created_at), updatedAt: ts(r.updated_at) }));
  const remotePlans: PlanProgress[] = (pp.data ?? []).map((r) => ({ id: r.id, planId: r.plan_id, startedAt: ts(r.started_at), completedDays: r.completed_days ?? [], deleted: r.deleted, updatedAt: ts(r.updated_at) }));

  const h = mergeRecords(local.highlights, remoteHighlights);
  const b = mergeRecords(local.bookmarks, remoteBookmarks);
  const n = mergeRecords(local.notes, remoteNotes);
  const c = mergeRecords(local.collections, remoteCollections);
  const p = mergeRecords(local.plans, remotePlans);

  const completed = { ...local.completed };
  for (const r of rp.data ?? []) {
    const [bk, ch] = r.chapter_id.split(".");
    completed[`${bk}.${ch}`] = Math.max(completed[`${bk}.${ch}`] ?? 0, ts(r.completed_at));
  }
  const historyMap = new Map(local.history.map((x) => [`${x.bookId}.${x.chapter}`, x]));
  for (const r of rh.data ?? []) {
    const [bk, ch] = r.chapter_id.split(".");
    const k = `${bk}.${ch}`;
    const at = ts(r.read_at);
    if (!historyMap.has(k) || historyMap.get(k)!.at < at) historyMap.set(k, { bookId: bk, chapter: Number(ch), at });
  }
  const history = [...historyMap.values()].sort((a, b) => b.at - a.at).slice(0, 200);
  const readingDays = Array.from(new Set([...local.readingDays, ...(rd.data ?? []).map((r) => r.day as string)])).sort();

  let theme = local.theme;
  let reader = local.reader;
  let prefsUpdatedAt = local.prefsUpdatedAt;
  // The row created at sign-up holds defaults nobody chose; don't let it override the device.
  const untouched = !!pref.data && pref.data.theme === "heavenly" && Object.keys(pref.data.reader ?? {}).length === 0;
  const pushPrefs = !pref.data || local.prefsUpdatedAt > ts(pref.data.updated_at);
  if (pref.data && !pushPrefs && !untouched) {
    theme = pref.data.theme as ThemeId;
    reader = { ...DEFAULT_READER, ...(pref.data.reader ?? {}) };
    prefsUpdatedAt = ts(pref.data.updated_at);
  }

  const next: LibraryState = {
    ...local,
    highlights: h.merged,
    bookmarks: b.merged,
    notes: n.merged,
    collections: c.merged,
    plans: p.merged,
    completed,
    history,
    readingDays,
    theme,
    reader,
    prefsUpdatedAt,
  };
  replaceState(next);

  // Push anything that only exists (or is newer) locally.
  await Promise.all([
    h.toPush.length && sb.from("highlights").upsert(h.toPush.map(hlRow)),
    b.toPush.length && sb.from("bookmarks").upsert(b.toPush.map(bmRow)),
    n.toPush.length && sb.from("notes").upsert(n.toPush.map(noteRow)),
    p.toPush.length && sb.from("user_plan_progress").upsert(p.toPush.map(planRow)),
    ...c.toPush.map((col) => pushCollection(sb, col)),
    pushProgress(sb, userId, next),
    pushPrefs && local.prefsUpdatedAt > 0 && sb.from("user_preferences").upsert({ user_id: userId, theme, reader, updated_at: iso(prefsUpdatedAt || Date.now()) }),
  ]);
}

const hlRow = (x: Highlight) => ({ id: x.id, verse_key: x.key, color: x.color, deleted: !!x.deleted, updated_at: iso(x.updatedAt) });
const bmRow = (x: Bookmark) => ({ id: x.id, book_id: x.bookId, chapter: x.chapter, verse: x.verse, label: x.label ?? null, deleted: !!x.deleted, updated_at: iso(x.updatedAt) });
const noteRow = (x: Note) => ({ id: x.id, verse_key: x.key, body: x.body, deleted: !!x.deleted, created_at: iso(x.createdAt), updated_at: iso(x.updatedAt) });
const planRow = (x: PlanProgress) => ({ id: x.id, plan_id: x.planId, started_at: iso(x.startedAt), completed_days: x.completedDays, deleted: !!x.deleted, updated_at: iso(x.updatedAt) });

async function pushCollection(sb: SupabaseClient, c: Collection) {
  await sb.from("collections").upsert({ id: c.id, name: c.name, description: c.description, deleted: !!c.deleted, created_at: iso(c.createdAt), updated_at: iso(c.updatedAt) });
  await sb.from("collection_items").delete().eq("collection_id", c.id);
  if (c.keys.length && !c.deleted)
    await sb.from("collection_items").insert(c.keys.map((k, i) => ({ collection_id: c.id, verse_key: k, position: i })));
}

async function pushProgress(sb: SupabaseClient, userId: string, s: LibraryState) {
  const completed = Object.entries(s.completed).map(([k, at]) => ({ user_id: userId, chapter_id: k, completed_at: iso(at) }));
  const history = s.history.slice(0, 50).map((h) => ({ user_id: userId, chapter_id: `${h.bookId}.${h.chapter}`, read_at: iso(h.at) }));
  const days = s.readingDays.slice(-60).map((day) => ({ user_id: userId, day }));
  await Promise.all([
    completed.length && sb.from("reading_progress").upsert(completed),
    history.length && sb.from("reading_history").upsert(history),
    days.length && sb.from("reading_days").upsert(days),
  ]);
}

/** Push each local change as it happens. Returns an unsubscribe function. */
export function startLiveSync(sb: SupabaseClient, userId: string, onError: (e: unknown) => void) {
  const pending = new Map<string, ReturnType<typeof setTimeout>>();
  const schedule = (key: string, fn: () => Promise<unknown>) => {
    clearTimeout(pending.get(key));
    pending.set(key, setTimeout(() => fn().catch(onError), 600));
  };
  return onLocalChange((kind: ChangeKind, id?: string) => {
    const s = getState();
    switch (kind) {
      case "highlights":
        if (id && s.highlights[id]) schedule(`h:${id}`, async () => sb.from("highlights").upsert(hlRow(s.highlights[id])));
        break;
      case "bookmarks":
        if (id && s.bookmarks[id]) schedule(`b:${id}`, async () => sb.from("bookmarks").upsert(bmRow(s.bookmarks[id])));
        break;
      case "notes":
        if (id && s.notes[id]) schedule(`n:${id}`, async () => sb.from("notes").upsert(noteRow(getState().notes[id])));
        break;
      case "collections":
        if (id && s.collections[id]) schedule(`c:${id}`, () => pushCollection(sb, getState().collections[id]));
        break;
      case "plans":
        if (id && s.plans[id]) schedule(`p:${id}`, async () => sb.from("user_plan_progress").upsert(planRow(getState().plans[id])));
        break;
      case "completed":
        schedule("completed", async () => {
          const st = getState();
          if (id && !st.completed[id]) await sb.from("reading_progress").delete().eq("chapter_id", id);
          await pushProgress(sb, userId, st);
        });
        break;
      case "history":
        schedule("history", () => pushProgress(sb, userId, getState()));
        break;
      case "prefs":
        schedule("prefs", async () => {
          const st = getState();
          return sb.from("user_preferences").upsert({ user_id: userId, theme: st.theme, reader: st.reader, updated_at: iso(st.prefsUpdatedAt) });
        });
        break;
    }
  });
}
