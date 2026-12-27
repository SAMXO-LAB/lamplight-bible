import { PerspectiveCamera, Vector3 } from "three";
import type { Beat, FilmSection } from "../timing";
import { Sprites, clamp, easeInOut, mix, random, type Ctx } from "../painted/brush";
import { DRAMA, GLIDE, HOLD, MELT, PAUSE, QUICK_MELT, SPEECH, takesOf, type FrameSize, type Take } from "../painted/film";
import { PaintedScene, paintEnding, paintOpening, type Moment } from "../painted/scene";
import { Scene3D } from "./scene";
import { view as sparkView } from "./sparks";
import { insisted, shoot, time, warm } from "./studio";

/**
 * The director of a 3D film. It tells the same story at the same moments as the painted film (painted/film.ts):
 * the same scenes, the same pictures for single words. Only the pictures are models, seen by a real camera.
 */

/** A camera view: what it looks at, what has to fit in the frame, and from which side it looks. Metres and radians. */
interface View { x: number; y: number; z: number; w: number; h: number; yaw: number; up: number; at: number }
interface Shot { from: View; to: View; /** The head that fills the frame. */ who?: number }

/** Words that are part of what somebody says. */
const SPOKEN = /\b(thou|thee|thy|ye|I|we|our|my|me)\b/;
const FOV = 27, FAR = 14;
const blendView = (a: View, b: View, k: number): View => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k), w: mix(a.w, b.w, k), h: mix(a.h, b.h, k), yaw: mix(a.yaw, b.yaw, k), up: mix(a.up, b.up, k), at: mix(a.at, b.at, k) });

/** The whole scene, with room under the feet for the subtitles. */
function wideOf(s: Scene3D, z = 1, x = 0, yaw = 0): View {
  const top = Math.max(s.tall ? 4 : 2.6, s.over * 1.06 + 0.45), full = top + 0.95, h = full / z;
  // closer in, the camera rises to the faces
  return { x, y: mix(full / 2 - 0.95, 1.12, clamp((z - 1) * 1.8)), z: 0, w: (s.reach * 2) / z, h, yaw, up: 0.06, at: 0.5 };
}

