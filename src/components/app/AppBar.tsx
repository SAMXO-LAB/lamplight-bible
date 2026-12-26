"use client";

import { Palette, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandMark, Wordmark } from "@/components/ui/Logo";
import { Sheet } from "@/components/ui/Sheet";
import { ThemeSwatches } from "@/components/ui/ThemePicker";
import { goBack, isChapter, isTabRoot, screenName } from "@/lib/app/nav";
import { BackIcon } from "./ui";

/** Phone app only: the bar on top of a screen. A chapter brings its own (ReaderBar). */
export function AppBar() {
  const path = usePathname();
  const router = useRouter();
  const [themes, setThemes] = useState(false);
  // on an iPhone the small title comes once the large one has scrolled away
  useEffect(() => {
    const root = document.documentElement;
    const onScroll = () => { if (window.scrollY > 40) root.dataset.under = ""; else delete root.dataset.under; };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);
  if (isChapter(path)) return null;
  const root = isTabRoot(path);
  return (
    <header className="app-bar">
      {root ? (
        <h1 className="app-title app-title-root flex min-w-0 flex-1 items-center gap-2.5 pl-2 text-[1.35rem] font-semibold tracking-tight text-ink">
          {path === "/" ? <><BrandMark priority className="h-7" /><Wordmark className="text-[1.4rem]" /></> : screenName(path)}
        </h1>
      ) : (
        <>
          <button type="button" onClick={() => goBack(router, () => {})} aria-label="Back" data-symbol="chevron.backward" className="app-icon"><BackIcon /></button>
          <h1 className="app-title min-w-0 flex-1 truncate pl-1 text-[1.1rem] font-semibold text-ink">{screenName(path)}</h1>
        </>
      )}
      <div className="app-tools">
        {path === "/" && <button type="button" onClick={() => setThemes(true)} aria-haspopup="dialog" aria-label="Theme" data-symbol="paintpalette" className="app-icon"><Palette className="h-[21px] w-[21px]" strokeWidth={1.9} /></button>}
        {path !== "/search" && <Link href="/search" aria-label="Search" data-symbol="magnifyingglass" className="app-icon"><Search className="h-[21px] w-[21px]" strokeWidth={1.9} /></Link>}
      </div>
      <Sheet open={themes} onClose={() => setThemes(false)} title="Theme"><div className="pt-1"><ThemeSwatches /></div></Sheet>
    </header>
  );
}
