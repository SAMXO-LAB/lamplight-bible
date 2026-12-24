import type { Pose, Role } from "@/components/story/cartoon/vocab";
import { TAU, across, alpha, at, blend, box, glow, line, oval, poly, random, shape, vertical, type Ctx, type P } from "./brush";
import { tones, type Light } from "./light";

/**
 * The people of the painted films: robed figures lit along one edge, as in the Christmas film.
 * Each is drawn facing right with the feet at (0, 0), about 225 units tall, and moves with `t`.
 */
export interface Person {
  role: Role;
  pose: Pose;
  seed: number;
  t: number;
  light: Light;
  /** Whether a walker is on the move now (they come to rest when they arrive). */
  moving?: boolean;
  /** What the hands hold. */
  hold?: "baby" | "scroll" | "jar" | "sack" | "gift" | "lamb" | "bread" | "net" | "basket" | "harp" | "tablets" | "none";
  /** Fewer details, for people in a crowd. */
  simple?: boolean;
}

type Cover = "veil" | "scarf" | "turban" | "crown" | "hair" | "long" | "nemes" | "helmet" | "mitre" | "wrap";
interface Style { robe: string; cloak: string; cover: Cover; cloth: string; beard?: string; skin: string; hair: string; scale: number }

const SKINS = ["#d99a68", "#c98a5c", "#e0a878", "#b87a50", "#a86c46"];
const ROBES = ["#a8583a", "#3f6c94", "#c49a50", "#6b7f4c", "#8c5078", "#b88a5a", "#4f5d80", "#8a4a34", "#4c7c78", "#9c6b3f"];
const CLOAKS = ["#7a2f34", "#2f4b7a", "#5b4a2e", "#3e5a44", "#5a2f5a", "#8a5a2c", "#2e5a66", "#6a3a28"];
const CLOTHS = ["#e8d2a8", "#d8c0a0", "#b0503e", "#4a7090", "#e0dcc8", "#a87c3c"];
const HAIRS = ["#2a1812", "#3c2018", "#4a2c1c", "#1f1210"];

const styles = new Map<string, Style>();
function styleOf(role: Role, seed: number): Style {
  const key = `${role}${seed}`;
  let s = styles.get(key);
  if (s) return s;
  const r = random(seed * 13 + 7), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  s = { robe: pick(ROBES), cloak: pick(CLOAKS), cover: pick<Cover>(["scarf", "scarf", "turban", "hair"]), cloth: pick(CLOTHS), beard: pick(HAIRS), skin: pick(SKINS), hair: pick(HAIRS), scale: 1 };
  const set = (o: Partial<Style>) => Object.assign(s!, o);
  switch (role) {
    case "woman": set({ cover: "veil", beard: undefined, cloth: pick(["#d9b8c4", "#c8d4ea", "#e8d2a8", "#a86a74", "#8aa8b8"]), cloak: pick(["#6a8ac0", "#a85a6c", "#5b7c7a", "#c08a4a", "#80588a"]), scale: 0.95 }); break;
    case "mary": set({ robe: "#5a74b8", cloak: "#4a6ad0", cover: "veil", cloth: "#d9e2ff", beard: undefined, skin: "#e8ae7e", scale: 0.95 }); break;
    case "oldwoman": set({ cover: "veil", cloth: "#c8c0c4", beard: undefined, robe: "#6a5a70", cloak: "#54465c", scale: 0.9 }); break;
    case "girl": set({ cover: "long", beard: undefined, scale: 0.68, robe: pick(["#c87a80", "#d0a050", "#6a9ab0"]) }); break;
    case "boy": case "child": set({ cover: "hair", beard: undefined, scale: 0.66 }); break;
    case "youth": set({ cover: "hair", beard: undefined, scale: 0.94 }); break;
    case "elder": set({ cover: "scarf", cloth: "#e8e0d0", beard: "#d8d0c8", hair: "#d8d0c8" }); break;
    case "prophet": set({ cover: pick<Cover>(["long", "scarf"]), robe: "#8a6440", cloak: "#5a4030", beard: pick(["#b8aca0", "#5a4030", "#d8d0c8"]), hair: "#6a5444", cloth: "#b89468" }); break;
    case "joseph": set({ robe: "#a8764a", cloak: "#a5503a", cover: "scarf", cloth: "#e8d2a8", beard: "#3c2018", skin: "#d99a68" }); break;
    case "jesus": set({ robe: "#f0e6d2", cloak: "#a83a3a", cover: "long", hair: "#4a2c1a", beard: "#4a2c1a", skin: "#dba273" }); break;
    case "king": set({ robe: "#6a2f7a", cloak: "#8a2036", cover: "crown", cloth: "#4a2058" }); break;
    case "queen": set({ robe: "#a03a6a", cloak: "#5a2f7a", cover: "crown", cloth: "#f0d8e0", beard: undefined, scale: 0.96 }); break;
    case "pharaoh": set({ robe: "#f0e2c0", cloak: "#2a5a9a", cover: "nemes", cloth: "#2a5a9a", beard: undefined, skin: "#b87a4c" }); break;
    case "priest": set({ robe: "#e8e2d4", cloak: "#2f5590", cover: "mitre", cloth: "#f4eedc", beard: pick(["#6a5a50", "#d8d0c8", "#3c2018"]) }); break;
    case "soldier": set({ robe: "#8a2f2a", cloak: "#a03028", cover: "helmet", cloth: "#b08a4a" }); break;
    case "giant": set({ robe: "#5a4a34", cloak: "#4a2420", cover: "helmet", cloth: "#b08a4a", scale: 1.6 }); break;
    case "wiseman": { const k = seed % 3; set({ robe: ["#6a3a9a", "#a83a5a", "#2f7a8a"][k], cloak: ["#4a2a7a", "#7a2040", "#1f4f6a"][k], cover: k === 1 ? "turban" : "crown", cloth: ["#5a2a7a", "#3f8a9a", "#7a5a20"][k], skin: SKINS[(k * 2) % 5] }); break; }
    case "leper": set({ robe: "#8a8478", cloak: "#6a645c", cover: "wrap", cloth: "#b8b0a0", beard: undefined }); break;
    case "shepherd": set({ robe: pick(["#b88a5a", "#8a6a44", "#a87450"]), cloak: pick(["#6a4a30", "#7a5a3a", "#54402c"]), cover: "scarf" }); break;
    case "farmer": set({ cover: "wrap", cloth: "#e0c890" }); break;
    case "angel": set({ robe: "#fff2d8", cloak: "#ffe0a8", cover: "long", hair: "#b8803c", beard: undefined, skin: "#f0be90", scale: 1.06 }); break;
  }
  if (styles.size > 4000) styles.clear();
  styles.set(key, s);
  return s;
}

