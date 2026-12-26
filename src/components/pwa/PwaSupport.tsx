"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Share, SquarePlus, X } from "lucide-react";
import { BrandMark } from "@/components/ui/Logo";
import { Sheet } from "@/components/ui/Sheet";
import { tourAnswered } from "@/components/tour/tour";
import { promptInstall, startInstallWatch, useInstallMode, useIosHelp } from "./install";

const DISMISSED = "bg:install-off";

/** Registers the offline service worker and offers to install the app. */
export function PwaSupport() {
  const pathname = usePathname();
  const mode = useInstallMode();
  const [iosHelp, setIosHelp] = useIosHelp();
  const [offered, setOffered] = useState(false);
  const eligible = pathname === "/" && mode !== "none" && mode !== "installed";
  const banner = offered && eligible;

  useEffect(() => {
    startInstallWatch();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((e) => console.warn("[sw]", e));
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  // A gentle offer on the home page, once, a few seconds in. Closing it hides it for good.
  useEffect(() => {
    if (!eligible || offered) return;
    try {
      if (localStorage.getItem(DISMISSED)) return;
    } catch {}
    // a first-time visitor is offered the tour first (SiteTour.tsx); one offer at a time
    const t = setTimeout(() => { if (tourAnswered()) setOffered(true); }, 6000);
    return () => clearTimeout(t);
  }, [eligible, offered]);

  const dismiss = () => {
    setOffered(false);
    try {
      localStorage.setItem(DISMISSED, "1");
    } catch {}
  };

  return (
    <>
      <AnimatePresence>
        {banner && (
          <motion.div
            role="region"
            aria-label="Install Bible Comet"
            data-chrome
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-surface/95 p-3 pr-2 shadow-[0_18px_50px_-18px_rgba(0,0,0,.55)] backdrop-blur-xl lg:inset-x-auto lg:bottom-6 lg:right-6"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-lg leading-tight text-ink">Bible Comet app</p>
              <p className="text-xs leading-snug text-muted">{mode === "android" ? "The whole Bible on your phone, even without internet." : "Full screen on your home screen, and works offline."}</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                dismiss();
                await promptInstall();
              }}
              className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-ink"
            >
              {mode === "android" ? "Download" : "Install"}
            </button>
            <button type="button" onClick={dismiss} aria-label="Not now" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={iosHelp} onClose={() => setIosHelp(false)} title="Install Bible Comet">
        <div className="flex flex-col items-center text-center">
          <BrandMark className="h-12" />
          <h2 className="display mt-4 text-3xl text-ink">Add to your Home Screen</h2>
          <p className="mt-2 text-sm text-muted">Bible Comet opens full screen like any other app, and pages you&rsquo;ve read work offline.</p>
        </div>
        <ol className="mx-auto mt-6 max-w-sm space-y-4 text-ink">
          <li className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/15 text-accent"><Share className="h-[18px] w-[18px]" /></span>
            <span>Tap the <b>Share</b> button in your browser&rsquo;s toolbar.</span>
          </li>
          <li className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/15 text-accent"><SquarePlus className="h-[18px] w-[18px]" /></span>
            <span>Scroll down and choose <b>Add to Home Screen</b>.</span>
          </li>
          <li className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent/15 font-display text-lg text-accent">3</span>
            <span>Tap <b>Add</b>. Bible Comet appears on your Home Screen.</span>
          </li>
        </ol>
        <button type="button" onClick={() => setIosHelp(false)} className="mx-auto mt-8 block rounded-full bg-ink px-6 py-3 text-bg">Got it</button>
      </Sheet>
    </>
  );
}
