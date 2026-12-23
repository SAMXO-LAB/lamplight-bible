"use client";

import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Languages, Maximize, Mic, MicOff, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { CartoonScene } from "@/components/story/cartoon/CartoonScene";
import { FILM_LANGUAGES, IRV_CREDIT, languageOf, loadChapter } from "./languages";
import { actions, useLibrary } from "@/lib/library/store";
import { Narrator } from "./narrator";
import { deviceVoices, neuralSupported, VOICE_CREDIT } from "./voice";
import { FilmScore } from "./score";
import { camAt, camCss, frameShot, planShots, type Cam, type Framing, type Shot } from "./shots";
import { INDIC_READ_RATE, SECTION_FADE, beatAt, buildTimeline, clock, type Beat, type FilmSection, type FilmVerse } from "./timing";

export type { FilmSection, FilmVerse } from "./timing";

/** A finished video file for this chapter (for example one made with an AI video tool). It replaces the drawn film. */

interface Props {
  /** USFM book id and chapter, to load the chapter in other languages. */
  bookId: string;
  chapter: number;
  sections: FilmSection[];
  /** Every verse of the chapter; the film tells them all. */
  verses: FilmVerse[];
  /** "Genesis 1" */
  label: string;
  /** "The History of Creation", when the chapter has a guide. */
  title?: string;
  next?: { href: string; label: string } | null;
}

type Register = (k: number, part: keyof LayerRefs, el: HTMLDivElement | null) => void;
type LayerRefs = { wrap?: HTMLDivElement; back?: HTMLDivElement; front?: HTMLDivElement };

const GOLD = "bg-[linear-gradient(180deg,#f6dc9a,#d6a64e_60%,#b5822f)] bg-clip-text text-transparent";
const SOUND_KEY = "bc-film-sound";
const VOICE_KEY = "bc-film-voice";
const LANG_KEY = "bc-film-lang";
const SPEED_KEY = "bc-film-speed";
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const speedLabel = (s: number) => `${s}×`;
function savedSpeed() {
  const v = Number(typeof window === "undefined" ? 1 : localStorage.getItem(SPEED_KEY));
  return SPEEDS.includes(v) ? v : 1;
}
/** Shown first on the poster; the rest are a tap away. */
const QUICK_LANGUAGES = ["en", "te", "hi", "ml"];
const range = (v: string) => v.replace("-", "–");
const css = (d: string) => ({ "--d": d }) as React.CSSProperties;

const setOpacity = (el: HTMLElement, v: number) => { el.style.opacity = String(v); };
const setVisible = (el: HTMLElement, on: boolean) => { el.style.visibility = on ? "visible" : "hidden"; };
/** The far layer moves less than the near one. */
const FAR = 0.82;
/** Seconds before a part starts that its pictures are made ready, so it never opens on an empty frame. */
const READY = 1.2;

/** What each layer is drawn with now, and the walkers in it. */
interface Drawn { key: string; framing: Framing; walkers: { el: SVGGElement; dir: 1 | -1 }[] }

/** Draw a layer for a shot. Does nothing while the shot and the frame size stay the same. */
function drawFor(drawn: WeakMap<HTMLElement, Drawn>, el: HTMLElement, key: string, shot: Shot, w: number, h: number, depth: number) {
  const had = drawn.get(el);
  if (had?.key === key) return had;
  const framing = frameShot(shot, w, h, depth);
  el.style.width = `${framing.width}px`;
  el.style.height = `${framing.height}px`;
  el.firstElementChild?.setAttribute("viewBox", framing.viewBox);
  const walkers = had?.walkers ?? [...el.querySelectorAll<SVGGElement>(".c-travel")].map((g) => ({ el: g, dir: g.classList.contains("c-travel-l") ? (-1 as const) : (1 as const) }));
  const now = { key, framing, walkers };
  drawn.set(el, now);
  return now;
}

/** Point the camera at one part of the film. `into` is the seconds since the part started. */
function aim(l: LayerRefs | undefined, drawn: WeakMap<HTMLElement, Drawn>, id: number, shot: Shot, cam: Cam, w: number, h: number, into: number, soften: boolean) {
  const key = `${id} ${w} ${h}`;
  if (l?.back) {
    const { framing } = drawFor(drawn, l.back, key, shot, w, h, FAR);
    l.back.style.transform = camCss(cam, w, h, framing, FAR);
    // soften the background on close-ups, except on small screens
    l.back.style.filter = soften && shot.kind === "close" && w >= 640 && h >= 480 ? `blur(${(2.5 * framing.k).toFixed(1)}px)` : "";
  }
  if (l?.front) {
    const { framing, walkers } = drawFor(drawn, l.front, key, shot, w, h, 1);
    l.front.style.transform = camCss(cam, w, h, framing, 1);
    // walkers really cross the ground
    const walked = Math.min(240, Math.max(0, into) * 6);
    for (const g of walkers) g.el.style.transform = `translateX(${(walked * g.dir).toFixed(1)}px)`;
  }
}

/** Split a long verse into subtitle lines of a comfortable length, keeping where each starts. */
function subtitleLines(text: string) {
  // sentence ends in English, Indian scripts (danda ।) and Urdu (۔)
  const parts = text.split(/(?<=[;:.?!।॥۔؟])\s+/);
  const out: { text: string; at: number }[] = [];
  let at = 0;
  for (const part of parts) {
    const pieces = part.length > 150 ? part.split(/(?<=,)\s+/) : [part];
    for (const p of pieces) {
      const last = out[out.length - 1];
      if (last && last.text.length + p.length < 110) last.text += ` ${p}`;
      else out.push({ text: p, at });
      at += p.length + 1;
    }
  }
  return out.length ? out : [{ text, at: 0 }];
}