const GOLD = "#e8bc5c";
const lean = (p: P[], k: number): P[] => (k ? p.map(([a, b]) => [a - b * k, b]) : p);

function head(x: Ctx, a: number, b: number, tilt: number, s: Style, l: Light, simple: boolean) {
  const [lit, mid, dark] = tones(s.cloth, l), skin = tones(s.skin, l), hair = tones(s.hair, l)[1];
  x.save(); x.translate(a, b); x.rotate(tilt);
  if (s.cover === "long") shape(x, [[-6, -23], [9, -19], [12, -10], [2, -9], [-4, 4], [-3, 24], [-14, 32], [-22, 18], [-20, -8]], hair);
  oval(x, 0, 0, 14.5, 18.5, across(x, -14, 15, skin[2], skin[1], skin[0]), 0.16);
  poly(x, [[12, -4], [20, 6], [11, 9]], skin[0]);
  if (!simple) { oval(x, 8.5, -2.5, 1.5, 2, "#2a1420"); line(x, [[5, -7.5], [9, -8.5], [12, -7]], hair, 1.6); }
  if (s.beard) {
    const c = tones(s.beard, l), old = s.beard === "#d8d0c8" || s.beard === "#b8aca0";
    shape(x, [[-13, 8], [-2, 11], [6, 8], [13, 9], [14, 22], [old ? 9 : 5, old ? 50 : 36], [-10, 30]], across(x, -14, 15, c[2], c[1], c[0]));
    if (!simple) line(x, [[4, 9], [9, 8], [13, 10]], c[2], 1.6);
  } else if (!simple) line(x, [[8, 10], [11, 10.5], [13, 9.5]], "#8a3f34", 1.6);
  const g = across(x, -28, 18, dark, mid, lit);
  switch (s.cover) {
    case "veil": shape(x, [[-15, 16], [-24, -10], [-13, -28], [3, -27], [13, -15], [2, -16], [-7, -3], [-6, 18], [-2, 36], [-22, 40]], g); if (!simple) line(x, [[-22, -10], [-12, -27], [3, -26], [12, -16]], alpha(l.rim, 0.65), 2); break;
    case "scarf": shape(x, [[-18, 32], [-28, 4], [-20, -20], [-2, -26], [14, -16], [15, -7], [-2, -10], [-10, 4], [-11, 28]], g); line(x, [[-23, -12], [-4, -16], [14, -9]], tones(s.cloak, l)[1], 4); break;
    case "turban": shape(x, [[-19, -4], [-25, -18], [-13, -33], [5, -35], [19, -24], [18, -9], [-2, -12]], g); if (!simple) { line(x, [[-22, -14], [0, -24], [18, -17]], alpha(l.rim, 0.55), 2); line(x, [[-14, -29], [4, -30], [18, -13]], alpha(l.rim, 0.35), 1.6); } break;
    case "crown": {
      shape(x, [[-17, 24], [-22, -6], [-14, -20], [2, -22], [14, -14], [0, -11], [-8, 2], [-9, 26]], g);
      const c = tones(GOLD, l); poly(x, [[-19, -12], [-21, -36], [-11, -24], [-2, -42], [7, -25], [17, -36], [15, -12], [-2, -16]], across(x, -20, 17, c[1], c[0], "#fff0b8")); if (!simple) for (const q of [-12, -2, 8]) oval(x, q, -20, 2.4, 2.4, ["#d8304a", "#3a8ad8", "#3ab070"][(q + 12) / 10]);
      break;
    }
    case "nemes": shape(x, [[-16, 38], [-27, 20], [-24, -12], [-10, -25], [7, -24], [15, -12], [3, -13], [-6, 0], [-4, 38]], g); for (let i = 0; i < 5; i++) line(x, [[-26 + i * 0.6, 14 - i * 9], [-14, 12 - i * 8], [-6, 8 - i * 6]], tones(GOLD, l)[0], 2.4); line(x, [[-22, -14], [0, -19], [15, -12]], tones(GOLD, l)[0], 4); oval(x, 13, -18, 3, 5, GOLD); break;
    case "helmet": { const c = tones(s.cloth, l); shape(x, [[-17, 14], [-20, -8], [-12, -23], [3, -27], [15, -16], [17, -7], [2, -9], [-5, 0], [-6, 16]], across(x, -20, 17, c[2], c[1], c[0], "#fff0c8")); shape(x, [[-22, 0], [-26, -24], [-10, -40], [10, -36], [6, -27], [-10, -25], [-17, -10]], tones("#b03028", l)[1]); break; }
    case "mitre": shape(x, [[-18, -5], [-20, -22], [-10, -40], [6, -40], [16, -24], [15, -9], [-2, -12]], g); line(x, [[-18, -10], [-2, -15], [15, -11]], tones(GOLD, l)[0], 5); break;
    case "wrap": shape(x, [[-17, 4], [-21, -14], [-8, -25], [9, -22], [16, -9], [-2, -11], [-8, 4]], g); break;
    default: shape(x, [[-14, 8], [-19, -8], [-13, -22], [2, -25], [13, -17], [13, -9], [4, -13], [-5, -9], [-7, 6]], hair);
  }
  if (!simple && s.cover !== "veil") line(x, [[14, -5], [19.5, 5]], alpha(l.rim, 0.55), 1.6);
  x.restore();
}

