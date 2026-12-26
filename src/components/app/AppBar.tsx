"use client";

import { ArrowLeft, Palette, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark, Wordmark } from "@/components/ui/Logo";
import { Sheet } from "@/components/ui/Sheet";
import { ThemeSwatches } from "@/components/ui/ThemePicker";
import { goBack, isChapter, isTabRoot, screenName } from "@/lib/app/nav";

/** Phone app only: the bar on top of a screen. A chapter brings its own (ReaderBar). */
export function AppBar() {
  const path = usePathname();
  const router = useRouter();
  const [themes, setThemes] = useState(false);
  if (isChapter(path)) return null;
  const root = isTabRoot(path);
  return (
    <header className="app-bar">
      {root ? (
        <h1 className="flex min-w-0 flex-1 items-center gap-2.5 pl-2 text-[1.35rem] font-semibold tracking-tight text-ink">
          {path === "/" ? <><BrandMark priority className="h-7" /><Wordmark className="text-[1.4rem]" /></> : screenName(path)}
        </h1>
      ) : (
        <>
          <button type="button" onClick={() => goBack(router, () => {})} aria-label="Back" className="app-icon"><ArrowLeft className="h-[22px] w-[22px]" strokeWidth={1.9} /></button>
          <h1 className="min-w-0 flex-1 truncate pl-1 text-[1.1rem] font-semibold text-ink">{screenName(path)}</h1>
        </>
      )}
      {path === "/" && (
        <>
          <button type="button" onClick={() => setThemes(true)} aria-haspopup="dialog" aria-label="Theme" className="app-icon"><Palette className="h-[21px] w-[21px]" strokeWidth={1.9} /></button>
          <Sheet open={themes} onClose={() => setThemes(false)} title="Theme"><div className="pt-1"><ThemeSwatches /></div></Sheet>
        </>
      )}
      {path !== "/search" && <Link href="/search" aria-label="Search" className="app-icon"><Search className="h-[21px] w-[21px]" strokeWidth={1.9} /></Link>}
    </header>
  );
}
