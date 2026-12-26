"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { APP_SCHEME, WEBSITE } from "@/lib/app/env";
import { installPhoneSpeech } from "@/lib/app/speech";
import { refreshReminder } from "@/lib/app/reminder";
import { DARK_THEMES } from "@/lib/theme-colors";
import { getSupabase } from "@/lib/supabase/client";

if (typeof window !== "undefined") installPhoneSpeech(); // before a film looks for a voice

/** Things that lie over the page. Each of them closes with Escape, so Back presses Escape for them. */
const OPEN = '[role=dialog], [role=toolbar][aria-label^="Actions for"]';
function somethingOpen() {
  const root = document.documentElement;
  if (root.dataset.focus === "true" || "drawing" in root.dataset || "filmBig" in root.dataset) return true;
  return [...document.querySelectorAll<HTMLElement>(OPEN)].some((el) => el.getClientRects().length > 0);
}

/** The page inside the app that an outside address stands for, or null. */
export function pageOf(address: string): string | null {
  let u: URL;
  try { u = new URL(address); } catch { return null; }
  if (u.origin !== WEBSITE && u.origin !== WEBSITE.replace("www.", "")) return null;
  return u.pathname + u.search + u.hash;
}

/** What makes the site behave as a phone app: the Back button, the status bar, links into the app, sign-in and reminders. */
export function AppShell() {
  const router = useRouter();

  useEffect(() => {
    const off: (() => void)[] = [];
    let gone = false;
    const keep = (h: { remove: () => Promise<void> }) => { if (gone) void h.remove(); else off.push(() => void h.remove()); };

    /** Google and email links come back with a code, which only the phone that asked for it can use. */
    const finishSignIn = async (address: URL) => {
      const { Browser } = await import("@capacitor/browser");
      await Browser.close().catch(() => {});
      const code = address.searchParams.get("code");
      const next = address.searchParams.get("next") ?? "/library";
      const sb = getSupabase();
      const failed = !sb || !code || (await sb.auth.exchangeCodeForSession(code)).error;
      router.replace(failed ? "/auth/sign-in?error=callback" : next.startsWith("/") && !next.startsWith("//") ? next : "/library");
    };

    (async () => {
      const [{ App }, { LocalNotifications }] = await Promise.all([import("@capacitor/app"), import("@capacitor/local-notifications")]);
      const open = (address: string) => {
        if (address.startsWith(`${APP_SCHEME}://auth/callback`)) return void finishSignIn(new URL(address));
        const page = pageOf(address);
        if (page) router.push(page);
      };
      keep(await App.addListener("backButton", ({ canGoBack }) => {
        if (somethingOpen()) {
          const target = document.activeElement ?? document.body;
          target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        } else if (window.location.pathname === "/") void App.minimizeApp();
        else if (canGoBack) window.history.back();
        else router.replace("/");
      }));
      keep(await App.addListener("appUrlOpen", ({ url }) => open(url)));
      keep(await LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
        const href = (notification.extra as { href?: string } | undefined)?.href;
        if (href?.startsWith("/")) router.push(href);
      }));
      const launch = await App.getLaunchUrl();
      // the page may load again while the app stays open; the address it was opened with counts once
      if (launch?.url && sessionStorage.getItem("app:launch") !== launch.url) {
        sessionStorage.setItem("app:launch", launch.url);
        open(launch.url);
      }
      await refreshReminder();
    })().catch((e) => console.warn("[app]", e));

    // A page asked for by its address, which the script in layout.tsx turned into the home page plus this note.
    const go = sessionStorage.getItem("app:go");
    if (go) {
      sessionStorage.removeItem("app:go");
      router.replace(go);
    }
    return () => { gone = true; off.forEach((f) => f()); };
  }, [router]);

  // The clock and battery in the status bar are light on dark themes and dark on light ones. A film that
  // fills the screen hides them.
  useEffect(() => {
    const root = document.documentElement;
    let last = "";
    let hidden = false;
    const paint = async () => {
      const { SystemBars, SystemBarsStyle } = await import("@capacitor/core");
      const big = "filmBig" in root.dataset;
      if (big !== hidden) {
        hidden = big;
        await (big ? SystemBars.hide() : SystemBars.show()).catch(() => {});
      }
      const style = DARK_THEMES.includes(root.dataset.theme ?? "") ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
      if (style === last) return;
      last = style;
      await SystemBars.setStyle({ style }).catch(() => {});
    };
    void paint();
    const mo = new MutationObserver(() => void paint());
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-film-big"] });
    return () => mo.disconnect();
  }, []);

  return null;
}
