"use client";

import { useSyncExternalStore } from "react";

/** Chrome/Edge/Android hand us this event when the site can be installed; we keep it for our own button. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** On Android the offer is the real app, a file to download, and not the browser's shortcut. */
export type InstallMode = "prompt" | "android" | "ios" | "installed" | "none";

let deferred: BeforeInstallPromptEvent | null = null;
let mode: InstallMode = "none";
let iosHelp = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    document.referrer.startsWith("android-app://")
  );
}

function isIosSafari() {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // Other iOS browsers (Chrome, Firefox, in-app browsers) can also add to the home screen from their share menu on iOS 16.4+.
  return ios;
}

let started = false;
/** Called once on load. */
export function startInstallWatch() {
  if (started || typeof window === "undefined") return;
  started = true;
  mode = isStandalone() ? "installed" : isIosSafari() ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "none";
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    if (mode !== "installed" && mode !== "android") {
      mode = "prompt";
      emit();
    }
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    mode = "installed";
    emit();
  });
  emit();
}

export function useInstallMode(): InstallMode {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => mode,
    () => "none"
  );
}

export function useIosHelp(): [boolean, (open: boolean) => void] {
  const open = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => iosHelp,
    () => false
  );
  return [open, (v) => ((iosHelp = v), emit())];
}

/**
 * Starts installing: the app's file on Android, the browser's own dialog where there is one, or the
 * Add to Home Screen steps on iPhone and iPad. Returns true if the person installed.
 */
export async function promptInstall(): Promise<boolean> {
  if (mode === "ios") {
    iosHelp = true;
    emit();
    return false;
  }
  if (mode === "android") {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a file to download, not a page
    window.location.assign("/app/android");
    return false;
  }
  if (!deferred) return false;
  const e = deferred;
  await e.prompt();
  const { outcome } = await e.userChoice;
  deferred = null;
  if (outcome === "accepted") mode = "installed";
  else mode = "none"; // Chrome won't offer the same event again until the next visit
  emit();
  return outcome === "accepted";
}
