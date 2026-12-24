import type { Beat, FilmSection } from "../timing";
import { Sprites, clamp, easeInOut, mix, random, type Ctx } from "./brush";
import { PaintedScene, paintEnding, paintOpening, type Moment } from "./scene";

/**
 * The director of a painted film: which scene is up, where the camera is, and the frame itself.
 * The camera never jumps. It glides from one view to the next, as in the Christmas film.
 */

/** A camera view: the point (x, y) sits `at` of the way down the frame, and z is the zoom. */
interface View { x: number; y: number; at: number; z: number }
interface Shot { from: View; to: View }

const SPEECH = /\b(said|saith|spake|spoke|answered|cried|called|say|saying|asked|commanded|prayed|sang|replied)\b/i;
const DRAMA = /\b(fire|thunder|lightning|smote|slew|struck|destroy|destroyed|fell|glory|earthquake|darkness|storm|sword|blood|wrath|mighty|great voice|behold|dead|died|raised|overthrew|drowned|shook)\b/i;
/** Seconds the camera takes to travel to its next view. */
const GLIDE = 2.4;
/** Seconds one scene takes to melt into the next. */
const MELT = 0.9;
/** Feet stand this far down the frame, above the subtitles. */
const FEET = 0.7;

const wide = (x = 0, z = 1): View => ({ x, y: 0, at: FEET, z });

/**
 * One or two shots for every beat. `hints` gives the English text of each verse, so a film in another
 * language is directed the same way (the cues for dialogue and drama are English words).
 */
function direct(beats: Beat[], scenes: (k: number) => PaintedScene, sections: FilmSection[], hints?: Map<number, string>): Shot[][] {
  let last = "", speaker = 0;
  return beats.map((b) => {
    if (b.kind === "title" || b.kind === "end") return [{ from: wide(), to: wide(0, 1.05) }];
    const s = scenes(b.sec), r = random(sections[b.sec].seed + b.i * 7919), dir = r() < 0.5 ? -1 : 1;
    const make = (kind: string): Shot => {
      const h = s.heads[speaker % Math.max(1, s.heads.length)], h2 = s.heads[(speaker + 1) % Math.max(1, s.heads.length)], g = s.groups[speaker % Math.max(1, s.groups.length)];
      switch (kind) {
        case "sky": return { from: { x: dir * 30, y: -300, at: 0.86, z: 1.04 }, to: wide() };
        case "close": if (h) return { from: { x: h.x - dir * 12, y: h.y, at: 0.38, z: 1.85 }, to: { x: h.x + dir * 12, y: h.y, at: 0.36, z: 2.05 } }; break;
        case "two": if (h && h2 && h !== h2) return { from: { x: h.x, y: h.y, at: 0.36, z: 1.5 }, to: { x: h2.x, y: h2.y, at: 0.36, z: 1.5 } }; break;
        case "track": if (g) return { from: { x: g.x - dir * 110, y: g.y, at: 0.36, z: 1.5 }, to: { x: g.x + dir * 110, y: g.y, at: 0.36, z: 1.6 } }; break;
        case "wide": return { from: wide(-dir * 46, 1.03), to: wide(dir * 46, 1.1) };
        case "back": return { from: wide(dir * 20, 1.34), to: wide(0, 1) };
      }
      const c = s.heads.length ? s.heads.reduce((a, q) => a + q.x, 0) / s.heads.length : 0;
      return { from: wide(c * 0.3, 1.08), to: wide(c * 0.6, 1.36) };
    };
    const text = (b.n !== undefined ? hints?.get(b.n) : undefined) ?? b.text ?? "";
    let kind: string;
    if (b.kind === "caption") kind = "sky";
    else if (SPEECH.test(text) && s.heads.length && !(last === "close" && s.heads.length < 2)) kind = "close";
    else if (DRAMA.test(text) || s.dramatic) kind = last === "back" ? "push" : "back";
    else { const cycle = ["two", "wide", "close", "push", "wide"]; if (s.groups.length) cycle.push("track", "track"); kind = cycle[Math.floor(r() * cycle.length)]; }
    if (kind === last) { if (kind === "close") speaker++; else kind = kind === "wide" ? "push" : "wide"; }
    const shots = [make(kind)];
    last = kind;
    // long verses get a second view halfway through
    if (b.dur > 10) { speaker++; last = kind === "close" || kind === "two" || kind === "track" ? "wide" : s.heads.length ? "close" : kind === "push" ? "wide" : "push"; shots.push(make(last)); }
    return shots;
  });
}

