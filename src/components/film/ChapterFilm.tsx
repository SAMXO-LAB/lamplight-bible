"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { CartoonScene } from "@/components/story/cartoon/CartoonScene";
import { FilmScore } from "./score";
import { CROSSFADE, SCENE_SECONDS, clock, filmLength, shotAt, shotStart } from "./timing";

export interface FilmScene {
  verses: string;
  caption: string;
  scene: string;
  seed: number;
  /** The opening verse of the scene, quoted on screen. */
  quote?: string;
}

/** A finished video file for this chapter (for example one made with an AI video tool). It replaces the drawn film. */
export interface FilmVideo {
  src: string;
  poster?: string;
}

interface Props {
  scenes: FilmScene[];
  /** "Genesis 1" */
  label: string;
  /** "The History of Creation", when the chapter has a guide. */
  title?: string;
  next?: { href: string; label: string } | null;
  video?: FilmVideo;
}

/** Slow camera moves, one per shot in turn, so each drawn scene plays like a shot in a film. */
const CAMERA = [
  { from: [1.03, 0, 0], to: [1.16, -2, 1] },
  { from: [1.16, 2, -1], to: [1.04, 0, 0] },
  { from: [1.08, -2.5, 0], to: [1.12, 2.5, -1] },
  { from: [1.14, 0, 2], to: [1.03, 0, -1] },
] as const;

const GOLD = "bg-[linear-gradient(180deg,#f6dc9a,#d6a64e_60%,#b5822f)] bg-clip-text text-transparent";
const SOUND_KEY = "bc-film-sound";

/** "And God said, [Let there be] light" → without the KJV's brackets for supplied words. */
const clean = (s: string) => s.replace(/[[\]]/g, "");
const range = (v: string) => v.replace("-", "–");

/**
 * The chapter film: a title card, the chapter's storyboard scenes as slow cinematic shots with the
 * verses on screen and a quiet music bed, then the Bible Comet end card leading on to the next chapter.
 * Everything is drawn live from the storyboard, so every chapter of the Bible has one.
 */
export function ChapterFilm(props: Props) {
  if (props.video) return <VideoFilm {...props} video={props.video} />;
  return <DrawnFilm {...props} />;
}