/**
 * The chapter film: the whole chapter told as a short anime-style episode. A title card, then each
 * storyboard section opens with a line explaining what happens and goes on to every verse in it, read
 * aloud with subtitles, each verse cut into camera shots (establishing wides, close-ups on whoever
 * speaks, low angles and focus lines on dramatic lines). Characters blink and walkers cross the
 * ground; near and far layers move at different speeds for depth. It ends on the Bible Comet card
 * leading to the next chapter. Everything is drawn live from the storyboard, so every chapter has one.
 */
export function ChapterFilm(props: Props) {
  return <DrawnFilm {...props} />;
}

function DrawnFilm({ bookId, chapter, sections, verses, label, title, next }: Props) {
  const reduce = useReducedMotion();
  const n = sections.length;
  const [lang, setLang] = useState("en");
  const [localVerses, setLocalVerses] = useState<FilmVerse[] | null>(null);
  const [langBusy, setLangBusy] = useState(false);
  const [langMenu, setLangMenu] = useState(false);
  const [langNote, setLangNote] = useState("");
  /** Download of the on-device voice for the chosen language: 0..1 while it comes in. */
  const [voiceGet, setVoiceGet] = useState<{ lang: string; p: number | "ready" | "failed" } | null>(null);
  const L = languageOf(lang);
  const english = lang === "en" || !localVerses;
  const activeVerses = english ? verses : localVerses;
  const hints = useMemo(() => new Map(verses.map((v) => [v.n, v.text])), [verses]);
  const { beats, total, sectionStarts } = useMemo(() => buildTimeline(sections, activeVerses, !english, english ? undefined : INDIC_READ_RATE), [sections, activeVerses, english]);
  const plans = useMemo(() => planShots(beats, sections, english ? undefined : hints), [beats, sections, english, hints]);
  const lines = useMemo(() => beats.map((b) => (b.kind === "verse" && b.text ? subtitleLines(b.text) : null)), [beats]);

  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [beatIdx, setBeatIdx] = useState(0);
  const [line, setLine] = useState(0);
  const [muted, setMuted] = useState(false);
  const [voice, setVoice] = useState(true);
  const [full, setFull] = useState(false);
  const [theater, setTheater] = useState(false);
  const [idle, setIdle] = useState(false);
  const [speed, setSpeedState] = useState(1);
  const [speedMenu, setSpeedMenu] = useState(false);
  const speedRef = useRef(1);

  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const size = useRef({ w: 1024, h: 576 });
  const t = useRef(0);
  const playingRef = useRef(false);
  const voiceRef = useRef(true);
  const beatRef = useRef(-1);
  const lineRef = useRef(0);
  const cut = useRef({ key: -1, at: 0 });
  const layers = useRef(new Map<number, LayerRefs>());
  const drawn = useRef(new WeakMap<HTMLElement, Drawn>());
  const focus = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const score = useRef<FilmScore | null>(null);
  const narrator = useRef<Narrator | null>(null);
  const speech = useRef({ beat: -1, done: true, char: -1 });
  const speechLang = useRef("en");
  const speechCode = useRef("en");
  const wantLang = useRef("en");
  const playRef = useRef<() => void>(() => {});
  const idleTimer = useRef<number | undefined>(undefined);

  const register = useCallback<Register>((k, part, el) => {
    const entry = layers.current.get(k) ?? {};
    if (el) entry[part] = el; else delete entry[part];
    if (entry.wrap || entry.back || entry.front) layers.current.set(k, entry); else layers.current.delete(k);
  }, []);

  /** Start reading the beat aloud (the clock waits at the end of the beat until the voice finishes). */
  const narrate = useCallback((b: Beat) => {
    if (!voiceRef.current || !playingRef.current || !Narrator.canSpeak()) { speech.current = { beat: b.i, done: true, char: -1 }; return; }
    narrator.current ??= new Narrator();
    narrator.current.setLang(speechLang.current, speechCode.current);
    narrator.current.setRate(speedRef.current);
    const inEnglish = speechLang.current === "en";
    // in another language only the verses are read: the titles and part explanations are written in English
    const text = b.kind === "verse" ? b.text ?? "" : !inEnglish ? "" : b.kind === "title" ? `${label}.${title ? ` ${title}.` : ""}` : b.kind === "caption" ? b.text ?? "" : "";
    if (!text) { speech.current = { beat: b.i, done: true, char: -1 }; return; }
    speech.current = { beat: b.i, done: false, char: -1 };
    narrator.current.say(
      text,
      () => { if (speech.current.beat === b.i) speech.current.done = true; },
      (c) => { if (speech.current.beat === b.i) speech.current.char = c; },
    );
    // get the next verse ready while this one is read
    const upcoming = beats.slice(b.i + 1, b.i + 4).find((x) => x.kind === "verse" && x.text);
    if (upcoming?.text) narrator.current.prefetch(upcoming.text);
  }, [label, title, beats]);

  /** Paint the frame for the current time. Runs every animation frame without a React render. */
  const apply = useCallback(() => {
    const now = t.current;
    const { w, h } = size.current;
    const b = beatAt(beats, now);
    if (b.i !== beatRef.current) {
      beatRef.current = b.i;
      setBeatIdx(b.i);
      score.current?.setShot(b.sec + 1);
      if (playingRef.current) narrate(b);
    }
    const local = (now - b.start) / b.dur;
    const plan = plans[b.i];
    let si = 0;
    for (let k = 0; k < plan.length; k++) if (plan[k].at <= local) si = k;
    const shot: Shot = plan[si];
    const shotEnd = plan[si + 1]?.at ?? 1;
    const key = b.i * 8 + si;
    if (key !== cut.current.key) cut.current = { key, at: now };
    const since = now - cut.current.at;

    if (b.kind === "caption" || b.kind === "verse") {
      const cam = reduce ? { ...shot.to } : camAt(shot, (local - shot.at) / (shotEnd - shot.at));
      const shake = reduce ? 0 : (shot.shake ?? 0) * Math.max(0.25, 1 - since / 0.9);
      if (shake) { cam.x += Math.sin(now * 61) * shake; cam.y += Math.cos(now * 53) * shake; }
      aim(layers.current.get(b.sec), drawn.current, key, shot, cam, w, h, now - sectionStarts[b.sec], !reduce);
    }
    // the next part is drawn just before it opens
    const nextAt = sectionStarts[b.sec + 1];
    const nextReady = nextAt !== undefined && nextAt - now < READY;
    if (nextReady) {
      const first = beatAt(beats, nextAt + 0.001);
      const opening = plans[first.i][0];
      if (opening.kind !== "card") aim(layers.current.get(b.sec + 1), drawn.current, first.i * 8, opening, reduce ? opening.to : opening.from, w, h, 0, !reduce);
    }
    // each part fades in over the one before; parts that cannot be seen are not drawn at all
    for (const [k, l] of layers.current) {
      if (!l.wrap) continue;
      setOpacity(l.wrap, k < 0 ? 1 : Math.min(1, Math.max(0, (now - sectionStarts[k]) / SECTION_FADE)));
      const covered = k < b.sec && now - sectionStarts[b.sec] > SECTION_FADE;
      setVisible(l.wrap, k === b.sec || (k < b.sec && !covered) || (k === b.sec + 1 && nextReady));
    }
    if (focus.current) focus.current.style.opacity = shot.burst && !reduce ? String(Math.max(0, 1 - since / 0.6) * 0.85) : "0";
    if (flash.current) flash.current.style.opacity = shot.flash && !reduce ? String(Math.max(0, 1 - since / 0.28) * 0.85) : "0";

    // subtitle line: follow the voice when it reports its place, otherwise the clock
    const ls = lines[b.i];
    let li = 0;
    if (ls) {
      const c = speech.current.beat === b.i && speech.current.char >= 0 ? speech.current.char : Math.floor(Math.min(1, local) * (b.text?.length ?? 0));
      for (let k = 0; k < ls.length; k++) if (ls[k].at <= c) li = k;
    }
    if (li !== lineRef.current) { lineRef.current = li; setLine(li); }

    if (fill.current) fill.current.style.transform = `translateX(${((now / total - 1) * 100).toFixed(2)}%)`;
    const text = `${clock(now)} / ${clock(total)}`;
    if (time.current && time.current.textContent !== text) time.current.textContent = text;
    const secs = String(Math.round(now));
    if (track.current && track.current.getAttribute("aria-valuenow") !== secs) track.current.setAttribute("aria-valuenow", secs);
  }, [beats, plans, lines, sectionStarts, total, narrate, reduce]);

  // measure the frame, so the camera can frame exactly
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => { size.current = { w: e.contentRect.width, h: e.contentRect.height }; apply(); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [apply]);

  // paint newly mounted layers straight away
  useEffect(() => { apply(); }, [apply, beatIdx, started]);

  // the clock
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000) * speedRef.current;
      last = now;
      let nextT = t.current + dt;
      // wait for the narrator to finish the line before cutting to the next one
      const b = beatAt(beats, t.current);
      const end = b.start + b.dur - 0.02;
      if (voiceRef.current && speech.current.beat === b.i && !speech.current.done && nextT >= end) nextT = Math.max(t.current, end);
      t.current = Math.min(total, nextT);
      apply();
      if (t.current >= total) { playingRef.current = false; setPlaying(false); score.current?.pause(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total, apply, beats]);

  const play = useCallback(() => {
    if (t.current >= total - 0.05) t.current = 0;
    if (!score.current) {
      const off = localStorage.getItem(SOUND_KEY) === "off";
      const noVoice = localStorage.getItem(VOICE_KEY) === "off" || !Narrator.canSpeak();
      setMuted(off);
      setVoice(!noVoice);
      voiceRef.current = !noVoice;
      score.current = new FilmScore(off);
    }
    // the on-device voice needs its sound output made during this tap
    if (neuralSupported() && speechCode.current !== "en") deviceVoices().prime();
    // with the narrator on, pick up from the start of the line
    if (voiceRef.current) t.current = beatAt(beats, t.current).start;
    score.current.duck(voiceRef.current);
    playingRef.current = true;
    setStarted(true);
    setPlaying(true);
    beatRef.current = -1; // re-enter the beat, which starts the narrator
    score.current.play(Math.max(0, beatAt(beats, t.current).sec + 1));
    apply();
  }, [total, beats, apply]);

  const pause = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    narrator.current?.stop();
    speech.current.done = true;
    score.current?.pause();
  }, []);

  const seek = useCallback((to: number, andPlay = false) => {
    narrator.current?.stop();
    speech.current = { beat: -1, done: true, char: -1 };
    t.current = Math.min(total, Math.max(0, to));
    beatRef.current = -1;
    setStarted(true);
    if (andPlay || playingRef.current) play(); else apply();
  }, [total, apply, play]);

  const toggleSound = useCallback(() => {
    setMuted((m) => {
      const nm = !m;
      localStorage.setItem(SOUND_KEY, nm ? "off" : "on");
      score.current?.setMuted(nm);
      return nm;
    });
  }, []);

  /** Playback speed: the pictures, the narrator and the subtitles all keep pace. */
  const setSpeed = useCallback((v: number) => {
    speedRef.current = v;
    setSpeedState(v);
    setSpeedMenu(false);
    localStorage.setItem(SPEED_KEY, String(v));
    narrator.current?.setRate(v);
    // the browser's own voice takes a new speed from the next line: restart the line being read
    if (playingRef.current && voiceRef.current && !speech.current.done && speechCode.current === "en") {
      narrator.current?.stop();
      beatRef.current = -1;
      t.current = beatAt(beats, t.current).start;
      apply();
    }
  }, [beats, apply]);

  const toggleVoice = useCallback(() => {
    const on = !voiceRef.current;
    voiceRef.current = on;
    setVoice(on);
    localStorage.setItem(VOICE_KEY, on ? "on" : "off");
    score.current?.duck(on);
    if (!on) { narrator.current?.stop(); speech.current.done = true; }
    else if (playingRef.current) { beatRef.current = -1; t.current = beatAt(beats, t.current).start; apply(); }
  }, [beats, apply]);

  /** Switch the film's language, keeping the viewer in the same part of the chapter. */
  const chooseLanguage = useCallback(async (code: string, byViewer = true) => {
    setLangMenu(false);
    wantLang.current = code;
    // one language for the site: reading the chapter and watching it
    if (byViewer) actions.setReader({ language: code });
    const wasPlaying = playingRef.current;
    if (wasPlaying) pause();
    const sec = Math.max(0, Math.min(n - 1, beatAt(beats, t.current).sec));
    const startedAlready = t.current > 0;
    localStorage.setItem(LANG_KEY, code);
    const lg = languageOf(code);
    let vs: FilmVerse[] | null = null;
    if (code !== "en") {
      setLangBusy(true);
      try { vs = await loadChapter(code, bookId, chapter); } catch { vs = null; }
      setLangBusy(false);
      if (wantLang.current !== code) return;
      if (!vs?.length) { setLangNote(`${lg.english} isn't available for this chapter yet.`); return; }
    }
    speechLang.current = lg.speech;
    speechCode.current = code;
    narrator.current?.setLang(lg.speech, code);
    setLangNote("");
    if (code !== "en") {
      // Use the device's own voice for the language if it has one; otherwise fetch ours.
      void Narrator.hasRealVoice(lg.speech).then((real) => {
        if (speechCode.current !== code) return;
        narrator.current?.setLang(lg.speech, code);
        if (real) return;
        if (!neuralSupported()) { setLangNote(`This browser can't read ${lg.english} aloud, so the film shows ${lg.english} subtitles.`); return; }
        if (!deviceVoices().isReady(code)) setVoiceGet({ lang: code, p: 0 });
        void deviceVoices().load(code);
      });
    }
    // land at the start of the same part in the new timeline
    const next = buildTimeline(sections, vs ?? verses, code !== "en", code !== "en" ? INDIC_READ_RATE : undefined);
    t.current = startedAlready ? next.sectionStarts[sec] : 0;
    beatRef.current = -1;
    cut.current.key = -1;
    setLocalVerses(vs);
    setLang(code);
    if (wasPlaying) window.setTimeout(() => playRef.current(), 60);
  }, [pause, n, beats, bookId, chapter, sections, verses]);

  const toggleFull = useCallback(() => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) { void document.exitFullscreen(); return; }
    if (theater) { setTheater(false); return; }
    if (el.requestFullscreen) el.requestFullscreen().catch(() => setTheater(true));
    else setTheater(true); // iPhone Safari cannot put an element full screen
  }, [theater]);

  // The page behind stays still while the film fills the screen.
  useEffect(() => {
    if (!theater) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { html.style.overflow = before; };
  }, [theater]);

  const wake = useCallback(() => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), 2600);
  }, []);

  const jumpBeat = useCallback((dir: 1 | -1) => {
    const b = beatAt(beats, t.current);
    const target = dir > 0 ? beats[Math.min(beats.length - 1, b.i + 1)] : t.current - b.start > 1.5 ? b : beats[Math.max(0, b.i - 1)];
    seek(target.start + 0.01);
  }, [beats, seek]);

  useEffect(() => { playRef.current = play; }, [play]);

  // The speed chosen last time.
  useEffect(() => {
    const v = savedSpeed();
    if (v === 1) return;
    speedRef.current = v;
    const id = window.setTimeout(() => setSpeedState(v), 0);
    return () => window.clearTimeout(id);
  }, []);

  // Progress of the narrator voice download.
  useEffect(() => deviceVoices().onStatus((lg, p) => setVoiceGet((v) => (v && v.lang !== lg ? v : { lang: lg, p }))), []);

  // Follow the reader's language (chosen here, above the chapter text, or last time).
  const readerLang = useLibrary((st) => st.reader.language);
  useEffect(() => {
    const want = readerLang ?? localStorage.getItem(LANG_KEY) ?? "en";
    if (want === wantLang.current || !FILM_LANGUAGES.some((l) => l.code === want)) return;
    const id = window.setTimeout(() => void chooseLanguage(want, false), 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readerLang]);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onFs);
    let id: number | undefined;
    // Arriving from "Watch the next chapter" carries straight on.
    if (window.location.hash === "#chapter-film") id = window.setTimeout(() => { root.current?.scrollIntoView({ block: "center" }); play(); }, 350);
    return () => { window.clearTimeout(id); document.removeEventListener("fullscreenchange", onFs); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause when scrolled away; stop music and voice when leaving the page.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting && playingRef.current) pause(); }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [pause]);
  useEffect(() => () => { score.current?.stop(); narrator.current?.stop(); window.clearTimeout(idleTimer.current); }, []);

  const beat = beats[beatIdx] ?? beats[0];
  const big = full || theater;
  const ended = started && !playing && beat.kind === "end";
  const sec = beat.sec;
  const mounted = started ? [sec - 1, sec, sec + 1].filter((k) => k >= -1 && k <= n) : [];
  const showControls = !playing || !idle;
  const ls = lines[beat.i];
  const downloading = !english && voiceGet?.lang === lang && typeof voiceGet.p === "number";
  const ownVoice = !english && voiceGet?.lang === lang && voiceGet.p === "ready";

  return (
    <div
      ref={root}
      className={`group/film ${theater ? "fixed inset-0 z-[100] bg-black" : "relative"}`}
      role="region"
      aria-label={`${label} film`}
      tabIndex={0}
      onPointerMove={wake}
      onKeyDown={(e) => {
        const k = e.key.toLowerCase();
        if (k === " " || k === "k") { e.preventDefault(); if (playing) pause(); else play(); }
        else if (k === "arrowright") { e.preventDefault(); jumpBeat(1); }
        else if (k === "arrowleft") { e.preventDefault(); jumpBeat(-1); }
        else if (k === "m") toggleSound();
        else if (k === "n") toggleVoice();
        else if (k === "f") toggleFull();
        else if (e.key === ">" || e.key === "<") {
          const i = SPEEDS.indexOf(speedRef.current) + (e.key === ">" ? 1 : -1);
          if (i >= 0 && i < SPEEDS.length) setSpeed(SPEEDS[i]);
        }
        else if (k === "escape" && theater) setTheater(false);
        wake();
      }}
    >
      <div
        ref={frame}
        className={`@container relative w-full overflow-hidden bg-[#07060a] text-[#fbf3e2] ${
          big ? "h-full" : "aspect-[4/5] rounded-[28px] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)] sm:aspect-video"
        } ${playing ? "" : "cf-paused"} ${playing && idle ? "cursor-none" : ""}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button,a,[data-controls]")) return;
          if (playing && idle) { wake(); return; } // a tap with the controls hidden only brings them back
          if (playing) pause(); else play();
        }}
      >
        {/* Before it starts: the opening scene as a poster. */}
        {!started && (
          <div className="absolute inset-0">
            <CartoonScene scene={sections[0].scene} seed={sections[0].seed} still className="h-full w-full" title={`${label}: ${sections[0].caption}`} />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(7,6,10,0.25),rgba(7,6,10,0.82))]" />
            <div className="absolute inset-x-0 top-[11%] px-6 text-center">
              <p className="text-[clamp(0.6rem,1.5cqw,0.85rem)] font-semibold uppercase tracking-[0.34em] text-[#e9d29a]">Bible Comet · Chapter film</p>
              <p className="display mt-3 text-[clamp(2.1rem,8cqw,5.5rem)] uppercase leading-none tracking-[0.14em] drop-shadow-[0_2px_18px_rgba(0,0,0,0.6)]">{label}</p>
              {title && <p className="mt-3 font-display text-[clamp(1.05rem,2.8cqw,1.9rem)] italic text-[#f1e6cf]/90">{title}</p>}
            </div>
          </div>
        )}

        {mounted.map((k) =>
          k < 0 ? (
            <CardLayer key="title" k={k} register={register}><TitleCard label={label} title={title} /></CardLayer>
          ) : k === n ? (
            <CardLayer key="end" k={k} register={register}><EndCard next={next} onReplay={() => seek(0, true)} /></CardLayer>
          ) : (
            <SectionLayer key={k} k={k} scene={sections[k].scene} seed={sections[k].seed} caption={sections[k].caption} register={register} />
          ),
        )}

        {/* anime finish: focus lines and a flash on dramatic cuts, film grain throughout */}
        <div ref={focus} aria-hidden className="pointer-events-none absolute inset-0 opacity-0"><FocusLines /></div>
        <div ref={flash} aria-hidden className="pointer-events-none absolute inset-0 bg-white opacity-0" />
        <div aria-hidden className="film-grain pointer-events-none absolute inset-0" />

        {started && (beat.kind === "caption" || beat.kind === "verse") && (
          <>
            <p className="cf-sub pointer-events-none absolute left-[4cqw] top-[3.4cqw] max-w-[60%] text-[clamp(0.6rem,1.4cqw,0.9rem)] font-semibold uppercase tracking-[0.22em] text-[#f0d48e]">
              {beat.kind === "verse" ? `${label}:${beat.n}` : `${label}:${range(sections[sec].verses)}`}
            </p>
            {beat.kind === "caption" ? (
              /* each part opens like an episode segment: a title that wipes in */
              <div key={`part${sec}`} className="pointer-events-none absolute inset-x-[5cqw] bottom-[clamp(4.2rem,11cqw,7rem)]">
                <p lang={L.code} className={`cf-part cf-sub text-[clamp(0.65rem,1.6cqw,1rem)] font-semibold text-[#f0d48e] ${english ? "uppercase tracking-[0.3em]" : "tracking-[0.04em]"}`}>
                  {english ? `Part ${sec + 1} of ${n}` : `${L.part} ${sec + 1} / ${n} · ${range(sections[sec].verses)}`}
                </p>
                <div className="cf-part mt-[0.6cqw] h-[3px] w-[clamp(3rem,12cqw,8rem)] bg-[linear-gradient(90deg,#f3d48c,transparent)]" style={{ animationDelay: "0.1s" }} />
                <p className={`cf-part cf-sub mt-[1cqw] max-w-[30ch] font-display font-semibold leading-[1.08] ${english ? "text-[clamp(1.4rem,4.4cqw,3.3rem)]" : "text-[clamp(1.05rem,3cqw,2.2rem)] opacity-85"}`} style={{ animationDelay: "0.18s" }} lang="en">
                  {beat.text}
                </p>
              </div>
            ) : (
              ls && (
                <div className="pointer-events-none absolute inset-x-[clamp(1rem,7cqw,6rem)] bottom-[clamp(3.6rem,8.5cqw,5.2rem)] text-center">
                  <p key={`${beat.i}-${line}`} lang={L.code} dir={L.rtl ? "rtl" : undefined} className="cf-in cf-sub mx-auto max-w-[46ch] font-serif text-[clamp(1rem,2.5cqw,1.75rem)] font-medium leading-snug" style={css("0s")}>
                    {ls[Math.min(line, ls.length - 1)].text}
                  </p>
                </div>
              )
            )}
            <Bug />
          </>
        )}

        {/* Big play button when paused. */}
        {!playing && !ended && (
          <button
            type="button"
            onClick={play}
            aria-label={started ? "Resume the film" : `Play the ${label} film`}
            className="absolute left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[linear-gradient(180deg,#f3d48c,#c9963f)] p-[clamp(1rem,3cqw,1.6rem)] text-[#1b140a] shadow-[0_10px_40px_rgba(214,170,80,0.45)] transition hover:scale-105"
            style={{ top: started ? "50%" : "64%" }}
          >
            <Play className="h-[clamp(1.4rem,3.6cqw,2.4rem)] w-[clamp(1.4rem,3.6cqw,2.4rem)] translate-x-[6%] fill-current" />
          </button>
        )}
        {!started && (
          <p className="pointer-events-none absolute inset-x-0 top-[calc(64%+clamp(2.6rem,6cqw,4rem))] px-4 text-center text-[clamp(0.7rem,1.6cqw,0.9rem)] tracking-[0.12em] text-[#f1e6cf]/85">
            {clock(total)} · the whole chapter, {activeVerses.length} verses · narrated, with music
          </p>
        )}
        {!started && (
          <div className="absolute inset-x-0 bottom-[5%] flex flex-wrap items-center justify-center gap-1.5 px-4" aria-label="Film language">
            {QUICK_LANGUAGES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => void chooseLanguage(c)}
                aria-pressed={lang === c}
                className={`rounded-full px-3 py-1 text-[clamp(0.72rem,1.6cqw,0.9rem)] backdrop-blur transition ${lang === c ? "bg-[#f3d48c] font-semibold text-[#1b140a]" : "bg-black/40 text-white hover:bg-black/60"}`}
              >
                {languageOf(c).name}
              </button>
            ))}
            <button type="button" onClick={() => setLangMenu(true)} className="rounded-full bg-black/40 px-3 py-1 text-[clamp(0.72rem,1.6cqw,0.9rem)] text-white backdrop-blur hover:bg-black/60">
              {QUICK_LANGUAGES.includes(lang) ? "More languages" : L.name} ▾
            </button>
          </div>
        )}

        {/* language menu */}
        {langMenu && (
          <div data-controls className="absolute inset-0 z-10 grid place-items-center bg-black/55 p-4 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) setLangMenu(false); }}>
            <div role="dialog" aria-label="Choose the film's language" className="w-full max-w-md rounded-2xl bg-[#14110d]/95 p-4 text-white shadow-2xl ring-1 ring-white/10">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#f0d48e]">Watch in</p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {FILM_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => void chooseLanguage(l.code)}
                    aria-pressed={lang === l.code}
                    className={`rounded-xl px-3 py-2 text-left transition ${lang === l.code ? "bg-[#f3d48c] text-[#1b140a]" : "bg-white/5 hover:bg-white/12"}`}
                  >
                    <span className="block text-base leading-tight" lang={l.code}>{l.name}</span>
                    <span className="block text-[0.68rem] opacity-70">{l.english}</span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[0.68rem] leading-snug text-white/60">Indian languages: {IRV_CREDIT}. The verses are read aloud in the language you pick. If your device has no voice for it, a narrator voice (about 37 MB) is downloaded once.</p>
            </div>
          </div>
        )}
        {langBusy && <p className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">Loading {L.english === "English" ? "" : L.english}…</p>}
        {!langBusy && downloading && (
          <p className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/60 px-3 py-1 text-xs text-white" role="status">
            {Number(voiceGet?.p) >= 0.995 ? `Getting the ${L.english} narrator ready…` : `Downloading the ${L.english} narrator… ${Math.round(Number(voiceGet?.p) * 100)}%`}
          </p>
        )}

        {/* Controls. */}
        <div
          data-controls
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 pt-10 transition-opacity duration-300 sm:px-5 sm:pb-3.5 ${
            started && showControls ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <div
            ref={track}
            className="relative h-4 cursor-pointer"
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(total)}
            aria-valuenow={0}
            tabIndex={-1}
            onPointerDown={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              seek(((e.clientX - r.left) / r.width) * total);
            }}
          >
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
              <div ref={fill} className="h-full rounded-full bg-[#e9c879] will-change-transform" style={{ transform: "translateX(-100%)" }} />
            </div>
            {sectionStarts.map((s, i) => (
              <span key={i} aria-hidden className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-black/50" style={{ left: `${(s / total) * 100}%` }} />
            ))}
          </div>
          <div className="mt-1 flex items-center gap-0.5 text-white sm:gap-2">
            <CtlButton label={playing ? "Pause" : "Play"} onClick={playing ? pause : play}>
              {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            </CtlButton>
            <CtlButton label={voice ? "Turn the narrator off" : "Turn the narrator on"} onClick={toggleVoice}>
              {voice ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </CtlButton>
            <CtlButton label={muted ? "Turn music on" : "Turn music off"} onClick={toggleSound}>
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </CtlButton>
            <div className="relative">
              <button type="button" onClick={() => setSpeedMenu((m) => !m)} aria-label={`Speed: ${speedLabel(speed)}. Change speed`} aria-expanded={speedMenu} title="Speed"
                className={`flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums hover:bg-white/15 ${speed !== 1 ? "text-[#f3d48c]" : ""}`}>
                {speedLabel(speed)}
              </button>
              {speedMenu && (
                <div role="menu" aria-label="Playback speed" className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 overflow-hidden rounded-xl bg-[#14110d]/95 py-1 shadow-2xl ring-1 ring-white/10">
                  {[...SPEEDS].reverse().map((v) => (
                    <button key={v} type="button" role="menuitemradio" aria-checked={speed === v} onClick={() => setSpeed(v)}
                      className={`block w-full px-4 py-1.5 text-left text-xs tabular-nums hover:bg-white/10 ${speed === v ? "font-semibold text-[#f3d48c]" : "text-white"}`}>
                      {v === 1 ? "Normal" : speedLabel(v)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button type="button" onClick={() => setLangMenu(true)} aria-label={`Language: ${L.english}. Change language`} title="Language" className="flex h-9 items-center gap-1 rounded-full px-2 text-xs font-semibold hover:bg-white/15">
              <Languages className="h-4 w-4" /> <span lang={L.code}>{L.code === "en" ? "EN" : L.name}</span>
            </button>
            <span ref={time} className="ml-1 font-sans text-xs tabular-nums text-white/85">0:00 / {clock(total)}</span>
            <span className="ml-auto hidden truncate text-xs text-white/70 sm:block">
              {sec < 0 ? label : sec >= n ? "Bible Comet" : `Part ${sec + 1} of ${n} · ${sections[sec].caption}`}
            </span>
            <CtlButton label={big ? "Exit full screen" : "Full screen"} onClick={toggleFull} className="ml-auto sm:ml-2">
              {big ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </CtlButton>
          </div>
        </div>
      </div>

      {/* Parts strip: jump to any part of the chapter. */}
      {!big && (
        <ol className={`mt-4 grid gap-2 sm:gap-3 ${n > 4 ? "grid-cols-5" : "grid-cols-4"}`}>
          {sections.map((s, k) => {
            const active = started && sec === k;
            return (
              <li key={k}>
                <button
                  type="button"
                  onClick={() => seek(sectionStarts[k] + 0.01, true)}
                  aria-label={`Play part ${k + 1}: ${s.caption}`}
                  aria-current={active ? "step" : undefined}
                  className={`relative block aspect-video w-full overflow-hidden rounded-xl ring-offset-2 ring-offset-bg transition ${active ? "ring-2 ring-accent" : "opacity-75 hover:opacity-100"}`}
                >
                  <CartoonScene scene={s.scene} seed={s.seed} still className="h-full w-full" />
                  <span className="absolute bottom-1 left-1.5 rounded bg-black/55 px-1.5 text-[0.6rem] font-medium text-white">{range(s.verses)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {(langNote || !english) && (
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {langNote && <span className="block text-ink/80">{langNote}</span>}
          {downloading && (
            <span className="block text-ink/80">
              {Number(voiceGet?.p) >= 0.995 ? `Getting the ${L.english} narrator voice ready.` : `Downloading the ${L.english} narrator voice (${Math.round(Number(voiceGet?.p) * 100)}% of about ${deviceVoices().size} MB).`} Subtitles show meanwhile; the voice is kept on this device for next time.
            </span>
          )}
          {!english && voiceGet?.lang === lang && voiceGet.p === "failed" && <span className="block text-ink/80">The {L.english} narrator voice couldn&apos;t be downloaded, so the film shows {L.english} subtitles.</span>}
          {!english && <span className="block">{L.english} text: {IRV_CREDIT}. Part titles are in English.{ownVoice ? ` ${VOICE_CREDIT}.` : ""}</span>}
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {started && beat.kind === "caption" ? `Part ${sec + 1} of ${n}: ${beat.text}` : ""}
      </p>
    </div>
  );
}

/** One part of the film: its scene drawn in two layers (far and near) that the camera moves separately. Never re-renders while playing. */
const SectionLayer = memo(function SectionLayer({ k, scene, seed, caption, register }: { k: number; scene: string; seed: number; caption: string; register: Register }) {
  return (
    <div ref={(el) => register(k, "wrap", el)} className="absolute inset-0" style={{ opacity: 0 }}>
      <div ref={(el) => register(k, "back", el)} className="absolute inset-0 origin-top-left will-change-transform">
        <CartoonScene layer="back" scene={scene} seed={seed} className="h-full w-full overflow-hidden" />
      </div>
      <div ref={(el) => register(k, "front", el)} className="absolute inset-0 origin-top-left will-change-transform">
        <CartoonScene layer="front" scene={scene} seed={seed} className="h-full w-full overflow-hidden" title={caption} />
      </div>
    </div>
  );
});

const CardLayer = memo(function CardLayer({ k, register, children }: { k: number; register: Register; children: React.ReactNode }) {
  return <div ref={(el) => register(k, "wrap", el)} className="absolute inset-0" style={{ opacity: k < 0 ? 1 : 0 }}>{children}</div>;
});

/** Radial speed lines, as anime uses to punch a moment. */
const FocusLines = memo(function FocusLines() {
  const rays = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2 + ((i * 7919) % 13) / 40;
    const inner = 0.34 + (((i * 104729) % 17) / 17) * 0.16;
    const wdt = 0.006 + ((i * 31) % 7) / 700;
    const p = (r: number, da: number) => `${(50 + Math.cos(a + da) * r * 100).toFixed(2)} ${(50 + Math.sin(a + da) * r * 56).toFixed(2)}`;
    return `M${p(1.2, -wdt)} L${p(inner, 0)} L${p(1.2, wdt)} Z`;
  }).join(" ");
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="cf-focus h-full w-full">
      <path d={rays} fill="#fff" opacity={0.75} />
    </svg>
  );
});

function CtlButton({ label, onClick, children, className = "" }: { label: string; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={`grid h-9 w-9 place-items-center rounded-full hover:bg-white/15 ${className}`}>
      {children}
    </button>
  );
}

/** Small gold mark in the corner of every shot, as on the promotional films. */
function Bug() {
  return (
    <div aria-hidden className="pointer-events-none absolute right-[3.5cqw] top-[3cqw] w-[clamp(3rem,8.5cqw,5.5rem)] text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/last-supper-sm.webp" alt="" className="mx-auto w-full" draggable={false} />
      <p className="font-display text-[clamp(0.55rem,1.4cqw,0.9rem)] font-semibold leading-none">
        Bible <span className={`italic ${GOLD}`}>Comet</span>
      </p>
    </div>
  );
}

function TitleCard({ label, title }: { label: string; title?: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_50%_42%,#1c160c_0%,#0b0a0b_62%)] px-6 text-center">
      <div aria-hidden className="cf-in absolute inset-0 opacity-25" style={css("0.5s")}><FocusLines /></div>
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/last-supper.webp" alt="" draggable={false} className="cf-in mx-auto w-[clamp(9rem,34cqw,22rem)]" style={css("0.15s")} />
        <p className="cf-in display mt-[2cqw] text-[clamp(2.2rem,9cqw,6.4rem)] uppercase leading-none tracking-[0.12em]" style={css("0.6s")}>
          {label}
        </p>
        {title && (
          <p className="cf-in mt-[1.6cqw] font-display text-[clamp(0.95rem,2.6cqw,1.9rem)] uppercase tracking-[0.22em] text-[#e9dfcc]/90" style={css("1.1s")}>
            — {title} —
          </p>
        )}
      </div>
    </div>
  );
}

function EndCard({ next, onReplay }: { next?: { href: string; label: string } | null; onReplay: () => void }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_50%_42%,#1c160c_0%,#0b0a0b_62%)] px-6 text-center">
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/last-supper.webp" alt="" draggable={false} className="cf-in mx-auto w-[clamp(9rem,36cqw,24rem)]" style={css("0.2s")} />
        <p className="cf-in mt-[1.2cqw] font-display text-[clamp(2.2rem,8cqw,5.6rem)] font-medium leading-none" style={css("0.55s")}>
          Bible <span className={`font-semibold italic ${GOLD}`}>Comet</span>
        </p>
        <p className="cf-in mt-[1.4cqw] font-display text-[clamp(0.95rem,2.6cqw,1.75rem)] italic text-[#e9dfcc]" style={css("0.9s")}>
          Read the whole Bible, chapter by chapter, in pictures.
        </p>
        <div className="cf-in mt-[3cqw] flex flex-wrap items-center justify-center gap-3" style={css("1.3s")}>
          {next && (
            <Link
              href={`${next.href}#chapter-film`}
              className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#f3d48c,#c9963f)] px-[clamp(1.1rem,3.5cqw,2.4rem)] py-[clamp(0.55rem,1.3cqw,0.9rem)] text-[clamp(0.85rem,2.2cqw,1.4rem)] font-semibold text-[#1b140a] shadow-[0_10px_40px_rgba(214,170,80,0.35)] transition hover:brightness-105"
            >
              <Play className="h-[1em] w-[1em] fill-current" /> Watch {next.label}
            </Link>
          )}
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-2 rounded-full border border-[#e9dfcc]/35 px-[clamp(1rem,3cqw,2rem)] py-[clamp(0.5rem,1.2cqw,0.85rem)] text-[clamp(0.8rem,2cqw,1.2rem)] font-medium text-[#f1e6cf] transition hover:bg-white/10"
          >
            <RotateCcw className="h-[1em] w-[1em]" /> Watch again
          </button>
        </div>
        <p className="cf-in mt-[2.4cqw] text-[clamp(0.65rem,1.5cqw,1rem)] font-medium tracking-[0.06em] text-[#bfb6a5]" style={css("1.7s")}>
          biblecomet.com · Free on the web · Install the app on Android and iPhone
        </p>
      </div>
    </div>
  );
}

