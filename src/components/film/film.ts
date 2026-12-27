import type { Beat, FilmSection } from "./timing";
import { PaintedFilm, type FrameSize } from "./painted/film";

/**
 * The picture of a chapter film. The film is played in 3D (./three). Its models and three.js are fetched while the
 * title is on the screen; until they are here, and on a device that cannot draw them quickly enough, the painted
 * film (./painted) tells the same story at the same moments.
 */

type Deep = typeof import("./three/film");

let deep: Deep | null = null;
let coming: Promise<Deep | null> | null = null;
/** This device drew the 3D film too slowly, or not at all: painted films for the rest of the visit. */
let flat = false;

interface Device { deviceMemory?: number; connection?: { saveData?: boolean } }
const device = () => navigator as Navigator & Device;
/** A device with little memory gets smaller crowds and pictures. */
const small = () => (device().deviceMemory ?? 8) <= 4;
/** On "data saver" the models are not fetched for still pictures. */
export const sparing = () => !!device().connection?.saveData;

/** Fetches the 3D films, once. Gives null where they cannot be drawn. */
export function load3D(): Promise<Deep | null> {
  if (flat) return Promise.resolve(null);
  return (coming ??= import("./three/film")
    .then(async (m) => { if (!m.has3D()) { flat = true; return null; } await m.loadPeople(); return (deep = m); })
    .catch(() => { coming = null; return null; }));
}
export const ready3D = () => (flat ? null : deep);

/** Draws a part of a chapter in 3D, if it can. */
export function deepStill(canvas: HTMLCanvasElement, section: FilmSection, size: FrameSize, cast: number) {
  if (flat || !deep) return false;
  try { deep.still3D(canvas, section, size, small(), cast); return true; } catch { flat = true; return false; }
}

/** When a film last drew a frame: stills wait until it rests. */
let played = -9e9;
export const playing = () => performance.now() - played < 1500;

/** What plays in the film's frame: painted at first, in 3D as soon as it can be. */
export class Film {
  private readonly painted: PaintedFilm;
  private live: InstanceType<Deep["Film3D"]> | null = null;
  private args: Parameters<PaintedFilm["setTimeline"]> | null = null;
  private size: FrameSize | null = null;
  private closed = false;
  private at = -1;
  /** 3D is here, and takes over at the next change of picture. */
  private waiting = false;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly sections: FilmSection[], private readonly snow = false) {
    this.painted = new PaintedFilm(canvas, sections, snow);
    if (ready3D()) this.turn(); else void load3D().then((m) => { if (m && !this.closed) this.waiting = true; });
  }

  private turn() {
    this.waiting = false;
    const m = ready3D(); if (!m) return;
    try {
      this.live = new m.Film3D(this.canvas, this.sections, this.snow, small());
      if (this.args) this.live.setTimeline(...this.args);
      if (this.size) this.live.resize(this.size);
    } catch { this.fall(); }
  }
  /** Back to the painted film, for good. */
  private fall() {
    flat = true; const l = this.live; this.live = null;
    if (this.size) this.painted.resize(this.size);
    try { l?.dispose(); } catch { /* the graphics chip is gone, and its memory with it */ }
  }
  private try3D(run: (f: InstanceType<Deep["Film3D"]>) => void) {
    if (!this.live) return false;
    try { run(this.live); } catch { this.fall(); return false; }
    return true;
  }

  setTimeline(...args: Parameters<PaintedFilm["setTimeline"]>) { this.args = args; this.painted.setTimeline(...args); this.try3D((f) => f.setTimeline(...args)); }
  resize(size: FrameSize) { this.size = size; if (!this.try3D((f) => f.resize(size))) this.painted.resize(size); }

  frame(beat: Beat, now: number, life: number, still = false, said?: number) {
    played = performance.now();
    if (beat.i !== this.at) { this.at = beat.i; if (this.waiting) this.turn(); else if (this.live?.tired) this.fall(); }
    let drawn = false;
    this.try3D((f) => { drawn = f.frame(beat, now, life, still, said); });
    if (!drawn) this.painted.frame(beat, now, life, still, said);
  }
  ahead(beat: Beat, now: number, seconds: number) { if (!this.try3D((f) => f.ahead(beat, now, seconds))) this.painted.ahead(beat, now, seconds); }
  prepare(sec: number) {
    // the first part is made while the title is on the screen, whichever film shows it
    if (this.waiting && this.at <= 0) this.turn();
    if (!this.try3D((f) => f.prepare(sec))) this.painted.prepare(sec);
  }
  pace(stamp: number) { if (this.live) this.live.pace(stamp); else this.painted.pace(stamp); }
  dispose() { this.closed = true; this.painted.dispose(); try { this.live?.dispose(); } catch { /* see fall() */ } this.live = null; }
}
