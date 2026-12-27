"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Bookmark, BookmarkCheck, Check, CircleCheck, Copy, FolderPlus, Highlighter, ImageDown, Maximize2, Minimize2,
  NotebookPen, Paintbrush, Share2, Sparkles, Type, X, Eraser, Search,
} from "lucide-react";
import { actions, useLibrary } from "@/lib/library/store";
import { ALT_TRANSLATIONS, HIGHLIGHT_COLORS, READER_FONTS, THEMES, type TranslationChoice } from "@/lib/themes";
import { ArtLayer } from "./art/ArtLayer";
import { verseKey } from "@/lib/library/types";
import { Popover } from "@/components/ui/Popover";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { CollectionPicker } from "@/components/verse/CollectionPicker";
import { shareOrCopy } from "@/components/verse/VerseActions";
import { ReaderSettings } from "./ReaderSettings";
import { IN_APP, publicUrl } from "@/lib/app/env";
import { copyText } from "@/lib/clipboard";
import { fetchChapter } from "@/lib/data";
import { keyVersesOf } from "@/lib/scripture/keyVerses";
import { hasBook, loadVerses, useLanguage } from "@/lib/languages";
import { LanguageButton, LanguageCredit } from "@/components/languages/LanguageButton";

export interface ReaderVerse {
  n: number;
  text: string;
  paragraph?: boolean;
  /** Words of Jesus: the whole verse, or [start, end) ranges into `text`. */
  jesus?: true | [number, number][];
}

interface Props {
  bookId: string;
  bookName: string;
  chapter: number;
  chapterLabel: string;
  verses: ReaderVerse[];
  abbreviation: string;
  /** Topics that list a verse of this chapter: verse number -> topic names/slugs */
  topicsByVerse: Record<number, { slug: string; name: string }[]>;
  relatedChapters: { href: string; label: string }[];
  hasGuide: boolean;
  /** Shown right where the chapter text ends, such as the previous / next chapter links. */
  endSlot?: ReactNode;
}

/** Render KJV translator-supplied words ([...]) in italics. */
function renderText(text: string) {
  if (!text.includes("[")) return text;
  const parts = text.split(/(\[[^\]]*\])/g);
  return parts.map((p, i) => (p.startsWith("[") ? <em key={i} className="supplied">{p.slice(1, -1)}</em> : <Fragment key={i}>{p}</Fragment>));
}
const plain = (t: string) => t.replace(/[[\]]/g, "");

/** Verse text with the words of Jesus in red. Range edges never split a [supplied word]. */
function renderVerse(v: ReaderVerse, redLetter: boolean) {
  const { text, jesus } = v;
  if (!redLetter || !jesus) return renderText(text);
  if (jesus === true) return <span className="wj">{renderText(text)}</span>;
  const out: React.ReactNode[] = [];
  let i = 0;
  for (const [a0, b0] of jesus) {
    let a = Math.max(a0, i);
    let b = Math.min(b0, text.length);
    if (text.lastIndexOf("[", a - 1) > text.lastIndexOf("]", a - 1)) a = text.lastIndexOf("[", a - 1);
    if (text.lastIndexOf("[", b - 1) > text.lastIndexOf("]", b - 1)) {
      const c = text.indexOf("]", b);
      if (c >= 0) b = c + 1;
    }
    if (b <= a) continue;
    if (a > i) out.push(<Fragment key={`t${i}`}>{renderText(text.slice(i, a))}</Fragment>);
    out.push(<span key={`j${a}`} className="wj">{renderText(text.slice(a, b))}</span>);
    i = b;
  }
  if (i < text.length) out.push(<Fragment key={`t${i}`}>{renderText(text.slice(i))}</Fragment>);
  return out;
}