interface Cam { x: number; y: number; z: number }

export interface FrameSize { w: number; h: number; dpr: number }

export class PaintedFilm {
  private readonly x: Ctx;
  private readonly made = new Map<number, PaintedScene>();
  private readonly opening = new Sprites(1);
  private beats: Beat[] = [];
  private shots: Shot[][] = [];
  private shown = NaN;
  private before: HTMLCanvasElement | null = null;
  private meltFrom = -9;
  private size: FrameSize = { w: 0, h: 0, dpr: 1 };
  /** Falls when the device cannot keep up, so the film stays smooth. */
  private quality = 1;
  private slow = 0;
  private lastFrame = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly sections: FilmSection[], private readonly snow = false) {
    this.x = canvas.getContext("2d", { alpha: false })!;
  }

  setTimeline(beats: Beat[], hints?: Map<number, string>) {
    this.beats = beats;
    // directing needs only where people stand; the scenes are thrown away again, unpainted
    const plans = new Map<number, PaintedScene>();
    this.shots = direct(beats, (k) => { let s = plans.get(k); if (!s) plans.set(k, (s = new PaintedScene(this.sections[k].scene, this.sections[k].seed, 1))); return s; }, this.sections, hints);
  }

  resize(size: FrameSize) {
    this.size = size;
    const cap = Math.sqrt(1_500_000 / Math.max(1, size.w * size.h));
    const d = Math.min(size.dpr, 2, cap) * this.quality, w = Math.max(1, Math.round(size.w * d)), h = Math.max(1, Math.round(size.h * d));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }

  /** Give everything back. */
  dispose() {
    for (const s of this.made.values()) s.free();
    this.made.clear(); this.opening.clear();
    if (this.before) { this.before.width = 0; this.before = null; }
  }

  private scene(k: number) {
    let s = this.made.get(k);
    if (!s) {
      s = new PaintedScene(this.sections[k].scene, this.sections[k].seed, clamp((this.canvas.height / 780) * 1.5, 0.8, 2));
      this.made.set(k, s);
      // keep only the parts next to this one
      for (const [i, old] of this.made) if (Math.abs(i - k) > 1) { old.free(); this.made.delete(i); }
    }
    return s;
  }

  /** The camera's place for a view, in a frame of this shape. */
  private resolve(v: View, s0: number): Cam {
    const vh = this.canvas.height / (s0 * v.z), y = v.y + (0.5 - v.at) * vh;
    return { x: v.x, y: Math.max(y, -1480 + vh / 2), z: v.z };
  }

  private camera(i: number, p: number, since: number, still: boolean): { cam: Cam; home: Cam; s0: number } {
    const b = this.beats[i], s = b.kind === "caption" || b.kind === "verse" ? this.scene(b.sec) : null;
    const tall = !s || s.tall, reach = s ? s.reach : 360;
    const s0 = Math.min(this.canvas.width / (reach * 2), this.canvas.height / (tall ? 960 : 780));
    const home = this.resolve(wide(), s0);
    const shots = this.shots[i], j = Math.min(shots.length - 1, Math.floor(p * shots.length)), shot = shots[j];
    if (still) return { cam: this.resolve(shot.to, s0), home, s0 };
    const local = clamp(p * shots.length - j), e = b.kind === "caption" ? easeInOut(local) : local;
    const at = (q: Shot, k: number): Cam => { const u = this.resolve(q.from, s0), v = this.resolve(q.to, s0); return { x: mix(u.x, v.x, k), y: mix(u.y, v.y, k), z: mix(u.z, v.z, k) }; };
    let cam = at(shot, e);
    const from = j > 0 ? shots[j - 1] : i > 0 && this.beats[i - 1].sec === b.sec ? this.shots[i - 1][this.shots[i - 1].length - 1] : null;
    if (from) { const t = since - (j * b.dur) / shots.length, k = easeInOut(t / GLIDE), a = at(from, 1); cam = { x: mix(a.x, cam.x, k), y: mix(a.y, cam.y, k), z: mix(a.z, cam.z, k) }; }
    return { cam, home, s0 };
  }

  /**
   * Paint the film at `now`. `life` is a clock that also runs while the narrator finishes a line,
   * so the picture stays alive then. `still` holds the camera and cuts between scenes, for people who ask for less motion.
   */
  frame(beat: Beat, now: number, life: number, still = false) {
    const { x, canvas } = this, W = canvas.width, H = canvas.height, since = now - beat.start;
    if (W < 2 || H < 2) return;
    if (!Object.is(this.shown, beat.sec)) {
      if (!Number.isNaN(this.shown) && !still) {
        // the new scene melts out of the last picture
        this.before ??= document.createElement("canvas");
        this.before.width = W; this.before.height = H; this.before.getContext("2d")!.drawImage(canvas, 0, 0);
        this.meltFrom = life;
      }
      this.shown = beat.sec;
    }
    const { cam, home, s0 } = this.camera(beat.i, clamp(since / beat.dur, 0, 0.9999), since, still);
    const start = this.beats.findIndex((b) => b.sec === beat.sec), into = now - this.beats[start].start;
    const shake = !still && this.made.get(beat.sec)?.shaking ? 5 : 0;
    const layer: Moment["layer"] = (d, draw) => {
      const s = s0 * (1 + (cam.z - 1) * mix(0.3, 1, d));
      x.setTransform(s, 0, 0, s, W / 2 - (home.x + (cam.x - home.x) * d) * s + Math.sin(life * 47) * shake * s * d, H / 2 - (home.y + (cam.y - home.y) * d) * s + Math.cos(life * 41) * shake * s * d);
      draw();
    };
    const m: Moment = { x, t: life, into, layer };
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.fillStyle = "#050a22"; x.fillRect(0, 0, W, H);
    if (beat.kind === "title") paintOpening(m, into, this.opening);
    else if (beat.kind === "end") paintEnding(m, this.snow, this.opening);
    else this.scene(beat.sec).paint(m);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    this.vignette(W, H);
    const melt = 1 - (life - this.meltFrom) / MELT;
    if (melt > 0 && melt <= 1 && this.before) { x.globalAlpha = melt; x.drawImage(this.before, 0, 0, W, H); x.globalAlpha = 1; }
  }

  private vignette(W: number, H: number) {
    const { x } = this, g = x.createRadialGradient(W / 2, H * 0.44, Math.min(W, H) * 0.35, W / 2, H * 0.48, Math.hypot(W, H) * 0.6);
    g.addColorStop(0, "rgba(6,4,18,0)"); g.addColorStop(1, "rgba(6,4,18,.5)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const f = x.createLinearGradient(0, H * 0.72, 0, H); f.addColorStop(0, "rgba(6,4,18,0)"); f.addColorStop(1, "rgba(6,4,18,.6)"); x.fillStyle = f; x.fillRect(0, H * 0.72, W, H * 0.28);
  }

  /** The whole of the first part, held still. */
  poster() {
    this.shots = [[{ from: wide(), to: wide() }]];
    this.frame(this.beats[0], 9, 9, true);
  }

  /** Get the next part's scene ready before it opens. */
  prepare(sec: number) { if (sec >= 0 && sec < this.sections.length) this.scene(sec); }

  /** Called on every played frame: paints smaller when the device falls behind. */
  pace(stamp: number) {
    const dt = stamp - this.lastFrame;
    this.lastFrame = stamp;
    if (dt > 250 || dt <= 0) return;
    this.slow = this.slow * 0.95 + (dt > 26 ? 1 : 0) * 0.05;
    if (this.slow > 0.6 && this.quality > 0.5) { this.quality = Math.max(0.5, this.quality * 0.8); this.slow = 0; this.resize(this.size); }
  }
}

/** Paint one part as a still picture, for the poster and the strip of parts. */
export function paintStill(canvas: HTMLCanvasElement, section: FilmSection, size: FrameSize) {
  const film = new PaintedFilm(canvas, [section]);
  film.resize(size);
  const beats: Beat[] = [{ i: 0, kind: "verse", sec: 0, start: 0, dur: 100 }];
  film.setTimeline(beats);
  film.poster();
  film.dispose();
}
