import type { PluginListenerHandle } from "@capacitor/core";
import { onIphone, WEBSITE } from "./env";

/**
 * Tells the app that a newer version is out. The website holds one small file about the newest version
 * (public/app/version.json, which also numbers the Android build), and /app/android on the website leads
 * to the file to install. On Android the app downloads that file and installs it itself (UpdatesPlugin.java).
 */
export type Release = { code: number; name: string; size: string; news: string[] };

/** Where new versions come from. Only a build for trying out an update has another address (.github/workflows/android.yml). */
const FROM = process.env.NEXT_PUBLIC_UPDATES || WEBSITE;
export const DOWNLOAD = `${FROM}/app/android`;
const LATER = "bc:update-later";
const ALLOWING = "bc:update-allowing";
const EVERY = 6 * 60 * 60 * 1000;

/** "allow": Android wants to be told once that this app may install its updates. "ready": downloaded while the person did something else. */
export type Step = "" | "allow" | "download" | "ready" | "install" | "offline" | "space" | "failed";
type State = { installed: string; release: Release | null; later: boolean; step: Step; done: number; goOn: boolean };
export const NO_UPDATE: State = { installed: "", release: null, later: false, step: "", done: 0, goOn: false };
let state = NO_UPDATE;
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
    const res = await fetch(`${FROM}/app/version.json`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    const release: Partial<Release> | null = res.ok ? await res.json() : null;
    if (!isRelease(release)) return "failed";
    checkedAt = Date.now();
    const newer = release.code > Number(build);
    // Android 11 ends the app when the person allows updates; the update then goes on where it was
    const goOn = Date.now() - Number(localStorage.getItem(ALLOWING)) < 5 * 60 * 1000;
    localStorage.removeItem(ALLOWING);
    set({ release: newer ? release : null, later: localStorage.getItem(LATER) === String(release.code), goOn: goOn || state.goOn });
    return newer ? "new" : "current";
  } catch {
    return "failed";
  }
}

/** When the app opens or comes back to the front: not more than once in a few hours. An iPhone gets its updates from the App Store. */
export const checkNowAndThen = () => { if (!onIphone() && Date.now() - checkedAt > EVERY) void checkForUpdate(); };

/** Leave the home screen in peace until the next version. The You screen still offers it. */
export function updateLater() {
  if (!state.release) return;
  localStorage.setItem(LATER, String(state.release.code));
  set({ later: true });
}

interface Updates {
  allowed(): Promise<{ allowed: boolean }>;
  allow(): Promise<{ allowed: boolean }>;
  download(o: { url: string }): Promise<void>;
  install(): Promise<void>;
  stop(): Promise<void>;
  addListener(event: "progress", f: (p: { loaded: number; total: number }) => void): Promise<PluginListenerHandle>;
}
let found: { plugin: Updates } | undefined;
async function updates() {
  if (!found) {
    const { registerPlugin } = await import("@capacitor/core");
    found = { plugin: registerPlugin<Updates>("Updates") }; // in an object: a promise would take the plugin for another promise
    await found.plugin.addListener("progress", ({ loaded, total }) => set({ done: total > 0 ? loaded / total : 0 }));
  }
  return found;
}

/** True once after the app was ended while the person allowed updates. */
let wentOn = false;
export const takeGoOn = () => { const now = state.goOn && !wentOn; wentOn ||= now; return now; };

const busy = () => state.step === "download" || state.step === "install";
let downloaded = false;
const problem = (e: unknown): Step => {
  const code = (e as { code?: string } | null)?.code;
  if (code !== "stopped") downloaded = false;
  return code === "stopped" ? (downloaded ? "ready" : "") : code === "offline" || code === "space" ? code : "failed";
};

/** Downloads the new version, and installs it if `watching()` still holds: otherwise the app would close under someone who reads on. */
export async function startUpdate(watching: () => boolean) {
  if (busy()) return;
  try {
    const { plugin } = await updates();
    if (!(await plugin.allowed()).allowed) return set({ step: "allow" });
    if (!downloaded) {
      set({ step: "download", done: 0 });
      await plugin.download({ url: DOWNLOAD });
      downloaded = true;
      set({ step: "ready", done: 1 });
      if (!watching()) return;
    }
    set({ step: "install" });
    await plugin.install();
    set({ step: "" });
  } catch (e) {
    set({ step: problem(e) });
  }
}

/** Opens the phone's switch for it, and goes on when it was turned on. */
export async function allowUpdates(watching: () => boolean) {
  try {
    const { plugin } = await updates();
    localStorage.setItem(ALLOWING, String(Date.now()));
    const { allowed } = await plugin.allow();
    localStorage.removeItem(ALLOWING);
    if (allowed) await startUpdate(watching);
  } catch {
    set({ step: "failed" });
  }
}

export const stopUpdate = async () => (await updates()).plugin.stop();
