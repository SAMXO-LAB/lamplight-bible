/**
 * The film's "editor": decides the camera shots for every beat, the way an anime episode is cut.
 * Establishing wides and sky tilts open a section; dialogue cuts to close-ups on the speaker;
 * dramatic lines get a low angle, a dutch tilt, focus lines and a shake; the rest alternates
 * two-shots, push-ins and drifting wides so no two cuts in a row look the same.
 * Everything is deterministic from the storyboard seed.
 */
import { layoutScene } from "@/components/story/cartoon/CartoonScene";
import { groundY, H, W } from "@/components/story/cartoon/Backdrop";
import { parseScene } from "@/components/story/cartoon/parse";
import { rng } from "@/components/story/cartoon/palette";
import type { Beat, FilmSection } from "./timing";

/** A camera position: the point of the scene (in drawing units, 1200 × 675) at the centre of the frame, and the zoom. */
export interface Cam { x: number; y: number; z: number; rot?: number }

export interface Shot {
  kind: "wide" | "sky" | "close" | "two" | "push" | "low" | "track" | "card";
  from: Cam;
  to: Cam;
  /** Fraction of the beat where this shot starts. */
  at: number;
  /** Anime focus lines on the cut. */
  burst?: boolean;
  /** Camera shake strength in drawing units. */
  shake?: number;
  /** A white flash on the cut. */
  flash?: boolean;
}

const SPEECH = /\b(said|saith|spake|spoke|answered|cried|called|say|saying|asked|commanded|prayed|sang|replied)\b/i;
const DRAMA = /\b(fire|thunder|lightning|smote|slew|struck|destroy|destroyed|fell|glory|earthquake|darkness|storm|sword|blood|wrath|mighty|great voice|behold|dead|died|raised|overthrew|drowned|shook)\b/i;
const DRAMA_FX = new Set(["lightning", "quake", "firerain", "fire", "rays", "light", "storm", "hail", "tongues", "wind", "waves"]);

interface Stage { heads: { x: number; y: number }[]; groups: { x: number; y: number }[]; ground: number; centre: number; dramatic: boolean; shaky: boolean }

function stage(s: FilmSection): Stage {
  const parsed = parseScene(s.scene);
  const { heads, groups } = layoutScene(parsed, s.seed);
  const ground = groundY(parsed.place);
  const centre = heads.length ? heads.reduce((a, h) => a + h.x, 0) / heads.length : W / 2;
  return {
    heads: [...heads].sort((a, b) => a.x - b.x),
    groups,
    ground,
    centre,
    dramatic: parsed.fx.some((f) => DRAMA_FX.has(f)) || parsed.time === "storm",
    shaky: parsed.fx.includes("quake") || parsed.fx.includes("lightning"),
  };
}

/** Head and shoulders of a character, framed for a close-up. */
const face = (h: { x: number; y: number }) => ({ x: h.x, y: h.y + 70 });

/**
 * `hints` gives the English text of each verse, so a film in another language is cut the same way
 * (the cues for dialogue and drama are English words).
 */
