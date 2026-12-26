import { getBook } from "@/lib/bible/books";
import { CHARACTERS } from "@/content/explore";
import { CURATED_COLLECTIONS, TOPIC_BY_SLUG } from "@/content/curated";
import { PLAN_BY_ID } from "@/content/plans";
import { STORY_BY_SLUG } from "@/content/stories";

/** Phone app only: the five tabs, the name of every screen, and what Back does. */

export const TABS: { href: string; label: string; holds: string[] }[] = [
  { href: "/", label: "Home", holds: [] },
  { href: "/bible", label: "Bible", holds: [] },
  { href: "/stories", label: "Stories", holds: [] },
  { href: "/explore", label: "Explore", holds: ["/plans", "/daily", "/verse-card"] },
  { href: "/profile", label: "You", holds: ["/library", "/languages", "/help", "/about", "/privacy", "/terms", "/auth"] },
];

const within = (path: string, root: string) => path === root || path.startsWith(`${root}/`);

/** The tab a screen belongs to, or undefined for search. */
export function tabOf(path: string) {
  return TABS.find((t) => (t.href === "/" ? path === "/" : [t.href, ...t.holds].some((r) => within(path, r))));
}
export const isTabRoot = (path: string) => TABS.some((t) => t.href === path);
export const isChapter = (path: string) => /^\/bible\/[^/]+\/\d+$/.test(path);

const NAMES: Record<string, string> = {
  "/": "Bible Comet",
  "/bible": "Bible",
  "/stories": "Stories",
  "/explore": "Explore",
  "/profile": "You",
  "/search": "Search",
  "/library": "Saved",
  "/languages": "Bible languages",
  "/help": "How to use",
  "/about": "About",
  "/privacy": "Privacy",
  "/terms": "Terms",
  "/plans": "Reading plans",
  "/daily": "Today’s reading",
  "/verse-card": "Verse card",
  "/explore/themes": "Themes",
  "/explore/characters": "People",
  "/explore/timeline": "Timeline",
  "/explore/maps": "Maps",
  "/explore/dictionary": "Dictionary",
  "/explore/collections": "Collections",
  "/auth/sign-in": "Sign in",
  "/auth/reset": "Reset password",
  "/auth/update-password": "New password",
};

/** The name in the bar on top of a screen. */
export function screenName(path: string): string {
  if (NAMES[path]) return NAMES[path];
  const last = path.slice(path.lastIndexOf("/") + 1);
  if (path.startsWith("/bible/")) return getBook(path.split("/")[2])?.name ?? "";
  if (path.startsWith("/stories/")) return STORY_BY_SLUG.get(last)?.title ?? "";
  if (path.startsWith("/plans/")) return PLAN_BY_ID.get(last)?.title ?? "";
  if (path.startsWith("/explore/characters/")) return CHARACTERS.find((c) => c.slug === last)?.name ?? "";
  if (path.startsWith("/explore/themes/")) return TOPIC_BY_SLUG.get(last)?.name ?? "";
  if (path.startsWith("/explore/collections/")) return CURATED_COLLECTIONS.find((c) => c.slug === last)?.title ?? "";
  return "";
}

/** Where Back leads when a screen was opened from outside, so that there is nothing to go back to. */
export function parentOf(path: string): string {
  const up = path.slice(0, path.lastIndexOf("/"));
  if (NAMES[up]) return up;
  if (path.startsWith("/bible/")) return up;
  return tabOf(path)?.href ?? "/";
}

/** Things that lie over a screen. Each of them closes with Escape, so Back presses Escape for them. */
const OPEN = '[role=dialog], [role=toolbar][aria-label^="Actions for"]';
function closeTopmost() {
  const root = document.documentElement;
  const open = root.dataset.focus === "true" || "drawing" in root.dataset || "filmBig" in root.dataset
    || [...document.querySelectorAll<HTMLElement>(OPEN)].some((el) => el.getClientRects().length > 0);
  if (open) (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  return open;
}

interface Router { replace: (href: string) => void }

/** The arrow on top and the phone's own Back do the same: close what is open, else go one step back. */
export function goBack(router: Router, leave: () => void) {
  const path = window.location.pathname;
  if (closeTopmost()) return;
  if (path === "/") leave();
  else if (isTabRoot(path)) router.replace("/");
  else if ((window as { navigation?: { canGoBack: boolean } }).navigation?.canGoBack ?? window.history.length > 1) window.history.back();
  else router.replace(parentOf(path));
}
