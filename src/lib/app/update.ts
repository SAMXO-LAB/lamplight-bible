import { WEBSITE } from "./env";

/**
 * Tells the app that a newer version is out. The website holds one small file about the newest version
 * (public/app/version.json, which also numbers the Android build), and /app/android on the website leads
 * to the file to install.
 */
export type Release = { code: number; name: string; size: string; news: string[] };

export const DOWNLOAD = `${WEBSITE}/app/android`;
const LATER = "bc:update-later";
const EVERY = 6 * 60 * 60 * 1000;

type State = { installed: string; release: Release | null; later: boolean };
let state: State = { installed: "", release: null, later: false };
let checkedAt = 0;
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => { state = { ...state, ...next }; listeners.forEach((f) => f()); };

export const updateState = () => state;
export const onUpdate = (f: () => void) => { listeners.add(f); return () => void listeners.delete(f); };

const isRelease = (x: Partial<Release> | null): x is Release =>
  Number.isInteger(x?.code) && typeof x?.name === "string" && typeof x.size === "string" && Array.isArray(x.news);

/** Asks the website for the newest version. "failed" when it cannot be reached. */
export async function checkForUpdate(): Promise<"new" | "current" | "failed"> {
  try {
    const { App } = await import("@capacitor/app");
    const { version, build } = await App.getInfo();
    set({ installed: version });
    const res = await fetch(`${WEBSITE}/app/version.json`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    const release: Partial<Release> | null = res.ok ? await res.json() : null;
    if (!isRelease(release)) return "failed";
    checkedAt = Date.now();
    const newer = release.code > Number(build);
    set({ release: newer ? release : null, later: localStorage.getItem(LATER) === String(release.code) });
    return newer ? "new" : "current";
  } catch {
    return "failed";
  }
}

/** When the app opens or comes back to the front: not more than once in a few hours. */
export const checkNowAndThen = () => { if (Date.now() - checkedAt > EVERY) void checkForUpdate(); };

/** Leave the home screen in peace until the next version. The You screen still offers it. */
export function updateLater() {
  if (!state.release) return;
  localStorage.setItem(LATER, String(state.release.code));
  set({ later: true });
}