export function planShots(beats: Beat[], sections: FilmSection[], hints?: Map<number, string>): Shot[][] {
  const stages = sections.map(stage);
  const plans: Shot[][] = [];
  let last: Shot["kind"] = "card";
  let speaker = 0;
  for (const b of beats) {
    if (b.kind === "title" || b.kind === "end") { plans.push([{ kind: "card", from: { x: W / 2, y: H / 2, z: 1 }, to: { x: W / 2, y: H / 2, z: 1 }, at: 0 }]); continue; }
    const st = stages[b.sec];
    const r = rng(sections[b.sec].seed + b.i * 7919);
    const dir = r() < 0.5 ? -1 : 1;
    const midY = Math.min(st.ground - 150, H / 2 + 40);
    const make = (kind: Shot["kind"], at: number, extra: Partial<Shot> = {}): Shot => {
      const h = st.heads.length ? st.heads[speaker % st.heads.length] : null;
      switch (kind) {
        case "sky":
          return { kind, at, from: { x: W / 2 + dir * 60, y: 170, z: 1.4 }, to: { x: W / 2, y: midY, z: 1.1 }, ...extra };
        case "wide":
          return { kind, at, from: { x: W / 2 - dir * 70, y: midY, z: 1.08 }, to: { x: W / 2 + dir * 70, y: midY, z: 1.2 }, ...extra };
        case "close": {
          if (!h) return make("push", at, extra);
          const f = face(h);
          return { kind, at, from: { x: f.x - dir * 10, y: f.y + 6, z: 3.1 }, to: { x: f.x + dir * 10, y: f.y, z: 3.45 }, ...extra };
        }
        case "two": {
          if (st.heads.length < 2) return make("push", at, extra);
          const a = st.heads[speaker % st.heads.length], c = st.heads[(speaker + 1) % st.heads.length];
          return { kind, at, from: { x: a.x, y: a.y + 130, z: 1.9 }, to: { x: c.x, y: c.y + 130, z: 1.9 }, ...extra };
        }
        case "track": {
          // a tracking shot along a crowd or an army
          const g = st.groups[speaker % Math.max(1, st.groups.length)];
          if (!g) return make("wide", at, extra);
          return { kind, at, from: { x: g.x - dir * 170, y: g.y - 150, z: 2 }, to: { x: g.x + dir * 170, y: g.y - 160, z: 2.1 }, ...extra };
        }
        case "low":
          return { kind, at, from: { x: st.centre, y: st.ground - 170, z: 1.65, rot: dir * 4 }, to: { x: st.centre + dir * 30, y: st.ground - 190, z: 1.4, rot: dir * 1.5 }, burst: true, shake: st.shaky ? 7 : 0, flash: st.shaky, ...extra };
        case "push":
        default:
          return { kind: "push", at, from: { x: st.centre, y: st.ground - 150, z: 1.15 }, to: { x: st.centre, y: st.ground - 175, z: 1.6 }, ...extra };
      }
    };

    let kind: Shot["kind"];
    const text = (b.n !== undefined ? hints?.get(b.n) : undefined) ?? b.text ?? "";
    if (b.kind === "caption") kind = b.sec % 2 === 0 ? "sky" : "wide";
    else if (SPEECH.test(text) && st.heads.length && !(last === "close" && st.heads.length < 2)) kind = "close";
    else if (DRAMA.test(text) || (st.dramatic && r() < 0.35)) kind = "low";
    else {
      const cycle: Shot["kind"][] = ["two", "wide", "close", "push", "sky"];
      if (st.groups.length) cycle.push("track", "track");
      kind = cycle[Math.floor(r() * cycle.length)];
    }
    if (kind === last) kind = ({ wide: "push", push: st.groups.length ? "track" : "wide", track: "close", sky: "wide", two: "push", low: "wide", close: st.heads.length > 1 ? "close" : "track" } as Record<string, Shot["kind"]>)[kind] ?? "wide";
    if (kind === "close" && last === "close") speaker++; // cut to the other person: shot / reverse shot

    const first = make(kind, 0, kind === "close" && b.kind === "verse" && DRAMA.test(text) ? { burst: true } : {});
    const shots = [first];
    // long verses get a second angle halfway through
    if (b.dur > 9) {
      speaker++;
      const second: Shot["kind"] = kind === "close" ? (st.heads.length > 1 ? "close" : st.groups.length ? "track" : "wide") : kind === "wide" || kind === "sky" || kind === "track" ? "close" : "wide";
      shots.push(make(second, 0.5));
    }
    last = shots[shots.length - 1].kind;
    plans.push(shots);
  }
  return plans;
}

const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

/** The camera at progress p (0..1) through a shot. */
export function camAt(s: Shot, p: number): Cam {
  const e = ease(Math.min(1, Math.max(0, p)));
  const l = (a: number, b: number) => a + (b - a) * e;
  return { x: l(s.from.x, s.to.x), y: l(s.from.y, s.to.y), z: l(s.from.z, s.to.z), rot: l(s.from.rot ?? 0, s.to.rot ?? 0) };
}