/** A sleeved arm from the shoulder to the hand. */
function arm(x: Ctx, sx: number, sy: number, hx: number, hy: number, c: [string, string, string], skin: string, l: Light) {
  const dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  const ex = sx + dx * 0.55 + (dy < 0 ? 5 : 0), ey = sy + dy * 0.55 + 7;
  oval(x, hx + (dx / d) * 5, hy + (dy / d) * 5, 7.4, 6.4, skin, Math.atan2(dy, dx));
  // the cuff hangs down whichever way the arm points
  shape(x, [[sx + nx * 11, sy + ny * 11], [sx - nx * 11, sy - ny * 11], [ex - nx * 9, ey - ny * 9 - 3], [hx - nx * 6, hy - ny * 6 - 1], [hx + nx * 5, hy + ny * 5 + 5], [ex + nx * 8, ey + ny * 8 + 12]], blend(c[1], c[0], 0.4));
  line(x, [[sx - nx * 9, sy - ny * 9], [ex - nx * 8, ey - ny * 8 - 3], [hx - nx * 5, hy - ny * 5 - 1]], alpha(l.rim, 0.5), 2);
}

export function baby(x: Ctx, a: number, b: number, l: Light, s = 1) {
  x.save(); x.translate(a, b); x.scale(s, s);
  const c = tones("#fff6e2", l), k = tones("#f3bb8c", l);
  shape(x, [[-30, 5], [-26, -11], [-4, -18], [24, -14], [42, -4], [38, 8], [0, 11]], vertical(x, -18, 11, c[0], c[1], blend(c[1], c[2], 0.5)));
  line(x, [[-4, -16], [4, -3], [0, 9]], alpha("#b07a50", 0.6), 2.2); line(x, [[17, -15], [25, -4], [21, 9]], alpha("#b07a50", 0.6), 2.2);
  oval(x, -30, -10, 12, 12, k[0]); line(x, [[-41, -14], [-33, -23], [-22, -19]], tones("#8a5636", l)[1], 4); line(x, [[-34, -8], [-31, -6], [-28, -8]], "#7a3d28", 1.6);
  x.restore();
}

