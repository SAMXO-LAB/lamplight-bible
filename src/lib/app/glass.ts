import type { PluginListenerHandle } from "@capacitor/core";
import { DARK_THEMES } from "@/lib/theme-colors";
import { onIphone } from "./env";

/**
 * iPhone, iOS 26 and newer: puts Apple's own bars, made of Liquid Glass, over the pages' (BarsPlugin.swift).
 * The pages' bars stay where they are, unseen. This reads what is on them, by `data-symbol`, the name of
 * Apple's symbol for a button ("" shows its words), and passes a tap on Apple's button to the page's.
 */
type Key = { id: string; symbol: string; label: string };
type State = { dark: boolean; tint: string; title: string; back?: Key; tools: Key[]; top: boolean; tabs: Key[]; tab: number; turn: Key[] };
interface Bars {
  show(state: State): Promise<void>;
  addListener(event: "press", f: (press: { id: string }) => void): Promise<PluginListenerHandle>;
}

const buttons = new Map<string, HTMLElement>();
let told = "";

/** "#d19a40" from any colour a theme is written in. */
function hex(colour: string) {
  const c = document.createElement("canvas").getContext("2d");
  if (!c) return "#d19a40";
  c.fillStyle = colour;
  c.fillRect(0, 0, 1, 1);
  return `#${[...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

function read(): State {
  const root = document.documentElement;
  // a sheet, or a film that fills the screen, lies over the bars
  const covered = root.style.overflow === "hidden" || "filmBig" in root.dataset;
  const keys = (bar: string): Key[] =>
    [...document.querySelectorAll<HTMLElement>(`${bar} [data-symbol]`)].filter((el) => el.getClientRects().length).map((el, n) => {
      const id = `${bar}${n}`;
      buttons.set(id, el);
      return { id, symbol: el.dataset.symbol!, label: el.dataset.name ?? el.getAttribute("aria-label") ?? el.textContent ?? "" };
    });
  const top = keys(".app-bar");
  const heading = document.querySelector(".app-bar h1");
  const tabs = covered ? [] : keys(".app-tabs");
  return {
    dark: DARK_THEMES.includes(root.dataset.theme ?? ""),
    tint: hex(getComputedStyle(root).getPropertyValue("--accent")),
    title: heading && (!heading.classList.contains("app-title-root") || "under" in root.dataset) ? heading.textContent ?? "" : "",
    back: top.find((k) => k.symbol === "chevron.backward"),
    tools: top.filter((k) => k.symbol !== "chevron.backward"),
    top: !covered && root.dataset.bars !== "off" && Boolean(document.querySelector(".app-bar")),
    tabs,
    tab: [...document.querySelectorAll(".app-tabs [data-symbol]")].findIndex((el) => el.hasAttribute("aria-current")),
    turn: covered ? [] : keys(".app-turn"),
  };
}

/** Keeps Apple's bars in step with the page. Returns what stops it. */
export function startGlass(): () => void {
  if (!onIphone()) return () => {};
  const root = document.documentElement;
  let stopped = false;
  let stop = () => { stopped = true; };
  void (async () => {
    const { registerPlugin } = await import("@capacitor/core");
    const bars = { plugin: registerPlugin<Bars>("Bars") }; // in an object: a promise would take the plugin for another promise
    let frame = 0;
    const sync = async () => {
      frame = 0;
      const state = read();
      const now = JSON.stringify(state);
      if (now === told) return;
      told = now;
      await bars.plugin.show(state);
      root.dataset.glass = "";
    };
    try { await sync(); } catch { return; } // an older iPhone: the page's own bars stay
    if (stopped) return;
    const soon = () => { frame ||= requestAnimationFrame(() => void sync().catch(() => {})); };
    const page = new MutationObserver((list) => {
      if (list.some((m) => m.target === document.body || (m.target as Element).closest?.(".app-bar, .app-tabs, .app-turn") || [...m.addedNodes, ...m.removedNodes].some((n) => n instanceof Element && (n.matches(".app-bar, .app-tabs, .app-turn, main") || n.querySelector(".app-bar"))))) soon();
    });
    page.observe(document.body, { childList: true, subtree: true });
    const words = new MutationObserver(soon);
    words.observe(root, { attributes: true });
    words.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["aria-current", "data-symbol", "data-name"] });
    const taps = await bars.plugin.addListener("press", ({ id }) => buttons.get(id)?.click());
    stop = () => { stopped = true; page.disconnect(); words.disconnect(); cancelAnimationFrame(frame); void taps.remove(); };
    if (stopped) stop();
    soon();
  })();
  return () => stop();
}
