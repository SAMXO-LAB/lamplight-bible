"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Languages, Maximize, Mic, MicOff, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { LanguageCredit } from "@/components/languages/LanguageButton";
import { LanguageList } from "@/components/languages/LanguageList";
import { ENGLISH, findLanguage, loadVerses, type ReadingLanguage } from "@/lib/languages";
import { languageOf } from "./languages";
import { actions, useLibrary } from "@/lib/library/store";
import { Narrator, type NarratorTrouble } from "./narrator";
import { IN_APP } from "@/lib/app/env";
import { canMake, deviceVoices, isKept, neuralSupported, voiceSize, VOICE_CREDIT } from "./voice";
import { FilmScore } from "./score";
import { Film } from "./film";
import { PaintedStill } from "./painted/PaintedStill";
import { isChristmasSeason } from "@/lib/themes";
import { beatAt, buildTimeline, clock, readRate, type Beat, type FilmSection, type FilmVerse } from "./timing";

export type { FilmSection, FilmVerse } from "./timing";

/** A finished video file for this chapter (for example one made with an AI video tool). It replaces the drawn film. */

export interface ChapterFilmProps {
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
  /** Given in the phone app, where the film opens over the whole screen, plays at once and closes again. */
  onClose?: () => void;
}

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
/** Our own voice for a language, or the language itself where we have none: what the narrator knows it by. */
const voiceOf = (l: ReadingLanguage) => l.voice ?? l.code;
const rateOf = (verses: FilmVerse[]) => readRate(verses.slice(0, 3).map((v) => v.text).join(" "));
/** The page's own lists and boxes, dressed for the dark of the film. */
const DARK = { "--ink": "#ffffff", "--muted": "rgba(255,255,255,0.66)", "--faint": "rgba(255,255,255,0.5)", "--raised": "#14110d", "--bg": "#262019", "--line": "rgba(255,255,255,0.12)", "--accent": "#f3d48c" } as React.CSSProperties;
const css = (d: string) => ({ "--d": d }) as React.CSSProperties;

/** Seconds before a part starts that its scene is made ready, so it never opens late. */
const READY = 1.2;

/** Split a long verse into subtitle lines of a comfortable length, keeping where each starts. */
function subtitleLines(text: string) {
  // Chinese and Japanese say more with each sign, and leave no spaces
  const dense = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Hangul}]/u.test(text);
  // sentence ends in English, Indian scripts (danda ।), Urdu (۔), Ethiopic, Burmese and Chinese
  const parts = text.split(/(?<=[;:.?!।॥۔؟؛።፤။])\s+|(?<=[。；：？！])/);
  const out: { text: string; at: number }[] = [];
  let at = 0;
  for (const part of parts) {
    const pieces = part.length > (dense ? 40 : 150) ? part.split(/(?<=[,،፣၊])\s+|(?<=[，、])/) : [part];
    for (const p of pieces) {
      const last = out[out.length - 1];
      if (last && last.text.length + p.length < (dense ? 34 : 110)) last.text = text.slice(last.at, at + p.length);
      else out.push({ text: p, at });
      at += p.length;
      while (text[at] === " ") at++;
    }
  }
  return out.length ? out : [{ text, at: 0 }];
}

/**
 * The chapter film: the whole chapter told as a painted, moving story in the style of the Bible Comet
 * Christmas film. A comet crosses the night and the title appears, then each storyboard section opens
 * with a line explaining what happens and goes on to every verse in it, read aloud with subtitles.
 * The camera glides between views while people, animals, light and water move (see painted/). It ends
 * on the Bible Comet card leading to the next chapter. Everything is painted live on one canvas from
 * the storyboard, so every chapter has a film.
 */
export function ChapterFilm(props: ChapterFilmProps) {
  return <DrawnFilm {...props} />;
}