function held(x: Ctx, what: Person["hold"], a: number, b: number, l: Light, t: number, seed: number) {
  const g = tones(GOLD, l);
  switch (what) {
    case "baby": baby(x, a - 6, b - 8, l, 0.82); break;
    case "scroll": { const c = tones("#f0dcb0", l); box(x, a - 6, b - 26, 34, 40, across(x, a - 6, a + 28, c[1], c[0]), 3); for (let i = 0; i < 5; i++) box(x, a, b - 19 + i * 6, 21 - (i % 2) * 6, 1.6, "#7a5238"); for (const y of [-29, 12]) box(x, a - 10, b + y, 42, 6, tones("#8a5230", l)[0], 3); break; }
    case "jar": case "none": break;
    case "tablets": { const c = tones("#b8a890", l); glow(x, a + 10, b - 18, 70, 0.4, "#ffe6a8"); for (const q of [0, 25]) { box(x, a - 8 + q, b - 40, 23, 50, across(x, a - 8 + q, a + 15 + q, c[1], c[0]), 9); for (let i = 0; i < 5; i++) box(x, a - 4 + q, b - 30 + i * 7, 15 - (i % 2) * 4, 1.8, "rgba(40,24,30,.6)"); } break; }
    case "sack": shape(x, [[a - 16, b + 14], [a - 20, b - 8], [a - 6, b - 28], [a + 12, b - 28], [a + 24, b - 6], [a + 18, b + 14]], tones("#b08a58", l)[1]); line(x, [[a - 6, b - 22], [a + 4, b - 20], [a + 13, b - 22]], tones("#6a4a30", l)[1], 3); break;
    case "gift": { const k = seed % 3; box(x, a - 9, b - 16, 28, 24, across(x, a - 9, a + 19, g[1], g[0]), 4); shape(x, [[a - 10, b - 17], [a + 5, b - 34], [a + 20, b - 17]], g[0]); oval(x, a + 5, b - 31, 3.4, 3.4, "#fff0b8"); oval(x, a + 5, b - 4, 4, 4, ["#d8304a", "#3a8ad8", "#3ab070"][k]); glow(x, a + 5, b - 14, 46, 0.4, "#ffe2a0"); break; }
    case "lamb": at(x, a + 2, b + 20, 0.6, () => { const c = tones("#f0e4d4", l); shape(x, [[-34, -8], [-30, -34], [0, -42], [30, -34], [34, -10], [0, -2]], c[1]); oval(x, 38, -36, 11, 8, c[0], 0.5); }); break;
    case "bread": oval(x, a + 6, b - 5, 17, 9, tones("#c8884a", l)[0]); line(x, [[a - 4, b - 9], [a + 6, b - 12], [a + 17, b - 8]], alpha(l.rim, 0.7), 2); break;
    case "basket": shape(x, [[a - 20, b - 12], [a + 26, b - 12], [a + 19, b + 14], [a - 13, b + 14]], tones("#a87a40", l)[1]); line(x, [[a - 20, b - 12], [a + 3, b - 9], [a + 26, b - 12]], tones("#d8a860", l)[0], 4); break;
    case "harp": { line(x, [[a - 12, b + 34], [a - 20, b - 20], [a - 8, b - 46]], g[1], 7); line(x, [[a - 8, b - 46], [a + 12, b - 34], [a + 34, b - 44]], g[0], 6); line(x, [[a - 12, b + 34], [a + 16, b + 8], [a + 34, b - 44]], g[1], 6); for (let i = 0; i < 6; i++) { const q = Math.sin(t * 14 + i) * 0.8; line(x, [[a - 12 + i * 7 + q, b + 26 - i * 9], [a - 9 + i * 7 + q, b - 38]], "rgba(255,240,200,.75)", 1.2); } break; }
    case "net": for (let i = 0; i < 6; i++) { line(x, [[a - 4 + i * 5, b], [a - 14 + i * 12, b + 34], [a - 18 + i * 14, b + 74]], alpha(l.rim, 0.5), 1.4); line(x, [[a - 6 - i * 2, b + 12 * i], [a + 14, b + 6 + 13 * i], [a + 28 + i * 4, b + 12 * i]], alpha(l.rim, 0.45), 1.4); } break;
  }
}

function blade(x: Ctx, a: number, b: number, rot: number, l: Light) {
  x.save(); x.translate(a, b); x.rotate(rot); poly(x, [[-4, -10], [4, -10], [3, -86], [0, -98], [-3, -86]], across(x, -4, 4, "#8a94a8", "#f4f8ff")); box(x, -13, -13, 26, 5, tones(GOLD, l)[0], 2); box(x, -3, -10, 6, 20, "#5a3428", 2); glow(x, 0, -70, 34, 0.3, "#eaf2ff"); x.restore();
}

/** Feathered wings, opening and closing slowly behind the shoulders. */
function wings(x: Ctx, t: number, l: Light, a = 0, b = -160) {
  const beat = Math.sin(t * 1.5) * 0.08;
  for (const q of [-1, 1]) {
    x.save(); x.translate(a + q * 8, b); x.scale(q, 1); x.rotate(beat);
    // long flight feathers hang from the arm of the wing; shorter rows cover their roots
    for (let row = 0; row < 3; row++) for (let i = 0; i < 11; i++) {
      const k = i / 10, u = 8 + k * 104 - row * 4, v = -k * 78 + 46 * Math.sin(k * 2.2) * -0.4 + row * -5, len = (62 + 74 * Math.sin(0.5 + k * 1.9)) * (1 - row * 0.3), an = 1.62 - k * 1.05 - beat * k;
      x.save(); x.translate(u, v); x.rotate(an); x.fillStyle = across(x, 0, len, blend("#ffe9c4", l.shade, 0.06 + (2 - row) * 0.07), blend("#ffffff", l.rim, 0.24 - row * 0.08), "#fffaf0"); x.beginPath(); x.moveTo(-4, -7); x.bezierCurveTo(len * 0.5, -14, len * 0.95, -11, len, 0); x.bezierCurveTo(len * 0.95, 11, len * 0.5, 13, -4, 8); x.fill(); x.strokeStyle = "rgba(180,120,84,.3)"; x.lineWidth = 1.3; x.stroke(); x.restore();
    }
    line(x, [[0, 6], [30, -36], [70, -78], [112, -100], [122, -88]], "#fffaf0", 13); line(x, [[2, 0], [30, -42], [70, -84], [112, -105]], alpha(l.rim, 0.7), 2.4);
    x.restore();
  }
}

