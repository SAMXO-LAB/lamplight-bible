import type { Metadata } from "next";
import { OfflineActions } from "@/components/pwa/OfflineActions";

export const metadata: Metadata = {
  title: "You're offline",
  robots: { index: false },
};

/** Shown by the app's service worker when a page is opened with no connection and it hasn't been saved yet. */
export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 py-20 text-center">
      <p className="eyebrow">No connection</p>
      <h1 className="display mt-3 text-5xl text-ink">You&rsquo;re offline</h1>
      <p className="mt-4 font-serif text-lg text-muted">
        This page hasn&rsquo;t been saved on this device yet. Chapters and pages you&rsquo;ve opened before still work without a connection.
      </p>
      <OfflineActions />
    </div>
  );
}