/** Where a camera puts the drawing in a box of w × h, before any tilt: its offset in pixels and its zoom. */
function place(cam: Cam, w: number, h: number, depth: number) {
  const s0 = Math.max(w / W, h / H);
  const ox = (w - W * s0) / 2, oy = (h - H * s0) / 2;
  const z = 1 + (cam.z - 1) * depth;
  const cx = cam.x + (W / 2 - cam.x) * (1 - depth) * 0.6;
  const cy = cam.y + (H / 2 - cam.y) * (1 - depth) * 0.6;
  const tx = w / 2 - z * (ox + cx * s0);
  const ty = h / 2 - z * (oy + cy * s0);
  // never show past the edge of the drawing
  return {
    tx: Math.min(-z * ox, Math.max(w - z * (ox + W * s0), tx)),
    ty: Math.min(-z * oy, Math.max(h - z * (oy + H * s0), ty)),
    z,
  };
}

/**
 * The part of the drawing one shot shows, drawn at the shot's own zoom. Scaling the whole drawing
 * up instead makes layers several screens wide, which phones show blurred, late or with holes.
 */
export interface Framing {
  /** Top left of the part, in box pixels before the camera moves. */
  x: number;
  y: number;
  /** How much larger than the box it is drawn. */
  k: number;
  /** Size of the layer in pixels. */
  width: number;
  height: number;
  viewBox: string;
}

/** Everything the camera sees of a layer during a shot, with room for its tilt and shake. */
export function frameShot(shot: Shot, w: number, h: number, depth = 1): Framing {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, k = 1;
  const tilt = Math.sin((Math.max(Math.abs(shot.from.rot ?? 0), Math.abs(shot.to.rot ?? 0)) * Math.PI) / 180);
  const s0 = Math.max(w / W, h / H);
  for (let i = 0; i <= 12; i++) {
    const e = i / 12;
    const l = (a: number, b: number) => a + (b - a) * e;
    const { tx, ty, z } = place({ x: l(shot.from.x, shot.to.x), y: l(shot.from.y, shot.to.y), z: l(shot.from.z, shot.to.z) }, w, h, depth);
    const px = (h * tilt) / 2 / z + (shot.shake ?? 0) * s0 + 8;
    const py = (w * tilt) / 2 / z + (shot.shake ?? 0) * s0 + 8;
    x0 = Math.min(x0, -tx / z - px); x1 = Math.max(x1, (w - tx) / z + px);
    y0 = Math.min(y0, -ty / z - py); y1 = Math.max(y1, (h - ty) / z + py);
    k = Math.max(k, z);
  }
  const width = Math.ceil((x1 - x0) * k), height = Math.ceil((y1 - y0) * k);
  const ox = (w - W * s0) / 2, oy = (h - H * s0) / 2;
  const viewBox = [(x0 - ox) / s0, (y0 - oy) / s0, width / k / s0, height / k / s0].map((v) => v.toFixed(3)).join(" ");
  return { x: x0, y: y0, k, width, height, viewBox };
}

/**
 * CSS transform that shows `cam` in a box of w × h, for a layer drawn with `f`.
 * depth < 1 moves a far layer less than the near one, for parallax.
 */
export function camCss(cam: Cam, w: number, h: number, f: Framing, depth = 1) {
  const { tx, ty, z } = place(cam, w, h, depth);
  // a dutch tilt turns the finished frame about its centre
  const rot = cam.rot ? `translate(${w / 2}px, ${h / 2}px) rotate(${cam.rot.toFixed(2)}deg) translate(${-w / 2}px, ${-h / 2}px) ` : "";
  return `${rot}translate(${(tx + z * f.x).toFixed(2)}px, ${(ty + z * f.y).toFixed(2)}px) scale(${(z / f.k).toFixed(5)})`;
}