/** Where the head of a figure is, for the camera. */
export function headHeight(role: Role, pose: Pose) {
  const k = role === "giant" ? 1.6 : role === "boy" || role === "girl" || role === "child" ? 0.67 : 1;
  const h = pose === "kneel" || pose === "pray" || pose === "plant" ? 150 : pose === "sit" || pose === "eat" || pose === "play" ? 168 : pose === "bow" ? 120 : pose === "lie" || pose === "sleep" || pose === "dead" ? 40 : 200;
  return h * k + (role === "angel" ? 50 : 0);
}

export function person(x: Ctx, p: Person) {
  const s = styleOf(p.role, p.seed), l = p.light, simple = !!p.simple;
  // everyone breathes and shifts at their own pace
  const off = (p.seed % 97) / 7, t = p.t + off, breath = Math.sin(t * 1.5), sway = Math.sin(t * 0.7) * 0.01;
  x.save(); x.scale(s.scale, s.scale);
  if (p.role === "angel") return angel(x, p, s, t);
  const lying = p.pose === "lie" || p.pose === "sleep" || p.pose === "dead";
  if (lying) {
    const c = tones(s.robe, l), q = p.pose === "dead" ? 0 : breath * 1.6;
    oval(x, 6, 6, 128, 12, alpha("#08040f", 0.4)); box(x, -118, -8, 236, 14, tones("#8a6a4a", l)[1], 6);
    shape(x, [[-74, -6], [-70, -34], [-30, -44 - q], [30, -40 - q], [84, -30], [114, -32], [118, -8], [20, -4]], vertical(x, -44, 0, c[0], c[1], c[2]));
    line(x, [[-68, -34], [-30, -43 - q], [30, -39 - q], [84, -29], [112, -31]], alpha(l.rim, 0.6), 2.6); line(x, [[-10, -38 - q], [6, -20], [2, -6]], alpha(c[2], 0.8), 2.5);
    box(x, -116, -20, 40, 14, tones("#d8c8b0", l)[1], 6);
    x.save(); x.translate(-90, -30); x.rotate(-1.35); head(x, 0, 0, 0, s, l, true); x.restore();
    x.restore(); return;
  }
  const robe = tones(s.robe, l), cloak = tones(s.cloak, l), skin = tones(s.skin, l)[0];
  const fold = alpha(blend(s.robe, "#0c0618", 0.8), 0.42), rim = alpha(l.rim, 0.72);
  const walks = (p.pose === "walk" || p.pose === "run" || p.pose === "lead" || (p.pose === "carry" && p.moving)) && p.moving;
  const rate = p.pose === "run" ? 8.4 : 4.4, step = walks ? Math.sin(t * rate) : 0;
  if (walks) x.translate(0, -Math.abs(Math.cos(t * rate)) * (p.pose === "run" ? 6 : 2.6));
  if (p.pose === "dance") { x.translate(Math.sin(t * 2.6) * 10, -Math.abs(Math.sin(t * 5.2)) * 9); x.rotate(Math.sin(t * 2.6) * 0.07); }
  if (p.pose === "cheer") x.translate(0, -Math.abs(Math.sin(t * 3.4)) * 4);
  x.fillStyle = "rgba(8,4,16,.34)"; x.beginPath(); x.ellipse(-4, 4, 58, 8, 0, 0, TAU); x.fill();

  const low = p.pose === "kneel" || p.pose === "pray" || p.pose === "plant";
  const seated = p.pose === "sit" || p.pose === "eat" || p.pose === "play";
  const back = across(x, -56, 44, cloak[2], cloak[1], blend(cloak[1], cloak[0], 0.5)), body = across(x, -46, 46, robe[2], robe[1], robe[0]);
  let hx = 8, hy = -200, tilt = sway * 2, sx = 9, sy = -160;
  let k = sway + (p.pose === "run" ? 0.13 : walks ? 0.04 : p.pose === "bow" ? 0.36 : p.pose === "hug" ? 0.09 : p.pose === "weep" ? 0.08 : p.pose === "fight" || p.pose === "throw" ? 0.08 + 0.05 * Math.sin(t * 3) : p.pose === "build" ? 0.12 : 0);

  if (low) {
    // kneeling
    if (p.pose === "plant") k += 0.14 + 0.05 * Math.sin(t * 1.4);
    hx = 12; hy = -150; sx = 8; sy = -112; tilt = p.pose === "pray" ? 0.26 + 0.03 * breath : 0.1 + sway;
    shape(x, lean([[-74, 0], [-66, -22], [-44, -50], [-32, -92], [-14, -124 - breath], [16, -124 - breath], [30, -100], [36, -66], [54, -34], [62, 0], [0, 4]], k), body);
    shape(x, lean([[-80, 2], [-70, -26], [-52, -62], [-40, -108], [-26, -136], [-6, -138], [2, -124], [-8, -92], [-18, -50], [-34, 0]], k), back);
    if (!simple) { line(x, lean([[14, -90], [24, -50], [22, -6]], k), fold, 3); line(x, lean([[-34, -92], [-46, -44], [-60, -6]], k), fold, 3); }
    line(x, lean([[17, -124], [30, -100], [36, -66], [54, -34], [62, -2]], k), rim, 2.8);
  } else if (seated) {
    hx = 6; hy = -168; sx = 4; sy = -128; tilt = 0.04 + sway * 2;
    const seat = tones("#8a6a54", l); box(x, -50, -58, 74, 60, across(x, -50, 24, seat[2], seat[1]), 6);
    shape(x, lean([[-44, -44], [-42, -90], [-30, -132], [-12, -146 - breath], [14, -144 - breath], [26, -118], [28, -82], [60, -74], [70, -54], [66, -20], [70, 2], [26, 4], [22, -34], [-20, -36]], k), body);
    shape(x, lean([[-50, -30], [-50, -90], [-36, -138], [-16, -150], [0, -148], [-8, -110], [-14, -70], [-18, -30]], k), back);
    if (!simple) { line(x, [[28, -82], [16, -64], [22, -40]], fold, 3); line(x, [[50, -70], [48, -36], [50, 0]], fold, 3); }
    line(x, lean([[15, -143], [26, -118], [28, -82], [60, -74], [70, -54], [66, -20], [69, 0]], k), rim, 2.8);
  } else {
    if (p.pose === "bow") { hx = 8; hy = -176; sy = -150; tilt = 0.5; }
    // feet under the hem
    const shoe = tones("#5a3424", l)[1]; oval(x, 12 + step * 24, -3 - Math.max(0, Math.cos(t * rate)) * (walks ? 6 : 0), 13, 5, shoe); oval(x, -10 - step * 24, -3 - Math.max(0, -Math.cos(t * rate)) * (walks ? 6 : 0), 13, 5, shoe);
    const h = step * 9, w = Math.abs(step) * 10, b = breath * 1.2;
    shape(x, lean([[-42 - w, -3], [-40 - h * 0.4, -60], [-34, -130], [-20, -174 - b], [10, -176 - b], [23, -150], [27, -90], [34 + h * 0.4, -40], [38 + w, -3], [0 + h, 1]], k), body);
    if (p.role === "soldier" || p.role === "giant") { const c = tones("#9a7440", l); shape(x, lean([[-28, -104], [-30, -146], [-17, -174], [10, -174], [23, -148], [25, -104], [0, -98]], k), across(x, -30, 26, c[2], c[1], c[0])); for (let i = 0; i < 4; i++) line(x, lean([[-28, -112 - i * 14], [0, -107 - i * 14], [24, -112 - i * 14]], k), alpha("#2a1410", 0.5), 2); for (let i = 0; i < 6; i++) box(x, -27 + i * 9 - (-98 * k), -102, 7, 34, i % 2 ? c[1] : c[2], 2); }
    if (p.role === "priest") { const g = tones(GOLD, l)[0]; shape(x, lean([[-14, -70], [-16, -150], [16, -152], [24, -100], [27, -70], [4, -64]], k), tones("#2f5590", l)[1]); box(x, -1 + 138 * k, -146, 22, 26, g, 3); for (let i = 0; i < 6; i++) oval(x, 5 + 134 * k + (i % 2) * 11, -139 + Math.floor(i / 2) * 7, 2.6, 2.6, ["#d8304a", "#3a8ad8", "#3ab070"][i % 3]); line(x, lean([[-32, -100], [-2, -94], [25, -100]], k), g, 4); }
    const flow = walks ? 8 + step * 5 : Math.sin(t * 0.9) * 2;
    shape(x, lean([[-48 - w - flow, -2], [-46 - flow * 0.6, -70], [-40, -140], [-24, -180 - b], [-4, -181 - b], [-11, -130], [-15, -70], [-20 - flow * 0.4, -2]], k), back);
    if (p.role === "jesus" && !simple) shape(x, lean([[-26, -178], [-6, -182], [14, -140], [27, -96], [30, -74], [8, -96], [-14, -140]], k), across(x, -26, 30, cloak[1], cloak[0]));
    if (!simple) { line(x, lean([[-2, -110], [4 + h * 0.4, -60], [5 + h * 0.8, -6]], k), fold, 3); line(x, lean([[14, -100], [20 + h * 0.4, -50], [22 + h * 0.8, -6]], k), fold, 2.4); line(x, lean([[-24, -120], [-30, -60], [-32 - w, -8]], k), fold, 2.6); if (p.role !== "priest" && p.role !== "soldier" && p.role !== "giant") line(x, lean([[-30, -103], [-2, -98], [25, -104]], k), cloak[1], 5); }
    if (p.role === "king" || p.role === "queen" || p.role === "pharaoh") line(x, lean([[-20, -174], [0, -160], [18, -168]], k), tones(GOLD, l)[0], 7);
    line(x, lean([[11, -175], [23, -150], [27, -90], [34 + h * 0.4, -40], [38 + w, -4]], k), rim, 3);
  }
  // shoulders and head move with the lean
  hx -= hy * k * 0.96; sx -= sy * k;
  if (p.pose === "weep") { tilt = 0.5 + Math.sin(t * 2.4) * 0.04; hx += 6; hy += 8; }
  if (p.pose === "look" || p.pose === "cheer") tilt = -0.16 + sway * 2;
  if (p.pose === "teach" || p.pose === "point") tilt += Math.sin(t * 1.1) * 0.035;
  if (p.role === "jesus") { glow(x, hx - 2, hy - 2, 82, 0.5 + 0.05 * breath, "#ffe6a8"); glow(x, hx - 2, hy - 2, 40, 0.5, "#fff4d0"); }
  head(x, hx, hy, tilt, s, l, simple);

  // hands
  const hand = (ax: number, ay: number) => arm(x, sx, sy, sx + ax, sy + ay, robe, skin, l);
  const wave = Math.sin(t * 1.2), hold = p.hold;
  const staff = p.role === "shepherd" || p.role === "prophet" || p.pose === "lead" || (p.pose === "walk" && p.role !== "soldier" && p.seed % 3 === 0);
  if (hold && hold !== "none" && hold !== "jar" && !["point", "fight", "throw"].includes(p.pose)) {
    held(x, hold, sx + 34, sy + 34 + breath, l, t, p.seed); hand(38, 38 + breath); x.restore(); return;
  }
  switch (p.pose) {
    case "pray": hand(36, 6 + breath); line(x, [[sx + 40, sy + 4 + breath], [sx + 47, sy - 10 + breath]], skin, 7); break;
    case "kneel": hand(40, 14 + wave * 2); break;
    case "weep": hand(hx - sx + 9, hy - sy + 14); break;
    case "point": hand(60, -20 + wave * 3); line(x, [[sx + 66, sy - 22 + wave * 3], [sx + 78, sy - 26 + wave * 3]], skin, 4.5); break;
    case "teach": hand(42 + wave * 5, -28 - wave * 8); break;
    case "reach": hand(56, 2 + wave * 4); hand(48, 16 + wave * 3); break;
    case "hug": hand(48, 8 + wave); break;
    case "cheer": case "dance": { const q = Math.sin(t * 3.4) * 8; hand(28, -68 - q); arm(x, sx - 18, sy - 2, sx - 38, sy - 60 + q, robe, skin, l); break; }
    case "throw": { const q = t * 5.2; hand(20, -62); line(x, [[sx + 22, sy - 66], [sx + 22 + Math.cos(q) * 44, sy - 72 + Math.sin(q) * 16]], "#6a4a34", 2.4); oval(x, sx + 22 + Math.cos(q) * 46, sy - 72 + Math.sin(q) * 17, 6, 5, "#a89a90"); break; }
    case "fight": { const q = Math.sin(t * 3); blade(x, sx + 42 - q * 6, sy - 26 - q * 12, 0.5 + q * 0.5, l); hand(40 - q * 6, -26 - q * 12); break; }
    case "build": { const q = Math.pow(Math.max(0, Math.sin(t * 3.2)), 2); x.save(); x.translate(sx + 42, sy + 8 - q * 46); x.rotate(0.9 - q * 1.1); box(x, -3, -34, 6, 38, tones("#7a5030", l)[1], 2); box(x, -13, -44, 26, 13, "#8a8f9c", 2); x.restore(); hand(38, 10 - q * 46); break; }
    case "eat": hand(hx - sx + 16 + 8 * Math.max(0, wave), hy - sy + 16 + 26 * Math.max(0, wave)); break;
    case "plant": { hand(44, 34 + wave * 5); for (let i = 0; i < 6; i++) { const q = (t * 0.9 + i / 6) % 1; oval(x, sx + 48 + i * 4 - 8, sy + 40 + q * 58, 2, 2, "#f0d080"); } break; }
    case "play": held(x, "harp", sx + 38, sy + 26, l, t, p.seed); hand(38 + wave * 5, 14 + Math.sin(t * 5) * 7); break;
    case "carry": { const c = tones("#b0683e", l); shape(x, [[sx + 22, sy + 12], [sx + 26, sy - 14], [sx + 34, sy - 26], [sx + 46, sy - 26], [sx + 54, sy - 14], [sx + 58, sy + 12], [sx + 40, sy + 26]], across(x, sx + 20, sx + 58, c[2], c[1], c[0])); hand(40, 24); break; }
    case "look": if (p.seed % 2) hand(26, 30 + wave * 2); else hand(30, -4 + wave * 4); break;
    default:
      if (staff) {
        const q = walks ? step * 7 : 0, wood = tones("#6a4226", l);
        line(x, [[sx + 40 + q, 0], [sx + 38 + q, -110], [sx + 36 + q, -206]], wood[1], 6); line(x, [[sx + 42 + q, 0], [sx + 40 + q, -110], [sx + 38 + q, -204]], alpha(l.rim, 0.5), 1.8);
        if (p.role === "shepherd" || p.role === "joseph" || p.role === "prophet") line(x, [[sx + 36 + q, -206], [sx + 43 + q, -226], [sx + 58 + q, -221], [sx + 57 + q, -207]], wood[1], 6);
        hand(36 + q, 22);
      } else if (p.role === "soldier" || p.role === "giant") {
        line(x, [[sx + 36, 0], [sx + 36, -250]], tones("#7a5030", l)[1], 5); poly(x, [[sx + 29, -248], [sx + 36, -282], [sx + 43, -248]], "#dfe6f2"); hand(33, 26);
        const c = tones("#a83a30", l); oval(x, sx - 26, -104, 27, 40, across(x, sx - 54, sx, c[2], c[1], c[0])); oval(x, sx - 26, -104, 8, 11, tones(GOLD, l)[0]);
      } else if (p.role === "king" && p.pose !== "sit") { line(x, [[sx + 36, -78], [sx + 42, -196]], tones(GOLD, l)[0], 5); oval(x, sx + 42, -200, 8, 8, "#fff0b8"); hand(36, 30); }
      else if (walks) hand(24 + step * 14, 44);
      else hand(26, 34 + breath);
  }
  x.restore();
}

