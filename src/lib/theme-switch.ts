import { actions } from "@/lib/library/store";
import type { ThemeId } from "@/lib/themes";
import { THEME_BG } from "@/lib/theme-colors";

/**
 * Changing the theme without a flicker.
 *
 * The new theme spreads out in a circle from the tap (a view transition). Browsers without view
 * transitions get a short fade through the new page colour instead. Before either starts, the
 * pictures of the new theme are fetched, so none of them pops in later; see also "Theme switching"
 * in globals.css, which holds the page still while the circle grows.
 */

interface Transition { finished: Promise<void> }
type VTDocument = Document & { startViewTransition?: (cb: () => void) => Transition };

/** The longest a pick waits for its pictures. On a very slow connection they arrive late rather than never. */
const PATIENCE = 900;
/** How much faster a reveal finishes when another theme is picked meanwhile. */
const HURRY = 5;

// ── pictures ──

const pictures = new Map<string, Promise<unknown>>();

function fetchPicture(url: string) {
  let p = pictures.get(url);
  if (!p) {
    const img = new Image();
    img.src = url;
    // `img` stays reachable from the promise, so the browser keeps the picture in memory
    p = img.decode().then(() => img, () => { pictures.delete(url); });
    pictures.set(url, p);
  }
  return p;
}

/** Which pictures the page would show in a theme, read from the stylesheet with an invisible sample. */
function picturesOf(id: ThemeId): string[] {
  const names = ["xmas-stars"];
  if (document.querySelector(".tw-layer")) names.push("tw-back", "tw-mid", "tw-front");
  if (id === "space" && document.querySelector(".sp-photo")) names.push("sp-galaxy", "sp-saturn", "sp-earth");
  const sample = document.createElement("div");
  sample.dataset.theme = id;
  sample.style.display = "none";
  for (const name of names) {
    const el = sample.appendChild(document.createElement("div"));
    el.className = name;
    if (name === "xmas-stars" && (id === "christmas" || id === "space")) el.append(document.createElement("i"), document.createElement("i"));
  }
  document.body.append(sample);
  const urls = new Set<string>();
  const paper = getComputedStyle(sample).getPropertyValue("--texture");
  for (const css of [paper, ...[...sample.querySelectorAll("*")].map((el) => getComputedStyle(el).backgroundImage)]) {
    for (const m of css.matchAll(/url\((["']?)(.*?)\1\)/g)) urls.add(m[2]);
  }
  sample.remove();
  return [...urls];
}

/** Fetch the pictures of a theme; resolves when they are ready to be shown. */
export function warmTheme(id: ThemeId): Promise<unknown> {
  if (document.documentElement.dataset.theme === id) return Promise.resolve();
  return Promise.all(picturesOf(id).map(fetchPicture));
}

// ── switching ──

/** The theme picked last; an earlier pick that is still waiting gives way to it. */
let wanted: ThemeId | null = null;
let running: Promise<void> | null = null;

/** Let a circle that is still growing finish quickly instead of cutting it off. */
function hurry() {
  for (const a of document.getAnimations()) if ((a as CSSAnimation).animationName === "theme-reveal") a.updatePlaybackRate(HURRY);
}

const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));

export async function applyTheme(id: ThemeId, e?: { clientX: number; clientY: number }) {
  const root = document.documentElement;
  wanted = id;
  if (running) hurry();
  await Promise.all([running, Promise.race([warmTheme(id), wait(PATIENCE)])]);
  if (wanted !== id) return;
  wanted = null;
  if (root.dataset.theme === id) {
    actions.setTheme(id);
    return;
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.dataset.themeSwitch = "";
    actions.setTheme(id);
    // two frames, so that the new colours are on screen before colour fades are allowed again
    requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.themeSwitch));
    return;
  }
  const change = (document as VTDocument).startViewTransition ? reveal(id, e) : fade(id);
  running = change;
  await change;
  if (running === change) running = null;
}

/**
 * While the browser prepares and shows a view transition, a tap can land on <html> instead of on
 * the page. That would close the theme menu and lose the tap, so it is kept and given to the
 * button under it as soon as the circle is done.
 */
function keepTaps() {
  const root = document.documentElement;
  let tap: { clientX: number; clientY: number } | null = null;
  const down = (e: Event) => { if (e.target === root) e.stopImmediatePropagation(); };
  const click = (e: MouseEvent) => {
    if (e.target !== root) return;
    e.stopImmediatePropagation();
    tap = { clientX: e.clientX, clientY: e.clientY };
    hurry();
  };
  window.addEventListener("pointerdown", down, true);
  window.addEventListener("click", click, true);
  return () => {
    window.removeEventListener("pointerdown", down, true);
    window.removeEventListener("click", click, true);
    if (tap) document.elementFromPoint(tap.clientX, tap.clientY)?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...tap }));
  };
}

async function reveal(id: ThemeId, e?: { clientX: number; clientY: number }) {
  const root = document.documentElement;
  const w = window.innerWidth, h = window.innerHeight;
  // a pick made with the keyboard has no position
  const at = e && (e.clientX || e.clientY) ? e : { clientX: w / 2, clientY: 0 };
  const x = at.clientX, y = at.clientY;
  root.style.setProperty("--vt-x", `${x}px`);
  root.style.setProperty("--vt-y", `${y}px`);
  // on a phone the picture of the page also covers the browser's own bars, hence the extra reach
  root.style.setProperty("--vt-r", `${Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y))) + 160}px`);
  root.dataset.themeSwitch = "";
  const release = keepTaps();
  try {
    await (document as VTDocument).startViewTransition!(() => actions.setTheme(id)).finished;
  } catch {
    if (root.dataset.theme !== id) actions.setTheme(id);
  } finally {
    delete root.dataset.themeSwitch;
    release();
  }
}

async function fade(id: ThemeId) {
  const root = document.documentElement;
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  veil.style.cssText = `position:fixed;inset:0;z-index:200;pointer-events:none;background:${THEME_BG[id]}`;
  document.body.append(veil);
  root.dataset.themeSwitch = "";
  const ended = (a: Animation) => a.finished.then(() => {}, () => {});
  try {
    await ended(veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-in", fill: "forwards" }));
    actions.setTheme(id);
    await ended(veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, delay: 40, easing: "ease-out", fill: "both" }));
  } finally {
    veil.remove();
    delete root.dataset.themeSwitch;
  }
}
