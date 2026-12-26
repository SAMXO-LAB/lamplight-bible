"use client";

import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, ChevronUp, Ellipsis, EllipsisVertical, Languages, Paintbrush, Palette, Share2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ReaderSettings } from "@/components/reader/ReaderSettings";
import { Sheet } from "@/components/ui/Sheet";
import { ThemeSwatches } from "@/components/ui/ThemePicker";
import { useToast } from "@/components/ui/Toast";
import { shareOrCopy } from "@/components/verse/VerseActions";
import { publicUrl } from "@/lib/app/env";
import { goBack } from "@/lib/app/nav";
import { BOOK_BY_ID, chapterLabel } from "@/lib/bible/books";
import { actions, useLibrary } from "@/lib/library/store";
import { BookPicker } from "./BookPicker";
import { BackIcon, Group, Row } from "./ui";
import { VersionSheet, useVersionName } from "./VersionSheet";

/** Which way the page was turned last; the next chapter comes in from that side. */
let turned: 1 | -1 | 0 = 0;
const page = () => document.querySelector<HTMLElement>("[data-reading]");
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Phone app only: the tools over a chapter, the bar below it to change book and chapter, and turning the page with a swipe. */
export function ReaderBar({ bookId, chapter, prev, next }: { bookId: string; chapter: number; prev?: string; next?: string }) {
  const router = useRouter();
  const toast = useToast();
  const book = BOOK_BY_ID.get(bookId)!;
  const label = chapterLabel(book, chapter);
  const version = useVersionName();
  const bookmarked = useLibrary((s) => Object.values(s.bookmarks).some((b) => !b.deleted && b.bookId === bookId && b.chapter === chapter && b.verse === null));
  const [sheet, setSheet] = useState<null | "chapter" | "version" | "theme" | "text" | "more">(null);
  const close = () => setSheet(null);

  // The bar on top steps aside while reading on, and comes back on the way up. The one below stays.
  useEffect(() => {
    const root = document.documentElement;
    let last = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const end = y + window.innerHeight > root.scrollHeight - 80;
      if (y < 60 || end || y < last - 6) delete root.dataset.bars;
      else if (y > last + 6) root.dataset.bars = "off";
      else return;
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); delete root.dataset.bars; };
  }, []);

  // A chapter reached by turning the page slides in from the side it was on.
  useEffect(() => {
    const from = turned;
    turned = 0;
    if (from && !still()) page()?.animate([{ transform: `translateX(${from * 48}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 180, easing: "ease-out" });
  }, []);

  // Swipe left for the next chapter, right for the one before.
  useEffect(() => {
    const main = document.getElementById("main");
    if (!main) return;
    let start: { x: number; y: number; t: number } | null = null;
    let sideways = false;
    const rest = (el: HTMLElement | null) => { if (el) { el.style.transform = ""; el.style.opacity = ""; } };
    const down = (e: TouchEvent) => {
      const { clientX: x, clientY: y } = e.touches[0];
      const root = document.documentElement;
      // the edges belong to the phone's own Back gesture
      const mine = e.touches.length === 1 && x > 28 && x < window.innerWidth - 28 && !("drawing" in root.dataset) && !("choosing" in root.dataset) && !("filmBig" in root.dataset);
      start = mine ? { x, y, t: e.timeStamp } : null;
      sideways = false;
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      if (!sideways) {
        if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) { start = null; return; }
        if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
        sideways = true;
      }
      const el = page();
      const pull = (dx < 0 ? next : prev) ? 0.5 : 0.12;
      if (el) { el.style.transform = `translateX(${dx * pull}px)`; el.style.opacity = String(1 - Math.min(0.5, Math.abs(dx) / 500)); }
    };
    const up = (e: TouchEvent) => {
      if (!start || !sideways) { start = null; return; }
      const dx = e.changedTouches[0].clientX - start.x;
      const quick = Math.abs(dx) / Math.max(1, e.timeStamp - start.t) > 0.45;
      start = null;
      const el = page();
      const to = dx < 0 ? next : prev;
      if (e.type === "touchend" && to && (Math.abs(dx) > window.innerWidth * 0.28 || (quick && Math.abs(dx) > 45))) {
        turned = dx < 0 ? 1 : -1;
        router.replace(to);
        window.setTimeout(() => rest(el), 600); // should the chapter not come
      } else {
        const from = el?.style.transform ?? "none";
        rest(el);
        if (!still()) el?.animate([{ transform: from }, { transform: "none" }], { duration: 140, easing: "ease-out" });
      }
    };
    main.addEventListener("touchstart", down, { passive: true });
    main.addEventListener("touchmove", move, { passive: true });
    main.addEventListener("touchend", up);
    main.addEventListener("touchcancel", up);
    return () => {
      main.removeEventListener("touchstart", down);
      main.removeEventListener("touchmove", move);
      main.removeEventListener("touchend", up);
      main.removeEventListener("touchcancel", up);
    };
  }, [router, prev, next]);

  return (
    <>
      <header className="app-bar">
        <button type="button" onClick={() => goBack(router, () => {})} aria-label="Back" data-symbol="chevron.backward" className="app-icon"><BackIcon /></button>
        <div className="app-icons app-tools ml-auto">
          <button type="button" onClick={() => window.dispatchEvent(new Event("bc:draw"))} aria-label="Draw on this page" data-symbol="paintbrush.pointed" className="app-icon"><Paintbrush className="h-[20px] w-[20px]" strokeWidth={1.8} /></button>
          <button type="button" onClick={() => setSheet("version")} aria-haspopup="dialog" aria-label={`Bible and language: ${version}. Change`} data-symbol="globe" className="app-icon"><Languages className="h-[20px] w-[20px]" strokeWidth={1.8} /></button>
          <button type="button" onClick={() => setSheet("theme")} aria-haspopup="dialog" aria-label="Theme" data-symbol="paintpalette" className="app-icon"><Palette className="h-[20px] w-[20px]" strokeWidth={1.8} /></button>
          <button type="button" onClick={() => setSheet("text")} aria-haspopup="dialog" aria-label="Text settings" data-symbol="textformat.size" className="app-icon text-[1.05rem] font-semibold">Aa</button>
          <button type="button" onClick={() => setSheet("more")} aria-haspopup="dialog" aria-label="More" data-symbol="ellipsis" className="app-icon"><EllipsisVertical className="h-[20px] w-[20px] ios:hidden" strokeWidth={1.9} /><Ellipsis className="hidden h-[20px] w-[20px] ios:block" strokeWidth={1.9} /></button>
        </div>
      </header>
      <nav aria-label="Chapters" className="app-turn">
        {prev ? <Link href={prev} replace onClick={() => { turned = -1; }} aria-label="Previous chapter" data-symbol="chevron.left" className="app-icon"><ChevronLeft className="h-6 w-6" /></Link> : <span className="w-11" />}
        <button type="button" onClick={() => setSheet("chapter")} aria-haspopup="dialog" aria-label={`${label}. Choose another book or chapter`} data-symbol="" data-name={label} className="app-press min-h-12 min-w-0 flex-1 px-2 text-center">
          <span className="flex items-center justify-center gap-1 text-[1.05rem] font-semibold leading-tight text-ink"><span className="truncate">{label}</span><ChevronUp className="h-4 w-4 shrink-0 text-accent" strokeWidth={2.2} aria-hidden /></span>
          <span className="block truncate text-[0.75rem] leading-tight text-muted">{version}</span>
        </button>
        {next ? <Link href={next} replace onClick={() => { turned = 1; }} aria-label="Next chapter" data-symbol="chevron.right" className="app-icon"><ChevronRight className="h-6 w-6" /></Link> : <span className="w-11" />}
      </nav>

      <BookPicker open={sheet === "chapter"} onClose={close} book={book} chapter={chapter} />
      <VersionSheet open={sheet === "version"} onClose={close} bookId={bookId} bookName={book.name} />
      <Sheet open={sheet === "theme"} onClose={close} title="Theme"><div className="pt-1"><ThemeSwatches /></div></Sheet>
      <Sheet open={sheet === "text"} onClose={close} title="Text"><ReaderSettings /></Sheet>
      <Sheet open={sheet === "more"} onClose={close} title={label}>
        <div className="[&>section]:mt-1">
          <Group>
            <Row plain icon={bookmarked ? BookmarkCheck : Bookmark} label={bookmarked ? "Remove bookmark" : "Bookmark this chapter"} onClick={() => { toast(actions.toggleBookmark(bookId, chapter, null) ? "Chapter bookmarked" : "Bookmark removed"); close(); }} />
            <Row plain icon={Share2} label="Share this chapter" onClick={() => { close(); void shareOrCopy(`${label} in Bible Comet`, publicUrl(`/bible/${book.slug}/${chapter}`), toast); }} />
          </Group>
        </div>
      </Sheet>
    </>
  );
}