function angel(x: Ctx, p: Person, s: Style, t: number) {
  const l = p.light, rise = -34 + Math.sin(t * 1.1) * 7;
  x.translate(0, rise);
  glow(x, 0, -150, 330, 0.4 + 0.05 * Math.sin(t * 1.7), "#ffd488"); glow(x, 0, -170, 170, 0.22, "#ffe2a4");
  wings(x, t, l);
  const w = Math.sin(t * 1.3) * 8, v = Math.cos(t * 1.1) * 7, g = across(x, -50, 50, "#e8c48c", "#fff4dc", "#fffdf4");
  shape(x, [[-20, -172], [14, -174], [27, -146], [27, -96], [44 + v * 0.4, -40], [40 + v, 14], [14 + w, 4], [-12 + v, 22], [-34 + w, 6], [-62 + w, 20], [-46, -40], [-32, -96], [-32, -146]], g);
  for (const q of [-22, -4, 14]) line(x, [[q * 0.5, -100], [q + w * 0.3, -50], [q * 1.5 + w, 0]], "rgba(176,116,70,.34)", 2.6);
  line(x, [[-31, -104], [-2, -98], [26, -104]], GOLD, 5); line(x, [[-3, -98], [6 + v * 0.4, -70], [2 + v, -40]], GOLD, 4);
  head(x, 4, -199, 0.05 + Math.sin(t * 0.9) * 0.03, s, l, !!p.simple);
  x.strokeStyle = "rgba(255,232,160,.9)"; x.lineWidth = 3; x.beginPath(); x.ellipse(2, -227, 21, 6, -0.08, 0, TAU); x.stroke(); glow(x, 2, -227, 38, 0.6, "#ffe6a0");
  const r: [string, string, string] = ["#fffdf4", "#fff0d2", "#e0b880"], q = Math.sin(t * 1.2);
  if (p.pose === "fight") { blade(x, 52, -190 - q * 8, 0.35, l); glow(x, 70, -240, 90, 0.5, "#ffb45e"); arm(x, 12, -158, 52, -186 - q * 8, r, "#f0be90", l); }
  else if (p.hold === "scroll" || p.pose === "carry") { held(x, "scroll", 42, -120, l, t, p.seed); arm(x, 12, -158, 44, -116, r, "#f0be90", l); }
  else { arm(x, 12, -158, 62, p.pose === "point" ? -190 : -170 - q * 5, r, "#f0be90", l); if (p.pose !== "point") arm(x, -18, -158, -62, -164 - q * 5, r, "#f0be90", l); }
  x.restore();
}