function DrawnFilm({ bookId, chapter, sections, verses, label, title, next, onClose }: ChapterFilmProps) {
  const reduce = useReducedMotion();
  const n = sections.length;
  const [L, setL] = useState<ReadingLanguage>(ENGLISH);
  const lang = L.code;
  const [localVerses, setLocalVerses] = useState<FilmVerse[] | null>(null);
  const [langBusy, setLangBusy] = useState(false);
  const [langMenu, setLangMenu] = useState(false);
  const [langNote, setLangNote] = useState("");
  /** Download of the on-device voice for the chosen language: 0..1 while it comes in. */
  const [voiceGet, setVoiceGet] = useState<{ lang: string; p: number | "ready" | "failed" } | null>(null);
  /** A voice that is a large download, waiting for the viewer to say yes. */
  const [ask, setAsk] = useState<string | null>(null);
  /** The on-device voice is still making the words it needs next. */
  const [preparing, setPreparing] = useState(false);
  const english = lang === "en" || !localVerses;
  const activeVerses = english ? verses : localVerses;
  const hints = useMemo(() => new Map(verses.map((v) => [v.n, v.text])), [verses]);
  const { beats, total, sectionStarts } = useMemo(() => buildTimeline(sections, activeVerses, !english, english ? undefined : rateOf(activeVerses)), [sections, activeVerses, english]);
  const lines = useMemo(() => beats.map((b) => (b.kind === "verse" && b.text ? subtitleLines(b.text) : null)), [beats]);

  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [beatIdx, setBeatIdx] = useState(0);
  const [line, setLine] = useState(0);
  const [muted, setMuted] = useState(false);
  const [voice, setVoice] = useState(true);
  const [full, setFull] = useState(false);
  const [theater, setTheater] = useState(Boolean(onClose));
  const [idle, setIdle] = useState(false);
  const [speed, setSpeedState] = useState(1);
  const [speedMenu, setSpeedMenu] = useState(false);
  const speedRef = useRef(1);
  /** The viewer chose Bible Comet's own voice over the browser's. */
  const [ownChosen, setOwnChosen] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const size = useRef({ w: 1024, h: 576 });
  const t = useRef(0);
  const playingRef = useRef(false);
  const voiceRef = useRef(true);
  const beatRef = useRef(-1);
  const lineRef = useRef(0);
  const picture = useRef<HTMLCanvasElement>(null);
  const film = useRef<Film | null>(null);
  /** Runs on while the narrator finishes a line, so the picture never freezes. */
  const life = useRef(0);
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
  const restartRef = useRef<() => void>(() => {});
  const voiceLost = useRef(new Set<string>());
  /** Large downloads the viewer has said yes to. */
  const agreed = useRef(new Set<string>());
  const aheadRef = useRef<() => void>(() => {});
  const troubleRef = useRef<(why: NarratorTrouble) => void>(() => {});
  const idleTimer = useRef<number | undefined>(undefined);

  /** Start reading the beat aloud (the clock waits at the end of the beat until the voice finishes). */
  const narrate = useCallback((b: Beat) => {
    if (!voiceRef.current || !playingRef.current || !Narrator.canSpeak()) { speech.current = { beat: b.i, done: true, char: -1 }; return; }
    if (!narrator.current) {
      narrator.current = new Narrator();
      narrator.current.onTrouble = (why) => troubleRef.current(why);
    }
    narrator.current.setLang(speechLang.current, speechCode.current);
    narrator.current.setRate(speedRef.current);
    const inEnglish = speechLang.current === "en";
    // Get the next lines ready while this one is read or shown.
    const later = beats.slice(b.i + 1, b.i + 8).filter((x) => (x.kind === "verse" || (inEnglish && x.kind === "caption")) && x.text).slice(0, 3);
    aheadRef.current = () => { for (const x of later) narrator.current?.prefetch(x.text!); };
    // in another language only the verses are read: the titles and part explanations are written in English
    const text = b.kind === "verse" ? b.text ?? "" : !inEnglish ? "" : b.kind === "title" ? `${label}.${title ? ` ${title}.` : ""}` : b.kind === "caption" ? b.text ?? "" : "";
    if (!text) { speech.current = { beat: b.i, done: true, char: -1 }; aheadRef.current(); return; }
    speech.current = { beat: b.i, done: false, char: -1 };
    const code = speechCode.current;
    if (narrator.current.needsDownload() && !voiceLost.current.has(code)) {
      // Hold the film on this line until the voice is here, so the story is heard from its start.
      void isKept(code).then((kept) => {
        if (speechCode.current !== code) return null;
        // not without asking when it is a large one: until then the film goes on with subtitles
        if (!kept && !agreed.current.has(code)) { setAsk(code); if (speech.current.beat === b.i) speech.current.done = true; return null; }
        setVoiceGet((v) => (v?.lang === code && typeof v.p === "number" ? v : { lang: code, p: 0 }));
        return deviceVoices().load(code);
      }).then((ok) => {
        if (ok === null || speechCode.current !== code) return; // another language was chosen while it loaded
        if (!ok) { voiceLost.current.add(code); setLangNote("The storyteller couldn’t be downloaded, so the film has subtitles only."); }
        if (speech.current.beat !== b.i || speech.current.done) return;
        if (ok) restartRef.current();
        else speech.current.done = true;
      });
      return;
    }
    narrator.current.say(
      text,
      () => { if (speech.current.beat === b.i) speech.current.done = true; },
      (c) => { if (speech.current.beat === b.i) speech.current.char = c; },
    );
    aheadRef.current();
  }, [label, title, beats]);

  /** Paint the frame for the current time. Runs every animation frame without a React render. */
  const apply = useCallback(() => {
    const now = t.current;
    const b = beatAt(beats, now);
    if (b.i !== beatRef.current) {
      beatRef.current = b.i;
      setBeatIdx(b.i);
      score.current?.setShot(b.sec + 1);
      if (playingRef.current) narrate(b);
    }
    const local = (now - b.start) / b.dur;
    const spoken = speech.current.beat === b.i && !speech.current.done && speech.current.char >= 0 ? speech.current.char / Math.max(1, b.text?.length ?? 1) : undefined;
    film.current?.frame(b, now, reduce ? 4 : life.current, !!reduce, spoken);
    if (playingRef.current) film.current?.ahead(b, now, READY);
    const nextAt = sectionStarts[b.sec + 1];
    if (nextAt !== undefined && nextAt - now < READY) film.current?.prepare(b.sec + 1);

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
  }, [beats, lines, sectionStarts, total, narrate, reduce]);

  // the painter lives as long as the film is open
  useEffect(() => {
    if (!started || !picture.current) return;
    const painter = new Film(picture.current, sections, isChristmasSeason());
    film.current = painter;
    return () => { film.current = null; painter.dispose(); };
  }, [started, sections]);

  // direct the film again when its language, and so its timing, changes
  useEffect(() => {
    film.current?.setTimeline(beats, english ? undefined : hints, bookId);
    film.current?.resize({ ...size.current, dpr: window.devicePixelRatio || 1 });
    apply();
  }, [started, sections, beats, english, hints, bookId, apply]);

  // the picture is painted at the size it is shown
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      size.current = { w: e.contentRect.width, h: e.contentRect.height };
      film.current?.resize({ ...size.current, dpr: window.devicePixelRatio || 1 });
      apply();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [apply]);

  // the clock
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000) * speedRef.current;
      last = now;
      life.current += dt;
      film.current?.pace(now);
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
      setOwnChosen(Narrator.prefersOwn());
      setVoice(!noVoice);
      voiceRef.current = !noVoice;
      score.current = new FilmScore(off);
    }
    // the on-device voice needs its sound output made during this tap
    if (neuralSupported()) deviceVoices().prime();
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
    setAsk(null);
    wantLang.current = code;
    // one language for the site: reading the chapter and watching it
    if (byViewer) actions.setReader({ language: code });
    const wasPlaying = playingRef.current;
    if (wasPlaying) pause();
    const sec = Math.max(0, Math.min(n - 1, beatAt(beats, t.current).sec));
    const startedAlready = t.current > 0;
    localStorage.setItem(LANG_KEY, code);
    let lg = ENGLISH;
    let vs: FilmVerse[] | null = null;
    if (code !== "en") {
      setLangBusy(true);
      let trouble = "";
      try {
        const found = await findLanguage(code);
        if (found) { lg = found; vs = await loadVerses(found, bookId, chapter); }
        if (!vs?.length) trouble = `The ${lg.english} Bible doesn’t have this chapter yet.`;
      } catch { trouble = "That language couldn’t be fetched. Check your connection and try again."; }
      if (wantLang.current !== code) return;
      setLangBusy(false);
      if (trouble) {
        setLangNote(trouble);
        if (wasPlaying) playRef.current();
        return;
      }
    }
    const voiceCode = voiceOf(lg);
    speechLang.current = lg.speech;
    speechCode.current = voiceCode;
    narrator.current?.setLang(lg.speech, voiceCode);
    setLangNote("");
    if (code !== "en") {
      // Use the device's own voice for the language if it has one; otherwise fetch ours.
      void Narrator.hasRealVoice(lg.speech, voiceCode).then(async (real) => {
        if (speechCode.current !== voiceCode) return;
        narrator.current?.setLang(lg.speech, voiceCode);
        if (real) return;
        if (!canMake(voiceCode)) { setLangNote(`This device has no voice for ${lg.english}, so the film has ${lg.english} subtitles.`); return; }
        if (!neuralSupported()) { setLangNote(`This browser can’t read ${lg.english} aloud, so the film has ${lg.english} subtitles.`); return; }
        const kept = await isKept(voiceCode);
        if (speechCode.current !== voiceCode) return;
        if (!kept && !agreed.current.has(voiceCode)) { setAsk(voiceCode); return; }
        if (!deviceVoices().isReady(voiceCode)) setVoiceGet({ lang: voiceCode, p: 0 });
        void deviceVoices().load(voiceCode);
      });
    }
    // land at the start of the same part in the new timeline
    const next = buildTimeline(sections, vs ?? verses, code !== "en", vs ? rateOf(vs) : undefined);
    t.current = startedAlready ? next.sectionStarts[sec] : 0;
    beatRef.current = -1;
    setLocalVerses(vs);
    setL(lg);
    if (wasPlaying) window.setTimeout(() => playRef.current(), 60);
  }, [pause, n, beats, bookId, chapter, sections, verses]);

  const toggleFull = useCallback(() => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) { void document.exitFullscreen(); return; }
    if (onClose) { onClose(); return; }
    if (theater) { setTheater(false); return; }
    if (el.requestFullscreen && !IN_APP) el.requestFullscreen().catch(() => setTheater(true));
    else setTheater(true); // iPhone Safari and the app cannot put an element full screen
  }, [theater, onClose]);

  // The page behind stays still while the film fills the screen.
  useEffect(() => {
    if (!theater) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    html.dataset.filmBig = ""; // the app hides the phone's own bars meanwhile
    return () => { html.style.overflow = before; delete html.dataset.filmBig; };
  }, [theater]);

  // Escape, and the phone's Back button in the app, close the language menu first and then the big film.
  useEffect(() => {
    if (!theater && !langMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (langMenu) setLangMenu(false);
      else if (onClose) onClose();
      else setTheater(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [theater, langMenu, onClose]);

  // Leaving the app stops the story; a browser tab may go on playing in the background.
  useEffect(() => {
    if (!IN_APP) return;
    const onHide = () => { if (document.hidden && playingRef.current) pause(); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [pause]);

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

  /** The browser could not read a line aloud: never leave the viewer with only the music. */
  useEffect(() => {
    troubleRef.current = (why) => {
      // It speaks only after a tap on the page: wait at the play button, which is that tap.
      if (why === "blocked") { pause(); return; }
      if (!canMake(speechCode.current)) { voiceLost.current.add(speechCode.current); setLangNote("This device can’t read this language aloud, so the film has subtitles only."); return; }
      if (!neuralSupported()) { setLangNote("This browser can't read the film aloud, so it plays with subtitles. Chrome, Edge and Safari can."); return; }
      restartRef.current(); // the on-device voice reads it instead
    };
  }, [pause]);

  /** Read the line on screen again from its start. */
  useEffect(() => {
    restartRef.current = () => {
      if (!playingRef.current || !voiceRef.current) return;
      beatRef.current = -1;
      t.current = beatAt(beats, t.current).start;
      apply();
    };
  }, [beats, apply]);

  /** Yes to a large voice: fetch it, and read on from this line when it is here. */
  const getVoice = useCallback(() => {
    const code = speechCode.current;
    agreed.current.add(code);
    voiceLost.current.delete(code);
    setAsk(null);
    localStorage.setItem(VOICE_KEY, "on");
    voiceRef.current = true;
    setVoice(true);
    deviceVoices().prime(); // needs this tap
    setVoiceGet({ lang: code, p: 0 });
    void deviceVoices().load(code);
    if (playingRef.current) { score.current?.duck(true); restartRef.current(); } else playRef.current();
  }, []);

  /** Swap between the browser's voice and Bible Comet's own, for viewers who hear only the music. */
  const chooseOwnVoice = useCallback((on: boolean) => {
    Narrator.preferOwn(on);
    setOwnChosen(on);
    voiceLost.current.clear();
    narrator.current?.stop();
    localStorage.setItem(VOICE_KEY, "on");
    voiceRef.current = true;
    setVoice(true);
    if (neuralSupported()) deviceVoices().prime(); // needs this tap
    if (playingRef.current) { score.current?.duck(true); restartRef.current(); } else playRef.current();
  }, []);

  // The speed chosen last time.
  useEffect(() => {
    const v = savedSpeed();
    if (v === 1) return;
    speedRef.current = v;
    const id = window.setTimeout(() => setSpeedState(v), 0);
    return () => window.clearTimeout(id);
  }, []);

  // Progress of the narrator voice download.
  useEffect(() => {
    const voices = deviceVoices();
    const off = voices.onStatus((lg, p) => {
      setVoiceGet((v) => (v && v.lang !== lg ? v : { lang: lg, p }));
      if (p === "ready" && lg === speechCode.current && playingRef.current && voiceRef.current) aheadRef.current();
    });
    voices.onPreparing = setPreparing;
    return () => { off(); voices.onPreparing = null; };
  }, []);

  // Follow the reader's language (chosen here, above the chapter text, or last time).
  const readerLang = useLibrary((st) => st.reader.language);
  useEffect(() => {
    const want = readerLang ?? localStorage.getItem(LANG_KEY) ?? "en";
    if (want === wantLang.current) return;
    const id = window.setTimeout(() => void chooseLanguage(want, false), 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readerLang]);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onFs);
    let id: number | undefined;
    // Arriving from "Watch the next chapter" carries straight on. A page opened from a link has had no tap
    // yet, and browsers don't let it speak, so there the film waits at its play button.
    if (onClose) id = window.setTimeout(play, 60); // opened by a tap in the app
    else if (window.location.hash === "#chapter-film") id = window.setTimeout(() => {
      root.current?.scrollIntoView({ block: "center" });
      if (navigator.userActivation?.hasBeenActive ?? true) play();
    }, 350);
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
  const showControls = !playing || !idle;
  const ls = lines[beat.i];
  const voiceCode = voiceOf(L);
  const downloading = voiceGet?.lang === voiceCode && typeof voiceGet.p === "number";
  // the voice switch, unless Bible Comet's own voice is already the only one
  const offerOwn = started && neuralSupported() && (ownChosen || !(Narrator.browserSilent(voiceCode) || (!english && voiceGet?.lang === voiceCode && voiceGet.p === "ready"))) && canMake(voiceCode) && ask !== voiceCode;
  const ownVoice = voiceGet?.lang === voiceCode && voiceGet.p === "ready";

  return (
    <div
      ref={root}
      className={`group/film ${theater ? "fixed inset-0 z-[100] bg-black" : "relative"}`}
      role="region"
      aria-label={`${label} film`}
      tabIndex={0}
      onPointerMove={wake}
      onKeyDown={(e) => {
        if ((e.target as Partial<HTMLElement>).closest?.("input")) return; // looking for a language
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
        wake();
      }}
    >
      <div
        ref={frame}
        className={`@container relative w-full overflow-hidden bg-[#07060a] text-[#fbf3e2] ${
          big ? "h-full" : "aspect-[4/5] rounded-[28px] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)] sm:aspect-video"
        } ${playing || ended ? "" : "cf-paused"} ${playing && idle ? "cursor-none" : ""}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button,a,[data-controls]")) return;
          if (playing && idle) { wake(); return; } // a tap with the controls hidden only brings them back
          if (playing) pause(); else play();
        }}
      >
        {/* Before it starts: the opening scene as a poster. */}
        {!started && (
          <div className="absolute inset-0">
            <PaintedStill section={sections[0]} cast={sections[0].seed} className="absolute inset-0 h-full w-full" title={`${label}: ${sections[0].caption}`} />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,6,20,0.72),rgba(7,6,20,0.3)_45%,rgba(7,6,20,0.45))]" />
            <div className="absolute inset-x-0 top-[11%] px-6 text-center">
              <p className="text-[clamp(0.6rem,1.5cqw,0.85rem)] font-semibold uppercase tracking-[0.34em] text-[#e9d29a]">Bible Comet · Chapter film</p>
              <p className="display mt-3 text-[clamp(2.1rem,8cqw,5.5rem)] uppercase leading-none tracking-[0.14em] drop-shadow-[0_2px_18px_rgba(0,0,0,0.6)]">{label}</p>
              {title && <p className="mt-3 font-display text-[clamp(1.05rem,2.8cqw,1.9rem)] italic text-[#f1e6cf]/90">{title}</p>}
            </div>
          </div>
        )}

        {started && <canvas ref={picture} className="absolute inset-0 h-full w-full" role="img" aria-label={sec >= 0 && sec < n ? sections[sec].caption : label} />}
        {started && beat.kind === "title" && <TitleCard label={label} title={title} />}
        {started && beat.kind === "end" && <EndCard next={next} onReplay={() => seek(0, true)} />}
        <div aria-hidden className="film-grain pointer-events-none absolute inset-0" />

        {started && (beat.kind === "caption" || beat.kind === "verse") && (
          <>
            <p className={`cf-sub pointer-events-none absolute max-w-[60%] ${onClose ? "left-15 top-[calc(1.35rem+env(safe-area-inset-top))]" : "left-[4cqw] top-[3.4cqw]"} text-[clamp(0.6rem,1.4cqw,0.9rem)] font-semibold uppercase tracking-[0.22em] text-[#f0d48e]`}>
              {beat.kind === "verse" ? `${label}:${beat.n}` : `${label}:${range(sections[sec].verses)}`}
            </p>
            {beat.kind === "caption" ? (
              /* each part opens like an episode segment: a title that wipes in */
              <div key={`part${sec}`} className="pointer-events-none absolute inset-x-[5cqw] bottom-[clamp(4.2rem,11cqw,7rem)] app:bottom-[calc(6.5rem+env(safe-area-inset-bottom))]">
                <p lang={L.tag} className={`cf-part cf-sub text-[clamp(0.65rem,1.6cqw,1rem)] font-semibold text-[#f0d48e] ${english ? "uppercase tracking-[0.3em]" : "tracking-[0.04em]"}`}>
                  {english ? `Part ${sec + 1} of ${n}` : `${L.part ? `${L.part} ` : ""}${sec + 1} / ${n} · ${range(sections[sec].verses)}`}
                </p>
                <div className="cf-part mt-[0.6cqw] h-[3px] w-[clamp(3rem,12cqw,8rem)] bg-[linear-gradient(90deg,#f3d48c,transparent)]" style={{ animationDelay: "0.1s" }} />
                <p className={`cf-part cf-sub mt-[1cqw] max-w-[30ch] font-display font-semibold leading-[1.08] ${english ? "text-[clamp(1.4rem,4.4cqw,3.3rem)]" : "text-[clamp(1.05rem,3cqw,2.2rem)] opacity-85"}`} style={{ animationDelay: "0.18s" }} lang="en">
                  {beat.text}
                </p>
              </div>
            ) : (
              ls && (
                <div className="pointer-events-none absolute inset-x-[clamp(1rem,7cqw,6rem)] bottom-[clamp(3.6rem,8.5cqw,5.2rem)] text-center app:bottom-[calc(6.5rem+env(safe-area-inset-bottom))]">
                  <p key={`${beat.i}-${line}`} lang={L.tag} dir={L.rtl ? "rtl" : undefined} className="cf-in cf-sub mx-auto max-w-[46ch] font-serif text-[clamp(1rem,2.5cqw,1.75rem)] font-medium leading-snug app:text-[clamp(1.2rem,2.5cqw,1.75rem)]" style={css("0s")}>
                    {ls[Math.min(line, ls.length - 1)].text}
                  </p>
                </div>
              )
            )}
            <Bug />
          </>
        )}

        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close the film" className={`absolute left-2 top-[calc(0.5rem+env(safe-area-inset-top))] z-20 grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white transition-opacity duration-300 ${showControls ? "" : "opacity-40"}`}>
            <X className="h-5 w-5" aria-hidden />
          </button>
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
          <div data-controls className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm app:pt-[calc(0.75rem+env(safe-area-inset-top))] sm:p-6" onClick={(e) => { if (e.target === e.currentTarget) setLangMenu(false); }}>
            <div role="dialog" aria-label="Choose the film's language" style={DARK} className="flex max-h-full min-w-0 flex-1 max-w-md flex-col rounded-2xl bg-raised p-4 pb-0 text-white shadow-2xl ring-1 ring-white/10">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-base font-semibold">Watch in</p>
                <button type="button" onClick={() => setLangMenu(false)} aria-label="Close" className="-mr-1 grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"><X className="h-4 w-4" /></button>
              </div>
              {onClose && offerOwn && (
                <button type="button" onClick={() => { setLangMenu(false); chooseOwnVoice(!ownChosen); }} className="mb-2 w-full shrink-0 rounded-xl bg-white/5 px-3 py-2.5 text-left text-sm">
                  {ownChosen ? "Use this phone’s own voice" : "Can’t hear the storyteller? Use Bible Comet’s voice"}
                </button>
              )}
              <div className="-mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3">
                <LanguageList current={lang} bookId={bookId} bookName={label.replace(/ \d+$/, "")} narration onPick={(l) => void chooseLanguage(l.code)} />
              </div>
            </div>
          </div>
        )}
        {langBusy && <p className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">Getting the words…</p>}
        {!langBusy && downloading && (
          <p className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 whitespace-nowrap rounded-full app:top-[calc(4rem+env(safe-area-inset-top))] bg-black/60 px-3 py-1 text-xs text-white" role="status">
            {Number(voiceGet?.p) === 0 || Number(voiceGet?.p) >= 0.995 ? `Getting the ${L.english} storyteller ready…` : `Downloading the ${L.english} storyteller… ${Math.round(Number(voiceGet?.p) * 100)}%`}
          </p>
        )}

        {!langBusy && !downloading && preparing && playing && (
          <p className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 whitespace-nowrap rounded-full app:top-[calc(4rem+env(safe-area-inset-top))] bg-black/60 px-3 py-1 text-xs text-white" role="status">
            The {L.english} storyteller is getting the next words ready…
          </p>
        )}
        {started && !ended && voice && !langBusy && !downloading && ask === voiceCode && (
          <button type="button" onClick={getVoice} className="absolute left-1/2 top-4 z-10 flex max-w-[calc(100%-7.5rem)] -translate-x-1/2 items-center gap-2 rounded-2xl bg-black/70 px-3.5 py-2 text-left text-xs leading-snug text-white backdrop-blur hover:bg-black/85 app:top-[calc(4rem+env(safe-area-inset-top))] app:max-w-[calc(100%-2rem)]">
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden />
            <span><span className="font-semibold text-[#f3d48c]">Hear it in {L.english}</span><br />Downloads once, {voiceSize(voiceCode)} MB</span>
          </button>
        )}
        {started && !ended && !voice && Narrator.canSpeak() && (
          <button type="button" onClick={toggleVoice} className="absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-black/60 px-3.5 py-1.5 text-xs text-white backdrop-blur hover:bg-black/75">
            <MicOff className="h-3.5 w-3.5" /> The storyteller is off. <span className="font-semibold text-[#f3d48c]">Turn on</span>
          </button>
        )}

        {onClose && langNote && showControls && !langBusy && !downloading && ask !== voiceCode && <p className="pointer-events-none absolute inset-x-16 top-[calc(4rem+env(safe-area-inset-top))] z-10 rounded-2xl bg-black/60 px-3 py-1.5 text-center text-xs text-white" role="status">{langNote}</p>}

        {/* Controls. */}
        <div
          data-controls
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 app:pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-10 transition-opacity duration-300 sm:px-5 sm:pb-3.5 ${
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
              <Languages className="h-4 w-4" /> <span lang={L.tag} className="max-w-24 truncate">{L.code === "en" ? "EN" : L.name}</span>
            </button>
            <span ref={time} className="ml-1 font-sans text-xs tabular-nums text-white/85">0:00 / {clock(total)}</span>
            <span className="ml-auto hidden truncate text-xs text-white/70 sm:block">
              {sec < 0 ? label : sec >= n ? "Bible Comet" : `Part ${sec + 1} of ${n} · ${sections[sec].caption}`}
            </span>
            <CtlButton label={big ? "Exit full screen" : "Full screen"} onClick={toggleFull} className="ml-auto sm:ml-2 app:hidden">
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
                  <PaintedStill section={s} cast={sections[0].seed} className="h-full w-full" />
                  <span className="absolute bottom-1 left-1.5 rounded bg-black/55 px-1.5 text-[0.6rem] font-medium text-white">{range(s.verses)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {offerOwn && (
        <p className="mt-3 text-sm text-muted">
          {ownChosen ? "Bible Comet's own voice is telling the story. " : "Can't hear the storyteller? "}
          <button type="button" onClick={() => chooseOwnVoice(!ownChosen)} className="font-medium text-ink underline decoration-accent underline-offset-4 hover:text-accent">
            {ownChosen ? "Use this device's voice" : "Use Bible Comet's own voice"}
          </button>
        </p>
      )}
      {(langNote || !english || voiceGet?.lang === voiceCode) && (
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {langNote && <span className="block text-ink/80">{langNote}</span>}
          {downloading && (
            <span className="block text-ink/80">
              {Number(voiceGet?.p) === 0 || Number(voiceGet?.p) >= 0.995 ? `Getting the ${L.english} narrator voice ready.` : `Downloading the ${L.english} narrator voice (${Math.round(Number(voiceGet?.p) * 100)}% of about ${voiceSize(voiceCode)} MB).`} The film goes on when it is here; the voice is kept on this device for next time.
            </span>
          )}
          {english && ownVoice && <span className="block">{VOICE_CREDIT}.</span>}
          {!english && <span className="block"><LanguageCredit language={L} /> Part titles are in English.{ownVoice ? ` ${VOICE_CREDIT}.` : ""}</span>}
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {started && beat.kind === "caption" ? `Part ${sec + 1} of ${n}: ${beat.text}` : ""}
      </p>
    </div>
  );
}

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

/** The title, under the star that has just come to rest. */
function TitleCard({ label, title }: { label: string; title?: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[34%] px-6 text-center drop-shadow-[0_2px_22px_rgba(4,6,24,0.85)]">
      <p className="cf-in display text-[clamp(2.2rem,9cqw,6.4rem)] leading-none text-[#fdf7ea]" style={css("1.5s")}>{label}</p>
      {title && <p className={`cf-in mt-[1.8cqw] pb-1 font-display text-[clamp(1.15rem,4cqw,2.6rem)] italic leading-tight ${GOLD}`} style={css("2.1s")}>{title}</p>}
    </div>
  );
}

function EndCard({ next, onReplay }: { next?: { href: string; label: string } | null; onReplay: () => void }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_50%_50%,rgba(6,8,30,0.62),rgba(6,8,30,0.12)_75%)] px-6 text-center">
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
              replace={IN_APP}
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
          {IN_APP ? "Bible Comet · biblecomet.com" : "biblecomet.com · Free on the web · Install the app on Android and iPhone"}
        </p>
      </div>
    </div>
  );
}