function direct(beats: Beat[], scenes: (k: number) => Scene3D, sections: FilmSection[], hints?: Map<number, string>): Shot[][] {
  let last = "", speaker = 0;
  return beats.map((b) => {
    if (b.kind === "title" || b.kind === "end") return [];
    const s = scenes(b.sec), r = random(sections[b.sec].seed + b.i * 7919), dir = r() < 0.5 ? -1 : 1, inn = s.set.sky === null;
    const make = (kind: string): Shot => {
      const n = s.heads.length, i = speaker % Math.max(1, n), h = s.heads[i], j = (speaker + 1) % Math.max(1, n), h2 = s.heads[j], g = s.groups[speaker % Math.max(1, s.groups.length)];
      const face = (q: typeof h, size: number, yaw: number): View => ({ x: q.x, y: q.y + 0.01, z: q.z, w: size * 1.1 * q.size, h: size * q.size, yaw, up: 0.03, at: 0.42 });
      switch (kind) {
        case "sky": return inn ? { from: wideOf(s, 1.25, dir * 0.4, dir * 0.12), to: wideOf(s) } : { from: { ...wideOf(s, 0.92, 0, dir * 0.08), y: s.tall ? 4.6 : 3.6, up: -0.02 }, to: wideOf(s) };
        case "close": if (h) { const y = clamp(h.turn * 0.55, -0.6, 0.6); return { from: face(h, 1.12, y - dir * 0.09), to: face(h, 0.94, y + dir * 0.07), who: i }; } break;
        case "two": if (h && h2 && h !== h2 && Math.abs(h.x - h2.x) < 3) return { from: face(h, 1.45, h.turn * 0.35), to: face(h2, 1.35, h2.turn * 0.35), who: i }; break;
        case "track": if (g) return { from: { x: g.x - dir * 0.9, y: g.y, z: g.z, w: 2.6, h: 1.9, yaw: -dir * 0.14, up: 0.1, at: 0.46 }, to: { x: g.x + dir * 0.9, y: g.y, z: g.z, w: 2.4, h: 1.75, yaw: dir * 0.14, up: 0.1, at: 0.46 } }; break;
        case "wide": return { from: wideOf(s, 1.02, -dir * 0.35, -dir * 0.1), to: wideOf(s, 1.1, dir * 0.35, dir * 0.1) };
        case "back": return { from: { ...wideOf(s, 1.5, dir * 0.2, dir * 0.16), up: 0.02 }, to: wideOf(s) };
      }
      const c = s.heads.length ? s.heads.reduce((a, q) => a + q.x, 0) / s.heads.length : 0;
      return { from: wideOf(s, 1.06, c * 0.3, -dir * 0.06), to: wideOf(s, s.tall ? 1.9 : 1.55, c * 0.8, dir * 0.1) };
    };
    const text = (b.n !== undefined ? hints?.get(b.n) : undefined) ?? b.text ?? "";
    let kind: string;
    if (b.kind === "caption") kind = "sky";
    else if ((SPEECH.test(text) || SPOKEN.test(text)) && s.heads.length && !(last === "close" && s.heads.length < 2)) kind = "close";
    else if (DRAMA.test(text) || s.dramatic) kind = last === "back" ? "push" : "back";
    else { const cycle = ["two", "wide", "close", "push", "wide"]; if (s.groups.length) cycle.push("track", "track"); kind = cycle[Math.floor(r() * cycle.length)]; }
    if (kind === last) { if (kind === "close") speaker++; else kind = kind === "wide" ? "push" : "wide"; }
    const shots = [make(kind)]; last = kind;
    // the camera does not rest for long: from the scene to a face or along the crowd, and back again
    for (let left = b.dur - 6.5; left > 0 && b.kind === "verse"; left -= 5.5) {
      const near = ["close", "two", "track"].includes(last), faces = s.heads.length > 0, crowd = s.groups.length > 0;
      last = near ? (faces && r() < 0.4 ? "close" : last === "wide" ? "push" : "wide") : crowd && (!faces || r() < 0.4) ? "track" : faces ? "close" : last === "push" ? "wide" : "push";
      if (last === "close") speaker++;
      shots.push(make(last));
    }
    return shots;
  });
}

const unpainted = () => new Sprites(1);