function rangeLabel(ns: number[]) {
  const s = [...ns].sort((a, b) => a - b);
  const parts: string[] = [];
  let start = s[0], prev = s[0];
  for (const n of s.slice(1).concat(Infinity)) {
    if (n === prev + 1) { prev = n; continue; }
    parts.push(start === prev ? `${start}` : `${start}–${prev}`);
    start = prev = n;
  }
  return parts.join(", ");
}

export function ChapterReader(p: Props) {
  const toast = useToast();
  const reader = useLibrary((s) => s.reader);
  const highlights = useLibrary((s) => s.highlights);
  const notes = useLibrary((s) => s.notes);
  const bookmarks = useLibrary((s) => s.bookmarks);
  const completedAt = useLibrary((s) => s.completed[`${p.bookId}.${p.chapter}`]);

  const [selected, setSelected] = useState<number[]>([]);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [sheet, setSheet] = useState<null | "note" | "collection" | "related">(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [focus, setFocus] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const theme = useLibrary((s) => s.theme);
  const darkTheme = THEMES.find((t) => t.id === theme)?.dark ?? false;
  const closeDrawing = useCallback(() => setDrawing(false), []);
  const artSaveFailed = useCallback(() => toast("This browser is out of space, so the latest drawing was not saved"), [toast]);
  const keyVerses = useMemo(() => keyVersesOf(p.bookId, p.chapter), [p.bookId, p.chapter]);
  const redLetter = reader.redLetter ?? true;
  const showKey = reader.keyVerses ?? true;

  // Other translations are fetched on demand; the page itself is rendered with the main text.
  const choice: TranslationChoice = reader.translation ?? "default";
  const wantKey = choice === "default" ? null : `${choice}/${p.bookId}/${p.chapter}`;
  const [alt, setAlt] = useState<{ key: string; verses: ReaderVerse[]; abbreviation: string; name: string; copyright: string } | { key: string; failed: true } | null>(null);
  useEffect(() => {
    if (choice === "default" || !wantKey) return;
    let live = true;
    fetchChapter(choice, p.bookId, p.chapter)
      .then((d) => {
        if (live) setAlt({ key: wantKey, verses: d.verses, ...d.translation });
      })
      .catch(() => live && setAlt({ key: wantKey, failed: true }));
    return () => { live = false; };
  }, [wantKey, choice, p.bookId, p.chapter]);
  const current = alt && alt.key === wantKey && !("failed" in alt) ? alt : null;
  const loadingAlt = Boolean(wantKey) && (!alt || alt.key !== wantKey);
  const altFailed = Boolean(wantKey) && alt?.key === wantKey && "failed" in alt;
  const englishVerses = current?.verses ?? p.verses;

  // Every other language is fetched on demand. `lang` is null while the list of languages is on its way.
  const wanted = reader.language ?? "en";
  const lang = useLanguage(wanted);
  const langCode = lang?.code ?? wanted;
  const inEnglish = langCode === "en";
  const missing = lang !== null && !hasBook(lang, p.bookId);
  const langKey = inEnglish || missing ? null : `${langCode}/${p.bookId}/${p.chapter}`;
  const [foreign, setForeign] = useState<{ key: string; verses: ReaderVerse[] } | { key: string; failed: true } | null>(null);
  useEffect(() => {
    if (!langKey || !lang) return;
    let live = true;
    loadVerses(lang, p.bookId, p.chapter)
      .then((vs) => { if (live) setForeign({ key: langKey, verses: vs }); })
      .catch(() => live && setForeign({ key: langKey, failed: true }));
    return () => { live = false; };
  }, [langKey, lang, p.bookId, p.chapter]);
  const fetched = langKey && foreign?.key === langKey ? foreign : null;
  const loadingLang = Boolean(langKey) && !fetched;
  const langFailed = fetched !== null && "failed" in fetched;
  const foreignVerses = fetched && "verses" in fetched && fetched.verses.length ? fetched.verses : null;
  const notTranslated = missing || (fetched !== null && !langFailed && !foreignVerses);
  const parallel = Boolean(foreignVerses && reader.parallel);
  const englishByN = useMemo(() => new Map(englishVerses.map((v) => [v.n, v])), [englishVerses]);
  const verses = foreignVerses ?? englishVerses;
  const abbreviation = foreignVerses && lang ? (lang.licence ? `${lang.title}, ${lang.english}` : `IRV ${lang.english}`) : current?.abbreviation ?? p.abbreviation;

  const hlMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const h of Object.values(highlights)) {
      if (h.deleted) continue;
      const [b, c, v] = h.key.split(".");
      if (b === p.bookId && Number(c) === p.chapter) m.set(Number(v), HIGHLIGHT_COLORS.find((x) => x.id === h.color)?.value ?? "#f1d88a");
    }
    return m;
  }, [highlights, p.bookId, p.chapter]);

  const notesByVerse = useMemo(() => {
    const m = new Map<number, { id: string; body: string }[]>();
    for (const n of Object.values(notes)) {
      if (n.deleted) continue;
      const [b, c, v] = n.key.split(".");
      if (b === p.bookId && Number(c) === p.chapter) m.set(Number(v), [...(m.get(Number(v)) ?? []), { id: n.id, body: n.body }]);
    }
    return m;
  }, [notes, p.bookId, p.chapter]);

  const bookmarkFor = useCallback(
    (verse: number | null) => Object.values(bookmarks).find((b) => !b.deleted && b.bookId === p.bookId && b.chapter === p.chapter && b.verse === verse),
    [bookmarks, p.bookId, p.chapter],
  );

  // Record the visit once per chapter view.
  useEffect(() => {
    actions.recordVisit(p.bookId, p.chapter);
  }, [p.bookId, p.chapter]);

  // Clear selection when navigating between chapters.
  useEffect(() => {
    setSelected([]);
    setAnchor(null);
  }, [p.bookId, p.chapter]);

  // Distraction-free mode hides site chrome.
  useEffect(() => {
    document.documentElement.dataset.focus = focus ? "true" : "";
    return () => {
      document.documentElement.dataset.focus = "";
    };
  }, [focus]);

  // In the app the bar on top starts the drawing, and makes room for the menu of the chosen verses.
  useEffect(() => {
    if (!IN_APP) return;
    const draw = () => { setSelected([]); setDrawing(true); };
    window.addEventListener("bc:draw", draw);
    return () => window.removeEventListener("bc:draw", draw);
  }, []);
  const choosing = selected.length > 0;
  useEffect(() => {
    if (!IN_APP) return;
    document.documentElement.toggleAttribute("data-choosing", choosing);
    return () => document.documentElement.removeAttribute("data-choosing");
  }, [choosing]);

  // Keyboard: Escape clears selection / exits focus, arrow keys navigate chapters.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as Partial<HTMLElement>)?.closest?.("input, textarea, [contenteditable]")) return;
      if (e.key === "Escape") {
        if (selected.length) setSelected([]);
        else if (focus) setFocus(false);
      }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [selected.length, focus]);

  const toggleVerse = (n: number, shift: boolean) => {
    if (shift && anchor !== null) {
      const [a, b] = [Math.min(anchor, n), Math.max(anchor, n)];
      setSelected(Array.from({ length: b - a + 1 }, (_, i) => a + i));
      return;
    }
    setAnchor(n);
    setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n].sort((a, b) => a - b)));
  };

  const sel = [...selected].sort((a, b) => a - b);
  const keys = sel.map((n) => verseKey(p.bookId, p.chapter, n));
  const selLabel = sel.length ? `${p.chapterLabel}:${rangeLabel(sel)}` : "";
  const contiguous = sel.length > 0 && sel[sel.length - 1] - sel[0] === sel.length - 1;
  const selRef = sel.length ? `${p.bookId}.${p.chapter}.${sel[0]}${sel.length > 1 && contiguous ? `-${sel[sel.length - 1]}` : ""}` : "";
  const selText = sel.map((n) => (foreignVerses ? (t: string) => t : plain)(verses.find((v) => v.n === n)?.text ?? "")).join(" ");
  const quote = `“${selText}” — ${selLabel} (${abbreviation})`;
  const permalink = typeof window !== "undefined" ? publicUrl(`/bible/${window.location.pathname.split("/")[2]}/${p.chapter}#v${sel[0]}`) : "";

  const fontCss = READER_FONTS.find((f) => f.id === reader.font)?.css;
  const style = {
    "--reader-font": fontCss,
    "--reader-size": `${reader.size}px`,
    "--reader-leading": reader.leading,
    "--reader-ink": reader.customInk ?? undefined,
    maxWidth: `${reader.width}ch`,
  } as React.CSSProperties;

  const chapterBookmark = bookmarkFor(null);
  const paragraphs = useMemo(() => {
    if (!reader.paragraphs || parallel) return verses.map((v) => [v]);
    const out: ReaderVerse[][] = [];
    verses.forEach((v, i) => {
      if (i === 0 || v.paragraph || !out.length) out.push([v]);
      else out[out.length - 1].push(v);
    });
    // Sources without paragraph markers: group in fives for readability.
    if (out.length === 1 && verses.length > 8) {
      const g: ReaderVerse[][] = [];
      for (let i = 0; i < verses.length; i += 5) g.push(verses.slice(i, i + 5));
      return g;
    }
    return out;
  }, [verses, reader.paragraphs, parallel]);

  return (
    <div className="relative" style={reader.customBg ? { background: reader.customBg, borderRadius: 24 } : undefined}>
      {/* The app has a bar of its own for all of this (ReaderBar). */}
      {!IN_APP && (
        <>
          {/* Toolbar */}
          <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 -mx-5 mb-10 flex items-center justify-between gap-2 border-b border-line bg-bg/85 px-5 py-2.5 backdrop-blur-xl md:top-[calc(72px+env(safe-area-inset-top))] md:mx-0 md:rounded-full md:border md:px-3 [html[data-focus=true]_&]:top-[env(safe-area-inset-top)]" style={reader.customBg ? { background: `${reader.customBg}dd` } : undefined}>
            <p className="truncate pl-1 font-display text-lg text-ink">{p.chapterLabel}</p>
            <div className="flex items-center gap-1">
              <button type="button" data-tour="bookmark" onClick={() => { const added = actions.toggleBookmark(p.bookId, p.chapter, null); toast(added ? "Chapter bookmarked" : "Bookmark removed"); }}
                className="grid h-9 w-9 place-items-center rounded-full text-ink/80 hover:bg-ink/5" aria-label={chapterBookmark ? "Remove chapter bookmark" : "Bookmark this chapter"} aria-pressed={Boolean(chapterBookmark)}>
                {chapterBookmark ? <BookmarkCheck className="h-[18px] w-[18px] text-accent" strokeWidth={1.6} /> : <Bookmark className="h-[18px] w-[18px]" strokeWidth={1.6} />}
              </button>
              <button type="button" data-tour="draw" onClick={() => { setSelected([]); setDrawing((d) => !d); }}
                className={`grid h-9 w-9 place-items-center rounded-full hover:bg-ink/5 ${drawing ? "bg-accent text-accent-ink hover:bg-accent" : "text-ink/80"}`} aria-label={drawing ? "Stop drawing" : "Draw, paint and write on this chapter"} aria-pressed={drawing} title="Draw and paint">
                <Paintbrush className="h-[18px] w-[18px]" strokeWidth={1.6} />
              </button>
              <Popover label="Reading settings" trigger={() => <span className="grid h-9 w-9 place-items-center rounded-full text-ink/80 hover:bg-ink/5"><Type className="h-[18px] w-[18px]" strokeWidth={1.6} /></span>}>
                {() => <ReaderSettings />}
              </Popover>
              <button type="button" data-tour="focus" onClick={() => setFocus((f) => !f)} className="grid h-9 w-9 place-items-center rounded-full text-ink/80 hover:bg-ink/5" aria-label={focus ? "Exit reading mode" : "Distraction-free reading mode"} aria-pressed={focus}>
                {focus ? <Minimize2 className="h-[18px] w-[18px]" strokeWidth={1.6} /> : <Maximize2 className="h-[18px] w-[18px]" strokeWidth={1.6} />}
              </button>
            </div>
          </div>

          {/* Translation */}
          <div data-chrome data-tour="language" className="mx-auto -mt-4 mb-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-2" style={{ maxWidth: style.maxWidth }}>
            <div role="radiogroup" aria-label="Translation" className="inline-flex rounded-full border border-line p-0.5">
              {([{ id: "default", abbreviation: p.abbreviation || "KJV", name: "" }, ...ALT_TRANSLATIONS] as const).map((t) => {
                const on = choice === t.id;
                return (
                  <button key={t.id} type="button" role="radio" aria-checked={on} title={t.name || undefined}
                    onClick={() => actions.setReader({ translation: t.id as TranslationChoice })}
                    className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide transition ${on ? "text-bg" : "text-muted hover:text-ink"}`}>
                    {on && <motion.span layoutId="translation-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                    <span className="relative">{t.abbreviation}</span>
                  </button>
                );
              })}
            </div>
            <LanguageButton language={lang} bookId={p.bookId} bookName={p.bookName} onPick={(l) => actions.setReader({ language: l.code })} />
            {!inEnglish && lang && !missing && (
              <button type="button" role="switch" aria-checked={Boolean(reader.parallel)} onClick={() => actions.setReader({ parallel: !reader.parallel })}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${reader.parallel ? "border-ink bg-ink text-bg" : "border-line text-muted hover:text-ink"}`}>
                {lang.english} + English
              </button>
            )}
          </div>
        </>
      )}
      {altFailed && <p className="mx-auto mb-6 text-center text-sm text-muted">That translation could not be loaded, so the {p.abbreviation} is shown.</p>}
      {langFailed && <p className="mx-auto mb-6 text-center text-sm text-muted">The {lang?.english} text of this chapter could not be loaded, so English is shown.</p>}
      {notTranslated && <p className="mx-auto mb-6 text-center text-sm text-muted" role="status">This {lang?.english} Bible does not have {missing ? p.bookName : p.chapterLabel} yet, so English is shown.</p>}

      {/* Scripture */}
      <div className="relative">
      <article ref={articleRef} lang={foreignVerses ? lang?.tag : undefined} dir={foreignVerses && lang?.rtl ? "rtl" : undefined} className={`scripture mx-auto transition-opacity duration-300 ${loadingAlt || loadingLang ? "opacity-40" : "opacity-100"}`} aria-busy={loadingAlt || loadingLang} style={style} aria-label={`${p.chapterLabel} text`} data-hl={reader.highlightStyle}>
        {paragraphs.map((para, pi) => (
          <p key={pi} className={`${reader.paragraphs && !parallel ? "mb-[1.35em] indent-0" : "mb-[0.35em]"} ${pi === 0 && reader.dropCap && !foreignVerses ? "dropcap" : ""}`}>
            {para.map((v) => {
              const hl = hlMap.get(v.n);
              const isSel = selected.includes(v.n);
              const vn = notesByVerse.get(v.n);
              const vb = bookmarkFor(v.n);
              const isKey = showKey && keyVerses.has(v.n);
              return (
                <Fragment key={v.n}>
                  <span
                    id={`v${v.n}`}
                    role="button"
                    tabIndex={0}
                    data-selected={isSel}
                    aria-pressed={isSel}
                    aria-label={`Verse ${v.n}${isKey ? ", key verse" : ""}`}
                    onClick={(e) => toggleVerse(v.n, e.shiftKey)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleVerse(v.n, e.shiftKey);
                      }
                    }}
                    className={`verse scroll-mt-40 focus-visible:outline-none ${isKey ? "key-verse" : ""} ${hl ? `hl-${reader.highlightStyle}` : ""}`}
                    style={hl ? ({ "--hl": hl } as React.CSSProperties) : undefined}
                  >
                    {reader.verseNumbers && !(pi === 0 && v.n === para[0].n && reader.dropCap && !foreignVerses) && <sup className="vnum" aria-hidden>{v.n}</sup>}
                    {isKey && <span className="key-mark" aria-hidden>✦</span>}
                    {foreignVerses ? v.text : renderVerse(v, redLetter)}
                    {parallel && englishByN.get(v.n) && (
                      <span className="mb-2 mt-0.5 block font-serif text-[0.78em] leading-snug text-muted" lang="en" dir="ltr">{renderVerse(englishByN.get(v.n)!, redLetter)}</span>
                    )}
                    {(vn || vb) && (
                      <span className="ml-1 inline-flex translate-y-[-0.15em] gap-0.5 align-middle text-accent" aria-label={`${vn ? "Has a note" : ""} ${vb ? "Bookmarked" : ""}`}>
                        {vb && <Bookmark className="h-3 w-3 fill-current" />}
                        {vn && <NotebookPen className="h-3 w-3" />}
                      </span>
                    )}
                  </span>
                  {reader.paragraphs ? " " : null}
                  {!reader.paragraphs ? null : null}
                </Fragment>
              );
            })}
          </p>
        ))}
        {verses.length === 0 && <p className="text-muted">This chapter could not be loaded right now.</p>}
      </article>
      <ArtLayer key={`${p.bookId}.${p.chapter}.${choice}${foreignVerses ? `.${langCode}` : ""}`} storageKey={`${p.bookId}.${p.chapter}.${choice}${foreignVerses ? `.${langCode}` : ""}`} articleRef={articleRef} active={drawing} onClose={closeDrawing} theme={theme} dark={darkTheme} onSaveFailed={artSaveFailed} />
      </div>
      {foreignVerses && lang && <p className="mx-auto mt-8 text-center text-xs text-faint"><LanguageCredit language={lang} /></p>}
      {current && (!foreignVerses || parallel) && <p className={`mx-auto ${foreignVerses ? "mt-1" : "mt-8"} text-center text-xs text-faint`}>{current.name} ({current.abbreviation}). {current.copyright}</p>}
      {!IN_APP && p.endSlot}

      {/* Your notes in this chapter */}
      {notesByVerse.size > 0 && (
        <aside className="mx-auto mt-14 max-w-[62ch] rounded-2xl border border-line bg-surface/70 p-6" aria-label="Your notes">
          <p className="eyebrow mb-4">Your notes in this chapter</p>
          <ul className="space-y-4">
            {[...notesByVerse.entries()].sort((a, b) => a[0] - b[0]).map(([v, list]) =>
              list.map((n) => (
                <li key={n.id} className="group flex gap-4">
                  <a href={`#v${v}`} className="font-display text-xl text-accent">{v}</a>
                  <p className="flex-1 whitespace-pre-wrap font-serif text-lg text-ink/90">{n.body}</p>
                  <button type="button" onClick={() => { actions.deleteNote(n.id); toast("Note deleted"); }} className="self-start text-xs text-muted opacity-0 transition hover:text-ink group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100">Delete</button>
                </li>
              )),
            )}
          </ul>
        </aside>
      )}

      {/* Completion */}
      <div className="mx-auto mt-16 flex max-w-[62ch] flex-col app:mt-8 items-center gap-3 text-center">
        <button
          type="button"
          data-tour="done"
          onClick={() => {
            actions.setCompleted(p.bookId, p.chapter, !completedAt);
            if (!completedAt) toast("Chapter marked as read");
          }}
          className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm transition ${completedAt ? "bg-accent text-accent-ink" : "border border-line text-ink hover:bg-ink/5"}`}
          aria-pressed={Boolean(completedAt)}
        >
          {completedAt ? <CircleCheck className="h-4 w-4" /> : <Check className="h-4 w-4" />}
          {completedAt ? "Read" : "Mark chapter as read"}
        </button>
        <p className="text-xs text-muted">Tap any verse to highlight, note, save or share it.{!IN_APP && " Shift-click to select a range."}</p>
      </div>
      {IN_APP && p.endSlot}

      {/* Floating verse action menu */}
      <AnimatePresence>
        {sel.length > 0 && (
          <motion.div
            initial={{ y: 30, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-20 z-50 app:bottom-[calc(0.75rem+env(safe-area-inset-bottom))] app:bg-raised mx-auto max-w-[52rem] rounded-3xl border border-line bg-raised/95 p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] backdrop-blur-xl lg:bottom-8"
            role="toolbar"
            aria-label={`Actions for ${selLabel}`}
          >
            <div className="flex items-center justify-between px-2 pb-2">
              <p className="font-display text-lg text-ink">{selLabel}</p>
              <button type="button" onClick={() => setSelected([])} className="grid h-8 w-8 place-items-center rounded-full hover:bg-ink/5" aria-label="Clear selection"><X className="h-4 w-4" /></button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-1 pt-3">
              <div className="mr-1 flex items-center gap-1.5 rounded-full border border-line px-2 py-1.5" aria-label="Highlight colours">
                <Highlighter className="h-4 w-4 text-muted" strokeWidth={1.5} aria-hidden />
                {HIGHLIGHT_COLORS.map((c) => (
                  <button key={c.id} type="button" title={`Highlight ${c.name}`} aria-label={`Highlight ${c.name}`} onClick={() => { actions.highlight(keys, c.id); setSelected([]); }}
                    className="h-6 w-6 rounded-full ring-1 ring-black/10 transition hover:scale-110" style={{ background: c.value }} />
                ))}
                {sel.some((n) => hlMap.has(n)) && (
                  <button type="button" title="Remove highlight" aria-label="Remove highlight" onClick={() => { actions.clearHighlight(keys); setSelected([]); }} className="grid h-6 w-6 place-items-center rounded-full text-muted hover:text-ink"><Eraser className="h-4 w-4" /></button>
                )}
              </div>
              <ActionBtn icon={Bookmark} label={sel.length === 1 && bookmarkFor(sel[0]) ? "Unbookmark" : "Bookmark"} onClick={() => { sel.forEach((n) => actions.toggleBookmark(p.bookId, p.chapter, n)); toast("Bookmarks updated"); setSelected([]); }} />
              <ActionBtn icon={Copy} label="Copy" onClick={async () => { toast((await copyText(quote)) ? "Copied" : "Could not copy on this device"); }} />
              <ActionBtn icon={Share2} label="Share" onClick={() => shareOrCopy(quote, permalink, toast)} />
              {contiguous && <ActionBtn icon={ImageDown} label="Image" href={`/verse-card?ref=${encodeURIComponent(selRef)}`} />}
              <ActionBtn icon={FolderPlus} label="Collect" onClick={() => setSheet("collection")} />
              <ActionBtn icon={NotebookPen} label="Note" onClick={() => { setNoteDraft(""); setSheet("note"); }} />
              {!IN_APP && <ActionBtn icon={Sparkles} label="Visualize" onClick={() => { document.getElementById("chapter-art")?.scrollIntoView({ behavior: "smooth" }); setSelected([]); }} />}
              <ActionBtn icon={Search} label="Related" onClick={() => setSheet("related")} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={sheet === "note"} onClose={() => setSheet(null)} title={`Note on ${selLabel}`}>
        <blockquote className="mb-4 max-h-32 overflow-y-auto border-l-2 border-accent pl-4 font-serif italic text-muted">{selText}</blockquote>
        <form onSubmit={(e) => {
          e.preventDefault();
          if (!noteDraft.trim()) return;
          actions.saveNote(verseKey(p.bookId, p.chapter, sel[0]), noteDraft.trim());
          toast("Note saved");
          setSheet(null);
          setSelected([]);
        }}>
          <textarea autoFocus value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} rows={6} placeholder="What is God showing you here?" className="w-full rounded-2xl border border-line bg-transparent p-4 font-serif text-lg text-ink placeholder:text-faint focus:border-ink/40 focus:outline-none" />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setSheet(null)} className="rounded-full px-5 py-2.5 text-sm text-muted hover:text-ink">Cancel</button>
            <button type="submit" className="rounded-full bg-ink px-5 py-2.5 text-sm text-bg disabled:opacity-40" disabled={!noteDraft.trim()}>Save note</button>
          </div>
        </form>
      </Sheet>

      <Sheet open={sheet === "collection"} onClose={() => setSheet(null)} title="Add to collection">
        <CollectionPicker refs={contiguous ? [selRef] : sel.map((n) => `${p.bookId}.${p.chapter}.${n}`)} onDone={() => { setSheet(null); setSelected([]); }} />
      </Sheet>

      <Sheet open={sheet === "related"} onClose={() => setSheet(null)} title="Related passages">
        <RelatedPanel {...p} sel={sel} selText={selText} />
      </Sheet>
    </div>
  );
}

function ActionBtn({ icon: Icon, label, onClick, href }: { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; label: string; onClick?: () => void; href?: string }) {
  const cls = "flex min-w-[3.3rem] flex-col items-center gap-1 rounded-2xl px-2 py-1.5 text-[0.7rem] text-muted transition hover:bg-ink/5 hover:text-ink";
  const inner = (<><Icon className="h-[18px] w-[18px]" strokeWidth={1.5} />{label}</>);
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

const STOP = new Set("the and of to in that he him his for unto with they them their shall was is be it not all which a an i my me thou thee thy ye you your have hath from but by as are were this upon so said when then there what who also out one into will even before up our us we".split(" "));

function RelatedPanel({ sel, selText, topicsByVerse, relatedChapters, hasGuide }: Props & { sel: number[]; selText: string }) {
  const topics = Array.from(new Map(sel.flatMap((n) => topicsByVerse[n] ?? []).map((t) => [t.slug, t])).values());
  const words = Array.from(new Set(selText.toLowerCase().replace(/[^a-z\s']/g, " ").split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)))).slice(0, 6);
  return (
    <div className="space-y-6">
      {topics.length > 0 && (
        <div>
          <p className="eyebrow mb-3">Appears in these themes</p>
          <div className="flex flex-wrap gap-2">
            {topics.map((t) => <Link key={t.slug} href={`/explore/themes/${t.slug}`} className="rounded-full border border-line px-3 py-1.5 text-sm text-ink hover:bg-ink/5">{t.name}</Link>)}
          </div>
        </div>
      )}
      {relatedChapters.length > 0 && (
        <div>
          <p className="eyebrow mb-3">{hasGuide ? "Related chapters" : "Nearby chapters"}</p>
          <div className="flex flex-wrap gap-2">
            {relatedChapters.map((c) => <Link key={c.href} href={c.href} className="rounded-full border border-line px-3 py-1.5 text-sm text-ink hover:bg-ink/5">{c.label}</Link>)}
          </div>
        </div>
      )}
      <div>
        <p className="eyebrow mb-3">Search the Bible for words in this passage</p>
        <div className="flex flex-wrap gap-2">
          {words.map((w) => <Link key={w} href={`/search?q=${encodeURIComponent(w)}`} className="rounded-full bg-ink/5 px-3 py-1.5 text-sm text-ink hover:bg-ink/10">{w}</Link>)}
        </div>
      </div>
      <p className="text-xs leading-relaxed text-faint">Related passages come from our curated themes and chapter guides. A full cross-reference library has not been added yet.</p>
    </div>
  );
}
