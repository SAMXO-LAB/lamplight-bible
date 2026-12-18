/** Drawings are kept in this browser, one list per chapter and translation. */

export type InkTool = "pencil" | "pen" | "brush" | "wash" | "marker";
export type StrokeItem = { id: string; t: InkTool; c: string; s: number; pr?: 1; p: number[] };
export type TextItem = { id: string; t: "text"; c: string; s: number; x: number; y: number; v: string };
export type ArtItem = StrokeItem | TextItem;

const PREFIX = "bg:art:v1:";
const EMPTY: ArtItem[] = [];
const cache = new Map<string, { raw: string | null; items: ArtItem[] }>();
const listeners = new Set<() => void>();

export function readArt(key: string): ArtItem[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(PREFIX + key); } catch { /* storage blocked */ }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.items;
  let items = EMPTY;
  try { if (raw) items = JSON.parse(raw) as ArtItem[]; } catch { items = EMPTY; }
  cache.set(key, { raw, items });
  return items;
}

export const readNoArt = () => EMPTY;

/** Saves the list. Returns false when the browser refused (storage full); the drawing still shows until reload. */
export function writeArt(key: string, items: ArtItem[]): boolean {
  let ok = true;
  try {
    if (items.length) localStorage.setItem(PREFIX + key, JSON.stringify(items));
    else localStorage.removeItem(PREFIX + key);
  } catch { ok = false; }
  let raw: string | null = null;
  try { raw = localStorage.getItem(PREFIX + key); } catch { /* storage blocked */ }
  cache.set(key, { raw, items });
  listeners.forEach((l) => l());
  return ok;
}

export function subscribeArt(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => { if (!e.key || e.key.startsWith(PREFIX)) listener(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}