export class Film3D {
  private readonly x: Ctx;
  private readonly made = new Map<number, Scene3D>();
  /** The pictures of words, by part and scene, the oldest first. */
  private readonly inserts = new Map<string, Scene3D>();
  private readonly airs = new Map<string, PaintedScene>();
  private readonly opening = new Sprites(1);
  private readonly camera = new PerspectiveCamera(FOV, 1.6, 0.08, 900);
  private beats: Beat[] = [];
  private shots: Shot[][] = [];
  private takes: Take[][] = [];
  private spoken: boolean[] = [];
  private shown = "";
  private shownAt = 0;
  private melt = MELT;
  private before: HTMLCanvasElement | null = null;
  private meltFrom = -9;
  private size: FrameSize = { w: 0, h: 0, dpr: 1 };
  /** Falls when the device cannot keep up, so the film stays smooth. */
  private quality = 1;
  private slow = 0;
  private crawl = 0;
  private stalls = 0;
  private lastFrame = 0;
  /** This device cannot play the film in 3D. */
  tired = false;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly sections: FilmSection[], private readonly snow = false, private readonly low = false, private readonly cast = sections[0].seed) {
    this.x = canvas.getContext("2d", { alpha: false })!;
  }

  setTimeline(beats: Beat[], hints?: Map<number, string>, book = "") {
    this.beats = beats; this.takes = takesOf(beats, this.sections, hints, book); this.shots = [];
    this.spoken = beats.map((b) => { const text = (b.n !== undefined ? hints?.get(b.n) : undefined) ?? b.text ?? ""; return b.kind === "verse" && (SPEECH.test(text) || SPOKEN.test(text)); });
    this.hints = hints;
  }
  private hints: Map<number, string> | undefined;
  /** The camera is planned from where people stand, so the plan of a part is made when its scene is there. */
  private plan(i: number): Shot[] {
    const b = this.beats[i];
    if (!this.shots[i]) { const own = this.beats.filter((q) => q.sec === b.sec); direct(own, (k) => this.scene(k), this.sections, this.hints).forEach((s, k) => { this.shots[own[k].i] = s; }); }
    return this.shots[i];
  }

  resize(size: FrameSize) {
    this.size = size;
    const cap = Math.sqrt((this.low ? 1_000_000 : 1_600_000) / Math.max(1, size.w * size.h)), d = Math.min(size.dpr, 2, cap) * this.quality, w = Math.max(1, Math.round(size.w * d)), h = Math.max(1, Math.round(size.h * d));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }

  dispose() {
    for (const s of [...this.made.values(), ...this.inserts.values()]) s.dispose();
    this.made.clear(); this.inserts.clear(); this.airs.clear(); this.opening.clear();
    if (this.before) { this.before.width = 0; this.before = null; }
  }

  private scene(k: number) {
    let s = this.made.get(k);
    if (!s) {
      s = new Scene3D(this.sections[k].scene, this.sections[k].seed, { cast: this.cast, low: this.low }); this.made.set(k, s);
      for (const [i, q] of this.made) if (Math.abs(i - k) > 1) { q.dispose(); this.made.delete(i); }
    }
    return s;
  }
  private insert(sec: number, source: string) {
    const key = `${sec} ${source}`; let s = this.inserts.get(key);
    if (s) { this.inserts.delete(key); this.inserts.set(key, s); }
    else {
      s = new Scene3D(source, this.sections[sec].seed, { cast: this.cast, low: this.low, insert: true }); this.inserts.set(key, s);
      if (this.inserts.size > 3) { const [k, q] = this.inserts.entries().next().value!; q.dispose(); this.inserts.delete(k); }
    }
    return s;
  }

  /** Puts the camera where the view fits the frame. */
  private aim(v: View, dx = 0, shake = 0, t = 0) {
    const c = this.camera, a = this.canvas.width / this.canvas.height;
    // on an upright phone the edges of a wide scene are given up, so that the people are not small
    const w = a < 1 ? v.w * mix(1, 0.74, clamp((v.w - 2.5) / 5) * clamp((1 - a) * 2.4)) : v.w;
    let fov = a < 1 ? FOV * 1.35 : FOV, tan = Math.tan((fov * Math.PI) / 360), d = Math.max(v.h / 2 / tan, w / 2 / (tan * a));
    // the land ends some way behind the camera: from there on it opens its view instead of stepping back
    if (d > FAR) { tan = Math.min(0.62, (tan * d) / FAR); fov = (Math.atan(tan) * 360) / Math.PI; d = FAR; }
    const up = v.up + (a < 1 ? 0.03 : 0), y = Math.max(0.32, v.y + Math.sin(up) * d), at = new Vector3(v.x + dx, v.y, v.z);
    c.fov = fov; c.aspect = a; c.position.set(v.x + dx + Math.sin(v.yaw) * Math.cos(up) * d + Math.sin(t * 47) * shake, y + Math.cos(t * 41) * shake, v.z + Math.cos(v.yaw) * Math.cos(up) * d);
    c.lookAt(at); c.updateProjectionMatrix();
    // the subject sits a little above or below the middle, without tilting the picture
    c.projectionMatrix.elements[9] -= 1 - 2 * v.at; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  private viewOf(i: number, p: number, since: number, still: boolean): { v: View; who: number } {
    const b = this.beats[i], shots = this.plan(i), j = Math.min(shots.length - 1, Math.floor(p * shots.length)), shot = shots[j];
    if (still) return { v: shot.to, who: -1 };
    const local = clamp(p * shots.length - j), e = b.kind === "caption" ? easeInOut(local) : local;
    let v = blendView(shot.from, shot.to, e);
    const from = j > 0 ? shots[j - 1] : i > 0 && this.beats[i - 1].sec === b.sec ? this.plan(i - 1)[this.shots[i - 1].length - 1] : null;
    if (from) { const t = since - (j * b.dur) / shots.length; v = blendView(from.to, v, easeInOut(t / GLIDE)); }
    return { v, who: this.spoken[i] ? shot.who ?? 0 : -1 };
  }

  /** The camera moves slowly in on what the words name, as large as the frame allows. */
  private closeUp(s: Scene3D, k: number): View {
    const alone = s.right - s.left < 0.01, w = alone ? 7 : Math.max(1.5, (s.right - s.left) * 1.3), h = alone ? 4 : Math.max(1.25, s.top * 1.5), z = mix(0.96, 1.07, k);
    if (alone) return { x: 0, y: 1.75, z: 0, w: w / z, h: h / z, yaw: 0, up: -0.09, at: 0.5 };
    // one or two people by themselves are seen from near, down to the knees
    const near = s.heads.length && !s.groups.length && s.right - s.left < 2.3 ? Math.min(...s.heads.map((q) => q.y)) : 0;
    if (near > 1) return { x: (s.left + s.right) / 2, y: near - 0.42, z: 0, w: w / z, h: 1.95 / z, yaw: mix(-0.1, 0.1, k), up: 0.03, at: 0.5 };
    return { x: (s.left + s.right) / 2, y: s.top * 0.42 + (s.aloft ? 0.7 : 0), z: 0, w: w / z, h: (h + (s.aloft ? 2 : 0)) / z, yaw: mix(-0.07, 0.07, k), up: 0.09, at: 0.47 };
  }

  /** Gives false when the graphics chip was taken away (a phone does that to an app in the background); it comes back by itself. */
  frame(beat: Beat, now: number, life: number, still = false, said?: number): boolean {
    const { x, canvas } = this, W = canvas.width, H = canvas.height, since = now - beat.start;
    if (W < 2 || H < 2) return true;
    const takes = this.takes[beat.i] ?? [{ from: 0, scene: null }], clock = said === undefined ? since : said * (beat.dur - PAUSE);
    let j = takes.length - 1; while (j > 0 && takes[j].from > clock) j--;
    const words = takes[j].scene, up = `${beat.sec} ${words ?? ""}`;
    if (this.shown !== up) {
      if (this.shown && !still) { this.before ??= document.createElement("canvas"); this.before.width = W; this.before.height = H; this.before.getContext("2d")!.drawImage(canvas, 0, 0); this.meltFrom = life; this.melt = this.shown.startsWith(`${beat.sec} `) ? QUICK_MELT : MELT; }
      this.shown = up; this.shownAt = life;
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.fillStyle = "#050a22"; x.fillRect(0, 0, W, H);
    if (beat.kind === "title" || beat.kind === "end") {
      // the comet and the star of the first films open and close these too
      const s = Math.min(W / 720, H / 960), into = beat.kind === "title" ? since : life - this.shownAt, layer: Moment["layer"] = (_, draw) => { x.setTransform(s, 0, 0, s, W / 2, H * 0.7); draw(); }, m: Moment = { x, t: life, into, layer };
      if (beat.kind === "title") paintOpening(m, into, this.opening); else paintEnding(m, this.snow, this.opening);
    } else {
      const age = still ? 9 : life - this.shownAt, s = words ? this.insert(beat.sec, words) : this.scene(beat.sec), start = this.beats.findIndex((b) => b.sec === beat.sec), into = words ? age : now - this.beats[start].start;
      let v: View, who = -1;
      if (words) { v = this.closeUp(s, still ? 0.5 : clamp(age / HOLD)); who = this.spoken[beat.i] ? 0 : -1; } else ({ v, who } = this.viewOf(beat.i, clamp(since / beat.dur, 0, 0.9999), since, still));
      time.value = life; s.speak(still || (said !== undefined && said >= 0.999) ? -1 : who); s.tick(life, into);
      this.aim(v, s.offset(into), !still && s.shaking ? 0.035 : 0, life);
      sparkView.value.set(W, H);
      const pic = shoot(s.set.scene, this.camera, W, H); if (!pic) return false; x.drawImage(pic, 0, 0);
      if (s.fx.size) this.air(s, words ?? this.sections[beat.sec].scene, beat.sec, life, into, W, H);
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    this.vignette(W, H);
    const melt = 1 - (life - this.meltFrom) / this.melt;
    if (melt > 0 && melt <= 1 && this.before) { x.globalAlpha = melt; x.drawImage(this.before, 0, 0, W, H); x.globalAlpha = 1; }
    return true;
  }

  /** Rain, snow, wind and the like fall between the camera and the scene, as in the painted films. */
  private air(s: Scene3D, source: string, sec: number, life: number, into: number, W: number, H: number) {
    let a = this.airs.get(source); if (!a) { a = new PaintedScene(source, this.sections[sec].seed, unpainted); if (this.airs.size > 6) this.airs.clear(); this.airs.set(source, a); }
    const { x } = this, k = Math.max(W / 1100, H / 780);
    a.air({ x, t: life, into, layer: (_, draw) => { x.setTransform(k, 0, 0, k, W / 2, H * 0.72); draw(); } });
  }

  private vignette(W: number, H: number) {
    const { x } = this, g = x.createRadialGradient(W / 2, H * 0.44, Math.min(W, H) * 0.45, W / 2, H * 0.48, Math.hypot(W, H) * 0.62);
    g.addColorStop(0, "rgba(6,4,18,0)"); g.addColorStop(1, "rgba(6,4,18,.4)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const f = x.createLinearGradient(0, H * 0.74, 0, H); f.addColorStop(0, "rgba(6,4,18,0)"); f.addColorStop(1, "rgba(6,4,18,.5)"); x.fillStyle = f; x.fillRect(0, H * 0.74, W, H * 0.26);
  }

  /** Get the picture of the next words ready shortly before they are spoken. */
  ahead(beat: Beat, now: number, seconds: number) {
    const since = now - beat.start, later = this.takes[beat.i]?.find((q) => q.from > since), next = later ?? this.takes[beat.i + 1]?.[0];
    if (!next?.scene || (later ? later.from : beat.dur) - since > seconds) return;
    const sec = later ? beat.sec : this.beats[beat.i + 1].sec;
    if (this.inserts.has(`${sec} ${next.scene}`)) return;
    warm(this.insert(sec, next.scene).set.scene, this.camera);
  }
  prepare(sec: number) { if (sec >= 0 && sec < this.sections.length && !this.made.has(sec)) warm(this.scene(sec).set.scene, this.camera); }

  /** The whole of the first part, held still. */
  poster() { this.shots = []; const s = this.scene(this.beats[0].sec), v = wideOf(s); this.shots[0] = [{ from: v, to: v }]; if (!this.frame(this.beats[0], 14, 14, true)) throw new Error("no picture"); }

  pace(stamp: number) {
    const dt = stamp - this.lastFrame; this.lastFrame = stamp;
    if (insisted() || dt <= 0) return;
    // one long wait is a new scene being made, or the page coming back; many in a row are a device that cannot do this
    if (dt > 250) { if (++this.stalls > 8) this.tired = true; return; }
    this.stalls = 0;
    this.slow = this.slow * 0.96 + (dt > 38 ? 1 : 0) * 0.04; this.crawl = this.crawl * 0.97 + (dt > 64 ? 1 : 0) * 0.03;
    if (this.slow > 0.6 && this.quality > 0.5) { this.quality = Math.max(0.5, this.quality * 0.8); this.slow = this.crawl = 0; this.resize(this.size); }
    else if (this.crawl > 0.6) this.tired = true;
  }
}

export { has3D } from "./studio";
export { loadPeople } from "./people";

/** Draw one part as a still picture. */
export function still3D(canvas: HTMLCanvasElement, section: FilmSection, size: FrameSize, low = false, cast = section.seed) {
  const film = new Film3D(canvas, [section], false, low, cast);
  try { film.resize(size); film.setTimeline([{ i: 0, kind: "verse", sec: 0, start: 0, dur: 100 }]); film.poster(); } finally { film.dispose(); }
}