/** Crowds, bands of disciples and armies, in rows with the back rows darker. */
export function group(x: Ctx, role: "crowd" | "disciples" | "army", pose: Pose, seed: number, t: number, light: Light, moving: boolean) {
  const r = random(seed), army = role === "army", n = role === "disciples" ? 6 : army ? 9 : 9;
  const back: Light = { ...light, dim: Math.min(0.7, light.dim + 0.2) };
  if (army) for (let i = 0; i < 4; i++) { const a = -110 + i * 74, w = Math.sin(t * 2 + i) * 6; line(x, [[a, -40], [a, -292]], tones("#6a4226", light)[1], 4); shape(x, [[a, -290], [a + 24, -284 + w], [a + 50, -288 - w], [a + 48, -256 - w], [a + 24, -254 + w], [a, -258]], tones(i % 2 ? "#a83a30" : "#c49a40", light)[1]); }
  for (let i = 0; i < n; i++) {
    const row = i < Math.ceil(n / 2) ? 0 : 1, m = row ? Math.floor(n / 2) : Math.ceil(n / 2), k = row ? i - Math.ceil(n / 2) : i;
    const a = (k - (m - 1) / 2) * 66 + (r() - 0.5) * 16, y = row ? 12 : -16, kind = r();
    const who: Role = army ? "soldier" : role === "disciples" ? (kind > 0.6 ? "elder" : "man") : kind > 0.62 ? "woman" : kind > 0.5 ? "elder" : kind > 0.4 ? "youth" : kind > 0.3 && row ? "boy" : "man";
    at(x, a, y, (row ? 0.94 : 0.9) * (0.95 + r() * 0.1), () => person(x, { role: who, pose: pose === "stand" ? (army ? "stand" : "look") : pose, seed: seed + i * 37, t, light: row ? light : back, simple: true, moving }), !army && !moving && a > 60);
  }
}