function DrawnFilm({ scenes, label, title, next }: Props) {
  const reduce = useReducedMotion();
  const n = scenes.length;
  const total = filmLength(n);

  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [shot, setShot] = useState(0);
  const [muted, setMuted] = useState(false);
  const [full, setFull] = useState(false);
  const [theater, setTheater] = useState(false);
  const [idle, setIdle] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const t = useRef(0);
  const shotRef = useRef(0);
  const layers = useRef(new Map<number, HTMLDivElement>());
  const cams = useRef(new Map<number, HTMLDivElement>());
  const fill = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const score = useRef<FilmScore | null>(null);
  const idleTimer = useRef<number | undefined>(undefined);

  /** Paint the frame for the current time: shot opacity, camera, progress. No React render per frame. */
  const apply = useCallback(() => {
    const now = t.current;
    for (const [k, el] of layers.current) {
      el.style.opacity = k === 0 ? "1" : String(Math.min(1, Math.max(0, (now - shotStart(k)) / CROSSFADE)));
    }
    for (const [k, el] of cams.current) {
      if (reduce) { el.style.transform = "scale(1.04)"; continue; }
      const p = Math.min(1, Math.max(0, (now - shotStart(k)) / (SCENE_SECONDS + CROSSFADE)));
      const c = CAMERA[(k - 1) % CAMERA.length];
      const [s, x, y] = c.from.map((a, i) => a + (c.to[i] - a) * p);
      el.style.transform = `translate(${x.toFixed(3)}%, ${y.toFixed(3)}%) scale(${s.toFixed(4)})`;
    }
    if (fill.current) fill.current.style.width = `${(now / total) * 100}%`;
    track.current?.setAttribute("aria-valuenow", String(Math.round(now)));
    if (time.current) time.current.textContent = `${clock(now)} / ${clock(total)}`;
    const s = shotAt(now, n);
    if (s !== shotRef.current) {
      shotRef.current = s;
      setShot(s);
      score.current?.setShot(s);
    }
  }, [n, total, reduce]);

  // Shots in and either side of the current one are mounted; paint them as soon as they mount.
  useLayoutEffect(apply, [apply, shot, started]);

  // The clock.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      t.current = Math.min(total, t.current + (now - last) / 1000);
      last = now;
      apply();
      if (t.current >= total) { setPlaying(false); score.current?.pause(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total, apply]);

  const play = useCallback(() => {
    if (t.current >= total) { t.current = 0; apply(); }
    setStarted(true);
    setPlaying(true);
    if (!score.current) {
      const off = localStorage.getItem(SOUND_KEY) === "off";
      setMuted(off);
      score.current = new FilmScore(off);
    }
    score.current.play(shotRef.current);
  }, [total, apply]);

  const pause = useCallback(() => {
    setPlaying(false);
    score.current?.pause();
  }, []);

  const seek = useCallback((to: number, andPlay = false) => {
    t.current = Math.min(total, Math.max(0, to));
    setStarted(true);
    apply();
    if (andPlay) play();
  }, [total, apply, play]);

  const toggleSound = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      localStorage.setItem(SOUND_KEY, next ? "off" : "on");
      score.current?.setMuted(next);
      return next;
    });
  }, []);

  const toggleFull = useCallback(() => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) { void document.exitFullscreen(); return; }
    if (theater) { setTheater(false); return; }
    if (el.requestFullscreen) el.requestFullscreen().catch(() => setTheater(true));
    else setTheater(true); // iPhone Safari cannot put an element full screen
  }, [theater]);

  const wake = useCallback(() => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), 2600);
  }, []);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onFs);
    // Arriving from "Watch the next chapter" carries straight on.
    if (window.location.hash === "#chapter-film") {
      const id = window.setTimeout(() => {
        root.current?.scrollIntoView({ block: "center" });
        play();
      }, 350);
      return () => { window.clearTimeout(id); document.removeEventListener("fullscreenchange", onFs); };
    }
    return () => document.removeEventListener("fullscreenchange", onFs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause when scrolled away, and stop the music when leaving the page.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) pause(); }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [pause]);
  useEffect(() => () => { score.current?.stop(); window.clearTimeout(idleTimer.current); }, []);

  const big = full || theater;
  const ended = started && !playing && shot === n + 1;
  const mounted = started ? [shot - 1, shot, shot + 1].filter((k) => k >= 0 && k <= n + 1) : [];
  const showControls = !playing || !idle;

  const layerRef = (k: number) => (el: HTMLDivElement | null) => { if (el) layers.current.set(k, el); else layers.current.delete(k); };
  const camRef = (k: number) => (el: HTMLDivElement | null) => { if (el) cams.current.set(k, el); else cams.current.delete(k); };

  return (
    <div
      ref={root}
      className={`group/film relative ${theater ? "fixed inset-0 z-[100] bg-black" : ""}`}
      role="region"
      aria-label={`${label} film`}
      tabIndex={0}
      onPointerMove={wake}
      onKeyDown={(e) => {
        const k = e.key.toLowerCase();
        if (k === " " || k === "k") { e.preventDefault(); if (playing) pause(); else play(); }
        else if (k === "arrowright") { e.preventDefault(); seek(shotStart(Math.min(n + 1, shot + 1)) + 0.01); }
        else if (k === "arrowleft") { e.preventDefault(); seek(shotStart(Math.max(0, shot - (t.current - shotStart(shot) > 1.5 ? 0 : 1))) + 0.01); }
        else if (k === "m") toggleSound();
        else if (k === "f") toggleFull();
        else if (k === "escape" && theater) setTheater(false);
        wake();
      }}
    >
      <div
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
            <CartoonScene scene={scenes[0].scene} seed={scenes[0].seed} still className="h-full w-full" title={`${label}: ${scenes[0].caption}`} />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(7,6,10,0.25),rgba(7,6,10,0.8))]" />
            <div className="absolute inset-x-0 top-[12%] px-6 text-center">
              <p className="text-[clamp(0.6rem,1.5cqw,0.85rem)] font-semibold uppercase tracking-[0.34em] text-[#e9d29a]">Bible Comet · Chapter film</p>
              <p className="display mt-3 text-[clamp(2.1rem,8cqw,5.5rem)] uppercase leading-none tracking-[0.14em] drop-shadow-[0_2px_18px_rgba(0,0,0,0.6)]">{label}</p>
              {title && <p className="mt-3 font-display text-[clamp(1.05rem,2.8cqw,1.9rem)] italic text-[#f1e6cf]/90">{title}</p>}
            </div>
          </div>
        )}

        {mounted.map((k) => (
          <div key={k} ref={layerRef(k)} className="absolute inset-0" style={{ opacity: k === 0 ? 1 : 0 }}>
            {k === 0 ? (
              <TitleCard label={label} title={title} />
            ) : k === n + 1 ? (
              <EndCard next={next} onReplay={() => seek(0, true)} />
            ) : (
              <>
                <div ref={camRef(k)} className="absolute inset-0 will-change-transform">
                  <CartoonScene scene={scenes[k - 1].scene} seed={scenes[k - 1].seed} className="h-full w-full" title={scenes[k - 1].caption} />
                </div>
                <SceneText scene={scenes[k - 1]} label={label} />
              </>
            )}
          </div>
        ))}

        <div aria-hidden className="film-grain pointer-events-none absolute -inset-1/2" />

        {/* Big play button when paused. */}
        {!playing && !ended && (
          <button
            type="button"
            onClick={play}
            aria-label={started ? "Resume the film" : `Play the ${label} film`}
            className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[linear-gradient(180deg,#f3d48c,#c9963f)] p-[clamp(1rem,3cqw,1.6rem)] text-[#1b140a] shadow-[0_10px_40px_rgba(214,170,80,0.45)] transition hover:scale-105"
            style={started ? undefined : { top: "64%" }}
          >
            <Play className="h-[clamp(1.4rem,3.6cqw,2.4rem)] w-[clamp(1.4rem,3.6cqw,2.4rem)] translate-x-[6%] fill-current" />
          </button>
        )}
        {!started && (
          <p className="pointer-events-none absolute inset-x-0 top-[calc(64%+clamp(2.6rem,6cqw,4rem))] text-center text-[clamp(0.7rem,1.6cqw,0.9rem)] tracking-[0.12em] text-[#f1e6cf]/85">
            {clock(total)} · {scenes.length} scenes · with music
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
            className="relative h-4 cursor-pointer"
            ref={track}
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
              <div ref={fill} className="h-full rounded-full bg-[#e9c879]" />
            </div>
            {Array.from({ length: n + 1 }, (_, i) => (
              <span key={i} aria-hidden className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-black/50" style={{ left: `${(shotStart(i + 1) / total) * 100}%` }} />
            ))}
          </div>
          <div className="mt-1 flex items-center gap-1 text-white sm:gap-2">
            <CtlButton label={playing ? "Pause" : "Play"} onClick={playing ? pause : play}>
              {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            </CtlButton>
            <CtlButton label={muted ? "Turn music on" : "Turn music off"} onClick={toggleSound}>
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </CtlButton>
            <span ref={time} className="ml-1 font-sans text-xs tabular-nums text-white/85">0:00 / {clock(total)}</span>
            <span className="ml-auto hidden truncate text-xs text-white/70 sm:block">
              {shot === 0 ? label : shot === n + 1 ? "Bible Comet" : `Scene ${shot} of ${n} · ${label}:${range(scenes[shot - 1].verses)}`}
            </span>
            <CtlButton label={big ? "Exit full screen" : "Full screen"} onClick={toggleFull} className="ml-auto sm:ml-2">
              {big ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </CtlButton>
          </div>
        </div>
      </div>

      {/* Scene strip: jump to any shot. */}
      {!big && (
        <ol className={`mt-4 grid gap-2 sm:gap-3 ${n > 4 ? "grid-cols-5" : "grid-cols-4"}`}>
          {scenes.map((s, k) => {
            const active = started && shot === k + 1;
            return (
              <li key={k}>
                <button
                  type="button"
                  onClick={() => seek(shotStart(k + 1) + 0.01, true)}
                  aria-label={`Play from scene ${k + 1}: ${s.caption}`}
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
      <p className="sr-only" aria-live="polite">
        {started && shot >= 1 && shot <= n ? `Scene ${shot} of ${n}, ${label}:${scenes[shot - 1].verses}. ${scenes[shot - 1].caption}` : ""}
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
    <div aria-hidden className="absolute bottom-[clamp(3.6rem,9cqw,5.2rem)] right-[3.5cqw] w-[clamp(3.4rem,10cqw,6.5rem)] text-center drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/last-supper-sm.webp" alt="" className="mx-auto w-full" draggable={false} />
      <p className="font-display text-[clamp(0.6rem,1.6cqw,1rem)] font-semibold leading-none">
        Bible <span className={`italic ${GOLD}`}>Comet</span>
      </p>
    </div>
  );
}

function SceneText({ scene, label }: { scene: FilmScene; label: string }) {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 via-black/25 to-transparent px-[6cqw] pb-16 pt-[clamp(1rem,3.4cqw,2.2rem)] text-center">
        <p className="cf-in text-[clamp(0.62rem,1.45cqw,0.95rem)] font-semibold uppercase tracking-[0.22em] text-[#f0d48e] [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]" style={{ "--d": "0.5s" } as React.CSSProperties}>
          {label}:{range(scene.verses)}
        </p>
        {scene.quote && (
          <p
            className="cf-in mx-auto mt-[0.6cqw] line-clamp-3 max-w-[68ch] font-serif text-[clamp(0.9rem,2.1cqw,1.5rem)] italic leading-snug [text-shadow:0_1px_8px_rgba(0,0,0,0.85)] sm:line-clamp-2"
            style={{ "--d": "0.8s" } as React.CSSProperties}
          >
            {clean(scene.quote)}
          </p>
        )}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent px-[clamp(4.6rem,15cqw,9rem)] pb-[clamp(3.8rem,8.5cqw,5.4rem)] pt-24 text-center">
        <p className="cf-in mx-auto max-w-[40ch] font-display text-[clamp(1.15rem,3.3cqw,2.5rem)] leading-tight [text-shadow:0_2px_14px_rgba(0,0,0,0.8)]" style={{ "--d": "1.3s" } as React.CSSProperties}>
          {scene.caption}
        </p>
      </div>
      <Bug />
    </>
  );
}

function TitleCard({ label, title }: { label: string; title?: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_50%_42%,#1c160c_0%,#0b0a0b_62%)] px-6 text-center">
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/last-supper.webp" alt="" draggable={false} className="cf-in mx-auto w-[clamp(9rem,34cqw,22rem)]" style={{ "--d": "0.15s" } as React.CSSProperties} />
        <p className="cf-in display mt-[2cqw] text-[clamp(2.2rem,9cqw,6.4rem)] uppercase leading-none tracking-[0.12em]" style={{ "--d": "0.6s" } as React.CSSProperties}>
          {label}
        </p>
        {title && (
          <p className="cf-in mt-[1.6cqw] font-display text-[clamp(0.95rem,2.6cqw,1.9rem)] uppercase tracking-[0.22em] text-[#e9dfcc]/90" style={{ "--d": "1.1s" } as React.CSSProperties}>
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
        <img src="/brand/last-supper.webp" alt="" draggable={false} className="cf-in mx-auto w-[clamp(9rem,36cqw,24rem)]" style={{ "--d": "0.2s" } as React.CSSProperties} />
        <p className="cf-in mt-[1.2cqw] font-display text-[clamp(2.2rem,8cqw,5.6rem)] font-medium leading-none" style={{ "--d": "0.55s" } as React.CSSProperties}>
          Bible <span className={`font-semibold italic ${GOLD}`}>Comet</span>
        </p>
        <p className="cf-in mt-[1.4cqw] font-display text-[clamp(0.95rem,2.6cqw,1.75rem)] italic text-[#e9dfcc]" style={{ "--d": "0.9s" } as React.CSSProperties}>
          Read the whole Bible, chapter by chapter, in pictures.
        </p>
        <div className="cf-in mt-[3cqw] flex flex-wrap items-center justify-center gap-3" style={{ "--d": "1.3s" } as React.CSSProperties}>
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
        <p className="cf-in mt-[2.4cqw] text-[clamp(0.65rem,1.5cqw,1rem)] font-medium tracking-[0.06em] text-[#bfb6a5]" style={{ "--d": "1.7s" } as React.CSSProperties}>
          biblecomet.com · Free on the web · Install the app on Android and iPhone
        </p>
      </div>
    </div>
  );
}

/** A real video file for the chapter. */
function VideoFilm({ label, video }: Props & { video: FilmVideo }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (window.location.hash !== "#chapter-film") return;
    ref.current?.scrollIntoView({ block: "center" });
    ref.current?.play().catch(() => {});
  }, []);
  return (
    <div className="overflow-hidden rounded-[28px] bg-black shadow-[0_30px_80px_-40px_rgba(0,0,0,0.6)]">
      <video ref={ref} src={video.src} poster={video.poster} controls playsInline preload="none" className="aspect-video w-full bg-black" aria-label={`${label} film`} />
    </div>
  );
}
