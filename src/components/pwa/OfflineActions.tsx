"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Where the reader was going before the connection dropped (the service worker passes it as ?from=). */
function target() {
  const from = new URLSearchParams(location.search).get("from");
  return from && from.startsWith("/") && !from.startsWith("//") ? from : "/";
}

/** Try-again button plus links to the pages saved on this device. */
export function OfflineActions() {
  const [saved, setSaved] = useState<{ href: string; label: string }[]>([]);

  useEffect(() => {
    const retry = () => location.replace(target());
    window.addEventListener("online", retry);
    (async () => {
      if (!("caches" in window)) return;
      const cache = await caches.open("bc-pages");
      const keys = await cache.keys();
      const list = keys
        .map((r) => new URL(r.url).pathname)
        .filter((p) => p.startsWith("/bible/") && p.split("/").length === 4)
        .slice(-8)
        .reverse()
        .map((p) => {
          const [, , book, ch] = p.split("/");
          const name = decodeURIComponent(book).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
          return { href: p, label: `${name} ${ch}` };
        });
      setSaved(list);
    })().catch(() => {});
    return () => window.removeEventListener("online", retry);
  }, []);

  return (
    <>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => location.replace(target())} className="rounded-full bg-ink px-6 py-3 text-bg">Try again</button>
        <Link href="/" className="rounded-full border border-line px-6 py-3 text-ink hover:bg-surface">Home</Link>
      </div>
      {saved.length > 0 && (
        <div className="mt-10 w-full">
          <p className="eyebrow mb-3">Saved on this device</p>
          <ul className="flex flex-wrap justify-center gap-2">
            {saved.map((s) => (
              <li key={s.href}>
                <a href={s.href} className="inline-block rounded-full border border-line px-4 py-2 text-sm text-ink hover:bg-surface">{s.label}</a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
