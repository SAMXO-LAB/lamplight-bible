import { Group, type Mesh } from "three";
import type { AnyProp } from "@/components/story/cartoon/vocab";
import { random } from "../painted/brush";
import type { Light } from "../painted/light";
import { mixHex } from "./nature";
import { GOLD, Shape, type Stuff, type V3 } from "./shape";
import { build } from "./studio";

/** The animals of the 3D films. Each stands at the origin and looks along +z. */
export interface Beast { g: Group; /** What a rider sits on. */ body: Group; w: number; h: number; seat: number; move: (t: number, walking: boolean) => void }

interface Kind {
  /** Height of the back, length of the body and its thickness, in metres. */
  h: number; long: number; fat: number;
  coat: string; belly?: string; leg?: string;
  /** Where the head is, from the shoulders: up and forward. */
  neck: [up: number, out: number, thick: number]; head: [long: number, thick: number];
  muzzle?: string; ears: [size: number, up: number]; tail: "tuft" | "bush" | "stub" | "curl" | "horse"; hoof?: string;
  horns?: "ram" | "goat" | "ox" | "deer"; mane?: string; wool?: boolean; hump?: boolean; spots?: string; beard?: boolean; legs: number; snout?: boolean; fangs?: boolean;
}
const KINDS: Partial<Record<string, Kind>> = {
  sheep: { h: 0.62, long: 0.72, fat: 0.25, coat: "#f2ead8", leg: "#5a4a40", neck: [0.16, 0.16, 0.12], head: [0.2, 0.085], muzzle: "#5a4a40", ears: [0.09, -0.2], tail: "stub", wool: true, legs: 0.036 },
  lamb: { h: 0.4, long: 0.44, fat: 0.155, coat: "#fbf6ea", leg: "#e8d8c4", neck: [0.13, 0.09, 0.075], head: [0.15, 0.072], muzzle: "#f0d8c8", ears: [0.08, -0.15], tail: "stub", wool: true, legs: 0.026 },
  ram: { h: 0.68, long: 0.76, fat: 0.26, coat: "#e6dac0", leg: "#6a5a4c", neck: [0.18, 0.17, 0.13], head: [0.21, 0.09], muzzle: "#7a6858", ears: [0.07, -0.3], tail: "stub", wool: true, horns: "ram", legs: 0.038 },
  goat: { h: 0.68, long: 0.7, fat: 0.17, coat: "#8a6448", belly: "#d8c4a4", neck: [0.26, 0.16, 0.085], head: [0.21, 0.075], ears: [0.12, -0.3], tail: "stub", horns: "goat", beard: true, legs: 0.03, hoof: "#2c2220" },
  cow: { h: 1.18, long: 1.35, fat: 0.35, coat: "#a86a3c", belly: "#dcb890", neck: [0.14, 0.34, 0.19], head: [0.36, 0.13], muzzle: "#e8c8ac", ears: [0.16, 0], tail: "tuft", horns: "ox", legs: 0.066, hoof: "#2c2220", spots: "#f2e4cc" },
  ox: { h: 1.26, long: 1.45, fat: 0.39, coat: "#6e4a34", belly: "#8a6248", neck: [0.14, 0.34, 0.23], head: [0.37, 0.145], muzzle: "#c8a484", ears: [0.16, 0], tail: "tuft", horns: "ox", legs: 0.074, hoof: "#221a18" },
  calf: { h: 0.78, long: 0.86, fat: 0.21, coat: "#b8784a", belly: "#e4c49c", neck: [0.16, 0.2, 0.11], head: [0.25, 0.095], muzzle: "#ecd0b8", ears: [0.13, 0], tail: "tuft", legs: 0.045, hoof: "#2c2220" },
  donkey: { h: 1.08, long: 1.12, fat: 0.25, coat: "#8f8680", belly: "#d8d0c6", neck: [0.36, 0.28, 0.125], head: [0.36, 0.105], muzzle: "#efe6da", ears: [0.24, 1.15], tail: "tuft", mane: "#3c3432", legs: 0.045, hoof: "#241e1c" },
  horse: { h: 1.42, long: 1.42, fat: 0.31, coat: "#8a4f2c", neck: [0.6, 0.42, 0.155], head: [0.42, 0.12], muzzle: "#4a3024", ears: [0.13, 1.2], tail: "horse", mane: "#2c1a12", legs: 0.052, hoof: "#1c1614" },
  camel: { h: 1.7, long: 1.42, fat: 0.34, coat: "#c8985c", belly: "#b8864c", neck: [0.62, 0.78, 0.115], head: [0.36, 0.105], muzzle: "#d8b080", ears: [0.08, 0.9], tail: "tuft", hump: true, legs: 0.062, hoof: "#8a6438" },
  lion: { h: 0.92, long: 1.2, fat: 0.24, coat: "#d8a050", belly: "#ecd0a0", neck: [0.2, 0.18, 0.16], head: [0.2, 0.16], muzzle: "#f0dcb8", ears: [0.075, 0.7], tail: "tuft", mane: "#8a4a20", legs: 0.066, snout: true },
  bear: { h: 1.0, long: 1.2, fat: 0.4, coat: "#5c3c28", neck: [0.1, 0.24, 0.24], head: [0.25, 0.175], muzzle: "#b08c64", ears: [0.08, 0.8], tail: "stub", legs: 0.1, snout: true },
  pig: { h: 0.56, long: 0.86, fat: 0.25, coat: "#e8a89a", neck: [0.02, 0.16, 0.17], head: [0.2, 0.13], muzzle: "#d88a80", ears: [0.11, 0.4], tail: "curl", legs: 0.045, hoof: "#5a3c38", snout: true },
  deer: { h: 1.0, long: 0.95, fat: 0.19, coat: "#b47844", belly: "#f0dcbc", neck: [0.46, 0.22, 0.08], head: [0.26, 0.08], muzzle: "#f0dcbc", ears: [0.15, 0.5], tail: "stub", horns: "deer", legs: 0.03, hoof: "#241c1a", spots: "#f4e4c8" },
  wolf: { h: 0.78, long: 0.9, fat: 0.185, coat: "#7c7c84", belly: "#c8c4c0", neck: [0.17, 0.16, 0.13], head: [0.23, 0.115], muzzle: "#b8b2ae", ears: [0.11, 1.2], tail: "bush", legs: 0.04, snout: true, fangs: true },
  dog: { h: 0.62, long: 0.72, fat: 0.145, coat: "#c08a50", belly: "#ecd4ac", neck: [0.17, 0.12, 0.085], head: [0.18, 0.1], muzzle: "#ecd4ac", ears: [0.11, -0.6], tail: "curl", legs: 0.033, snout: true },
  fox: { h: 0.46, long: 0.62, fat: 0.115, coat: "#d8702c", belly: "#fbf0e0", neck: [0.12, 0.1, 0.075], head: [0.18, 0.088], muzzle: "#fbf0e0", ears: [0.11, 1.2], tail: "bush", legs: 0.024, leg: "#3a2620", snout: true },
  leopard: { h: 0.76, long: 1.05, fat: 0.17, coat: "#e0a850", belly: "#f4e2c0", neck: [0.12, 0.16, 0.12], head: [0.155, 0.12], muzzle: "#f4e6cc", ears: [0.06, 0.8], tail: "tuft", spots: "#3a2618", legs: 0.045, snout: true },
};

const EYE: Stuff = ["#140c0a", 0.12];

function quad(name: string, k: Kind, seed: number, o: { cloth?: string; golden?: boolean }): Beast {
  const g = new Group(), body = new Group(), head = new Group(), tail = new Group(), legs: { up: Group; low: Group; ph: number }[] = [], r = random(seed * 5 + 3);
  g.add(body);
  const tone = o.golden ? GOLD : ([mixHex(k.coat, r() > 0.5 ? "#ffffff" : "#3a2418", r() * 0.1), k.wool ? 0.97 : 0.8] as Stuff), under: Stuff = o.golden ? GOLD : [k.belly ?? k.coat, 0.85], leg: Stuff = o.golden ? GOLD : [k.leg ?? k.coat, 0.8], muz: Stuff = o.golden ? GOLD : [k.muzzle ?? k.belly ?? k.coat, 0.6];
  const L = k.long / 2, y = k.h - k.fat, s = new Shape(), front = L * 0.82;
  // the body: chest, belly and haunches
  s.tube([[0, y + k.fat * 0.02, -L], [0, y + k.fat * 0.08, -L * 0.72], [0, y - k.fat * 0.03, -L * 0.1], [0, y, L * 0.55], [0, y + k.fat * 0.08, L * 0.98]], [k.fat * 0.45, k.fat * 0.92, k.fat * 0.98, k.fat * 1.02, k.fat * 0.52], tone, { round: 6, seg: 22, flat: 1 });
  s.ball([k.fat * 0.5, k.fat * 0.5, k.fat * 0.4], tone, { at: [0, y + k.fat * 0.02, -L] });
  if (k.belly && !k.wool) s.ball([k.fat * 0.8, k.fat * 0.5, L * 0.85], under, { at: [0, y - k.fat * 0.58, 0], seg: 20 });
  if (k.wool) { const n = 110; for (let i = 0; i < n; i++) { const u = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - u * u); s.ball(k.fat * (0.27 + 0.08 * r()), [mixHex(k.coat, "#d8c8a8", r() * 0.35), 0.98], { at: [Math.cos(a) * q * k.fat * 0.93, y + Math.sin(a) * q * k.fat * 0.93, u * (L * 0.98)], seg: 9 }); } }
  if (k.hump) s.ball([k.fat * 0.72, k.fat * 1.15, L * 0.42], o.cloth ? [o.cloth, 0.93] : tone, { at: [0, y + k.fat * 0.95, -L * 0.12], seg: 22 });
  if (k.spots) for (let i = 0; i < (name === "leopard" ? 60 : name === "deer" ? 26 : 7); i++) { const a = (r() * 1.3 - 0.65) * Math.PI, z = (r() * 2 - 1) * L * 0.85, q = name === "leopard" ? 0.034 : name === "deer" ? 0.022 : 0.13 + r() * 0.1, R = k.fat * (name === "cow" ? 0.93 : 0.97); s.ball([q, q * 0.22, q * (0.8 + r() * 0.5)], [k.spots, 0.85], { at: [Math.sin(a) * R, y + Math.cos(a) * R, z], rot: [0, 0, -a], seg: 14 }); }
  if (o.cloth) { // a saddle cloth with a gold edge and tassels
    const top = y + k.fat * 1.04, H = k.hump ? k.fat * 1.2 : 0; s.turn([[k.fat * 1.06, 0], [k.fat * 1.08, L * 0.95]], [o.cloth, 0.93], { at: [0, y, -L * 0.6], rot: [Math.PI / 2, 0, 0], arc: [0.22, 0.78], seg: 26, close: false }); for (const z of [-L * 0.6, L * 0.35]) s.turn([[k.fat * 1.085, 0], [k.fat * 1.1, 0.045]], GOLD, { at: [0, y, z], rot: [Math.PI / 2, 0, 0], arc: [0.22, 0.78], seg: 26, close: false });
    if (H) { for (const u of [0.3, 0.64]) { const q = Math.sqrt(1 - u * u) * 1.02; s.tube(Array.from({ length: 20 }, (_, i) => [Math.cos(i * 0.31416) * k.fat * 0.72 * q, y + k.fat * (0.95 + 1.15 * u), -L * 0.12 + Math.sin(i * 0.31416) * L * 0.42 * q] as V3), 0.017, GOLD, { loop: true, round: 1, seg: 6 }); } } else s.ball([k.fat * 0.75, k.fat * 0.3, L * 0.42], [mixHex(o.cloth, "#ffffff", 0.15), 0.93], { at: [0, top, -L * 0.12], seg: 20 }); for (const q of [-1, 1]) for (let i = 0; i < 4; i++) s.ball([0.025, 0.05, 0.025], GOLD, { at: [q * k.fat * 1.0, y - k.fat * 0.32, -L * 0.45 + i * L * 0.24], seg: 8 });
  }
  body.add(build(s));
  // legs, bending at the knee
  const H = y - k.fat * 0.2;
  for (const z of [1, -1]) for (const x of [-1, 1]) {
    const up = new Group(), low = new Group(), a = new Shape(), b = new Shape(), t = k.legs, mid = H * 0.52, bend = z < 0 ? 0.05 * k.h : 0;
    a.tube([[-x * k.fat * 0.12, k.fat * 0.2, 0], [0, -mid * 0.4, bend * 0.3], [0, -mid, bend * -0.4]], [t * 1.5, t * 1.42, t * 1.02], k.wool || k.leg ? leg : tone, { round: 4, seg: 12 }).ball([k.fat * 0.34 + t * 0.4, k.fat * (z < 0 ? 0.74 : 0.62), t * 1.1 + L * (z < 0 ? 0.2 : 0.14)], tone, { at: [-x * k.fat * 0.1, k.fat * 0.16, 0], seg: 18 }).ball(t * 1.1, leg, { at: [0, -mid, bend * -0.4], seg: 12 });
    b.tube([[0, 0, 0], [0, -(H - mid) * 0.5, 0], [0, -(H - mid) + t * 0.6, 0.01]], [t * 1.0, t * 0.78, t * 0.85], leg, { round: 3, seg: 12 });
    if (k.hoof) b.post(t * 1.25, t * 1.5, [k.hoof, 0.5], { at: [0, -(H - mid), 0.012], top: t * 0.92, seg: 12 }); else b.ball([t * 1.18, t * 0.72, t * 1.45], leg, { at: [0, -(H - mid) + t * 0.62, t * 0.45], seg: 14 });
    up.position.set(x * k.fat * 0.56, H, z * (z > 0 ? front * 0.9 : L * 0.78)); low.position.set(0, -mid, bend * -0.4); up.add(build(a), low); low.add(build(b)); body.add(up); legs.push({ up, low, ph: (z > 0 ? 0 : Math.PI * 0.5) + (x > 0 ? Math.PI : 0) });
  }
  // neck and head
  const [nu, no, nt] = k.neck, [hl, ht] = k.head.map((v) => v * (k.h > 1.3 ? 1.12 : 1.2)), neck = new Shape(), h = new Shape(), base: V3 = [0, y + k.fat * 0.35, front];
  if (k.hump) neck.tube([[0, -0.1, -0.12], [0, -0.16, 0.24], [0, nu * 0.35, no * 0.72], [0, nu, no * 0.86]], [nt * 1.9, nt * 1.35, nt, nt * 0.9], tone, { round: 6, seg: 14 });
  else neck.tube([[0, -k.fat * 0.42, -k.fat * 0.9], [0, -k.fat * 0.12, -k.fat * 0.12], [0, nu * 0.45, no * 0.45], [0, nu, no]], [nt * 0.7, Math.min(nt * 1.6, k.fat * 0.86), nt * 1.3, nt * 1.02], tone, { round: 5, seg: 16 });
  if (k.wool) for (let i = 0; i < 22; i++) { const a = i * 2.4, u = i / 22; neck.ball(nt * 0.55, [mixHex(k.coat, "#d8c8a8", r() * 0.35), 0.98], { at: [Math.cos(a) * nt * 1.0, nu * u + Math.sin(a) * nt * 0.5, no * u + Math.sin(a) * nt * 0.6], seg: 8 }); }
  if (k.mane && name !== "lion") for (let i = 0; i < 12; i++) { const u = i / 11; neck.ball([nt * 0.2, nt * 0.62, nt * 0.42], [k.mane, 0.8], { at: [0, nu * u + nt * 1.05, no * u - nt * 0.6 - (1 - u) * 0.06], rot: [-0.7, 0, 0], seg: 9 }); }
  // the skull, the muzzle, the eyes and what crowns it
  const down = k.snout ? 0.12 : 0.55;
  h.ball([ht, ht * 1.02, ht * 1.08], tone, { seg: 22 }).tube([[0, 0, 0], [0, -Math.sin(down) * hl * 0.55, Math.cos(down) * hl * 0.55], [0, -Math.sin(down) * hl * 0.95, Math.cos(down) * hl * 0.95]], [ht * 0.92, ht * (k.snout ? 0.56 : 0.72), ht * (k.snout ? 0.44 : 0.6)], k.wool && !o.golden ? muz : tone, { round: 5, seg: 16 });
  const mz: V3 = [0, -Math.sin(down) * hl * 0.95, Math.cos(down) * hl * 0.95]; h.ball([ht * (k.snout ? 0.5 : 0.64), ht * (k.snout ? 0.4 : 0.54), ht * 0.5], muz, { at: mz, seg: 18 });
  if (k.snout) h.ball([ht * 0.2, ht * 0.14, ht * 0.14], name === "pig" ? muz : ["#241614", 0.3], { at: [0, mz[1] + ht * 0.22, mz[2] + ht * 0.4], seg: 12 }); for (const q of [-1, 1]) if (!k.snout || name === "pig") h.ball(ht * 0.09, ["#2c1a18", 0.6], { at: [q * ht * 0.26, mz[1] + ht * 0.1, mz[2] + ht * 0.44], seg: 8 });
  h.tube([[-ht * 0.34, mz[1] - ht * 0.14, mz[2] + ht * 0.2], [0, mz[1] - ht * 0.22, mz[2] + ht * 0.44], [ht * 0.34, mz[1] - ht * 0.14, mz[2] + ht * 0.2]], ht * 0.035, ["#3a2220", 0.7], { round: 4, seg: 5 });
  for (const q of [-1, 1]) {
    h.ball([ht * 0.23, ht * 0.27, ht * 0.2], ["#fbf6ee", 0.2], { at: [q * ht * 0.62, ht * 0.26, ht * 0.68], seg: 14 }).ball([ht * 0.17, ht * 0.21, ht * 0.14], EYE, { at: [q * ht * 0.68, ht * 0.26, ht * 0.78], seg: 14 }).ball(ht * 0.055, ["#ffffff", 0.1], { at: [q * ht * 0.7 - ht * 0.04, ht * 0.36, ht * 0.9], seg: 8 });
    h.tube(k.fangs ? [[q * ht * 0.45, ht * 0.5, ht * 0.82], [q * ht * 0.66, ht * 0.56, ht * 0.74], [q * ht * 0.84, ht * 0.46, ht * 0.56]] : [[q * ht * 0.42, ht * 0.7, ht * 0.7], [q * ht * 0.62, ht * 0.72, ht * 0.6], [q * ht * 0.8, ht * 0.54, ht * 0.5]], ht * 0.045, [mixHex(k.coat, "#20120c", 0.5), 0.8], { round: 3, seg: 5 });
    const [es, eu] = k.ears; h.ball([es * 0.5, es * 0.2, es * 0.32], tone, { at: [q * (ht * 0.8 + es * 0.42 * Math.cos(eu)), ht * 0.55 + es * 0.45 * Math.sin(eu), -ht * 0.1], rot: [0.3, 0, q * eu], seg: 12 }).ball([es * 0.4, es * 0.1, es * 0.22], ["#e0a898", 0.8], { at: [q * (ht * 0.8 + es * 0.44 * Math.cos(eu)), ht * 0.55 + es * 0.45 * Math.sin(eu), -ht * 0.1 + es * 0.14], rot: [0.3, 0, q * eu], seg: 10 });
    const horn: Stuff = ["#d8c8a4", 0.5];
    if (k.horns === "ram") h.tube(Array.from({ length: 13 }, (_, i) => { const a = -1.2 + i * 0.42, R = ht * (1.05 - i * 0.045); return [q * (ht * 0.6 + i * ht * 0.055), ht * 0.3 + Math.cos(a) * R * 0.9, -ht * 0.4 - Math.sin(a) * R] as V3; }), Array.from({ length: 13 }, (_, i) => ht * (0.32 - i * 0.021)), horn, { round: 2, seg: 10 });
    if (k.horns === "goat") h.tube([[q * ht * 0.35, ht * 0.8, 0], [q * ht * 0.55, ht * 1.8, -ht * 0.4], [q * ht * 0.8, ht * 2.3, -ht * 1.4]], [ht * 0.2, ht * 0.14, ht * 0.04], horn, { round: 5, seg: 9 });
    if (k.horns === "ox") h.tube([[q * ht * 0.55, ht * 0.75, 0], [q * ht * 1.45, ht * 0.95, ht * 0.1], [q * ht * 1.85, ht * 1.7, ht * 0.3]], [ht * 0.2, ht * 0.15, ht * 0.03], horn, { round: 5, seg: 10 });
    if (k.horns === "deer") { h.tube([[q * ht * 0.35, ht * 0.8, 0], [q * ht * 0.9, ht * 2.3, -ht * 0.7], [q * ht * 1.5, ht * 4, ht * 0.1]], [ht * 0.15, ht * 0.12, ht * 0.05], horn, { round: 5, seg: 8 }); for (const [a, b] of [[1.5, 0.75], [2.6, 1.15], [3.3, 1.4]]) h.tube([[q * ht * (0.35 + a * 0.27), ht * a, -ht * 0.4], [q * ht * (b - 0.2), ht * (a + 0.9), ht * 0.7]], [ht * 0.1, ht * 0.03], horn, { seg: 7 }); }
    if (k.fangs) h.post(ht * 0.07, ht * 0.24, ["#fff8ea", 0.3], { at: [q * ht * 0.22, mz[1] - ht * 0.2, mz[2] + ht * 0.3], rot: [Math.PI, 0, 0], top: 0.001, seg: 6 });
  }
  if (k.beard) h.ball([ht * 0.22, ht * 0.62, ht * 0.18], [k.belly ?? k.coat, 0.95], { at: [0, mz[1] - ht * 0.8, mz[2] - ht * 0.1], seg: 10 });
  if (name === "lion") for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 17; i++) { const a = ((i + (ring % 2) * 0.5) / 17) * Math.PI * 2, R = ht * [0.98, 1.2, 1.3, 1.12][ring], z = ht * [0.12, -0.25, -0.7, -1.2][ring]; h.ball([ht * 0.27, ht * 0.27, ht * 0.46], [mixHex(k.mane!, "#d08a3c", ring === 0 ? 0.6 : r() * 0.35), 0.95], { at: [Math.cos(a) * R, Math.sin(a) * R - (Math.sin(a) < 0 ? ht * 0.2 : 0), z], rot: [Math.sin(a) * 0.6, -Math.cos(a) * 0.6, 0], seg: 9 }); }
  if (k.mane && name !== "lion") h.ball([ht * 0.34, ht * 0.3, ht * 0.45], [k.mane, 0.85], { at: [0, ht * 0.95, ht * 0.25], seg: 12 });
  if (k.wool) for (let i = 0; i < 9; i++) h.ball(ht * 0.4, [k.coat, 0.98], { at: [Math.cos(i * 2.4) * ht * 0.42, ht * 0.75 + (i % 2) * ht * 0.18, -ht * 0.1 + Math.sin(i * 2.4) * ht * 0.4], seg: 9 });
  if (o.cloth) { h.tube([[-ht * 0.72, mz[1] * 0.5, mz[2] * 0.5], [0, mz[1] * 0.5 + ht * 0.72, mz[2] * 0.5], [ht * 0.72, mz[1] * 0.5, mz[2] * 0.5], [0, mz[1] * 0.5 - ht * 0.76, mz[2] * 0.5]], ht * 0.09, [o.cloth, 0.7], { loop: true, round: 1, seg: 7 }); }
  head.position.set(0, nu, k.hump ? no * 0.9 : no * 1.05); const hm = build(h); head.add(hm); const nk = new Group(); nk.position.set(...base); nk.add(build(neck), head); body.add(nk);
  // the tail
  const tl = new Shape(), dark: Stuff = o.golden ? GOLD : [k.mane ?? mixHex(k.coat, "#20120c", 0.55), 0.9];
  if (k.tail === "tuft") tl.tube([[0, 0, 0], [0, -k.h * 0.14, -k.h * 0.07], [0, -k.h * 0.42, -k.h * 0.06]], [0.022 * k.h, 0.016 * k.h, 0.012 * k.h], tone, { round: 4, seg: 7 }).ball([0.03 * k.h, 0.075 * k.h, 0.03 * k.h], dark, { at: [0, -k.h * 0.47, -k.h * 0.06], seg: 10 });
  else if (k.tail === "horse") for (let i = 0; i < 7; i++) tl.tube([[0, 0, 0], [(i - 3) * 0.015, -0.12, -0.14], [(i - 3) * 0.03, -0.75 - (i % 2) * 0.08, -0.12]], [0.035, 0.05, 0.008], dark, { round: 5, seg: 7 });
  else if (k.tail === "bush") tl.tube([[0, 0, 0], [0, -0.03, -0.18], [0, -0.12, -0.4], [0, -0.13, -0.58]].map(([a, b, c]) => [a, b * k.h * 1.6, c * k.h * 1.5] as V3), [0.03, 0.075, 0.085, 0.01].map((v) => v * k.h * 1.5), tone, { round: 5, seg: 12 }).ball(0.05 * k.h, under, { at: [0, -0.2 * k.h, -0.8 * k.h], seg: 10 });
  else if (k.tail === "curl") tl.tube([[0, 0, 0], [0, 0.08, -0.08], [0.04, 0.15, -0.02], [0, 0.1, 0.03]], [0.03, 0.025, 0.018, 0.008], tone, { round: 5, seg: 8 });
  else tl.ball([k.fat * 0.22, k.fat * 0.3, k.fat * 0.24], tone, { at: [0, 0.01, -k.fat * 0.06], seg: 10 });
  tail.position.set(0, y + k.fat * 0.35, -L - k.fat * 0.22); tail.add(build(tl)); body.add(tail);
  const ph = r() * 9, seat = (k.hump ? y + k.fat * 2.15 : y + k.fat * 1.22);
  const move = (t: number, walking: boolean) => {
    const q = t * (k.h > 1 ? 4.2 : 6.5) + ph;
    for (const l of legs) { const a = walking ? Math.sin(q + l.ph) : 0; l.up.rotation.x = -a * 0.42; l.low.rotation.x = walking ? Math.max(0, Math.cos(q + l.ph)) * 0.75 : 0; }
    body.position.y = walking ? Math.abs(Math.sin(q)) * 0.025 * k.h : Math.sin(t * 1.4 + ph) * 0.003;
    nk.rotation.x = walking ? Math.sin(q * 2) * 0.03 : Math.max(0, Math.sin(t * 0.32 + ph)) * (k.snout ? 0.12 : 0.3) + Math.sin(t * 0.9 + ph) * 0.02; nk.rotation.y = Math.sin(t * 0.37 + ph) * 0.16; head.rotation.x = -nk.rotation.x * 0.4;
    tail.rotation.z = Math.sin(t * 2.3 + ph) * (k.tail === "stub" ? 0.12 : 0.24); tail.rotation.x = Math.sin(t * 1.1 + ph) * 0.06;
  };
  move(0, false);
  return { g, body, w: k.long * 0.86 + 0.35 + no * 0.5, h: k.h + nu + ht + (k.horns === "deer" ? 0.35 : 0), seat, move };
}

/** A small shape that moves as one piece. */
function simple(s: Shape, w: number, h: number, move: (m: Mesh, t: number, g: Group) => void): Beast { const g = new Group(), body = new Group(), m = build(s); g.add(body); body.add(m); return { g, body, w, h, seat: h, move: (t) => move(m, t, body) }; }

function serpent(seed: number): Beast {
  const g = new Group(), body = new Group(); g.add(body); const c = ["#5c8a34", "#8a7a34"][seed % 2], n = 11, parts: Mesh[] = [];
  const pos = (i: number, t: number): V3 => { const u = i / n; return [Math.sin(u * 9 - t * 2.4) * 0.17 * (0.4 + u), 0.055, 0.45 - u * 1.35]; };
  for (let i = 0; i <= n * 2; i++) { const s = new Shape(), u = i / (n * 2), R = 0.062 * Math.sin(Math.PI * Math.min(1, 0.35 + (1 - u) * 0.65)) * (1 - u * 0.75) + 0.008; s.ball([R, R, R * 1.5], [i % 4 < 2 ? c : mixHex(c, "#e8d060", 0.6), 0.45], { seg: 12 }); const m = build(s); parts.push(m); body.add(m); }
  const h = new Shape(); h.tube([[0, -0.03, -0.02], [0, 0.1, 0.02], [0, 0.24, -0.03], [0, 0.31, 0.04]], [0.056, 0.05, 0.046, 0.05], [c, 0.45], { round: 5, seg: 12 }).ball([0.066, 0.045, 0.095], [c, 0.45], { at: [0, 0.32, 0.09], seg: 16 }); for (const q of [-1, 1]) h.ball(0.018, ["#f0d040", 0.2], { at: [q * 0.045, 0.345, 0.12], seg: 8 }).ball([0.006, 0.014, 0.01], EYE, { at: [q * 0.052, 0.345, 0.135], seg: 6 }).tube([[0, 0.31, 0.18], [q * 0.004, 0.31, 0.24], [q * 0.02, 0.315, 0.27]], 0.0035, ["#d82838", 0.5], { round: 2, seg: 4 }); const hm = build(h); body.add(hm);
  return { g, body, w: 1.5, h: 0.5, seat: 0.1, move: (t) => { parts.forEach((m, i) => { const p = pos(i / 2, t); m.position.set(...p); const q = pos(i / 2 + 0.5, t); m.rotation.y = Math.atan2(p[0] - q[0], p[2] - q[2]); }); const p = pos(0, t); hm.position.set(p[0], 0.05, p[2]); hm.rotation.y = Math.sin(t * 0.8) * 0.4; hm.position.y = 0.05 + Math.sin(t * 1.2) * 0.012; } };
}

function dragon(seed: number): Beast {
  const red: Stuff = ["#a82a24", 0.5], dark: Stuff = ["#5c1616", 0.6], g = new Group(), body = new Group(); g.add(body); const s = new Shape();
  s.tube([[0, 0.3, -2.6], [0.3, 0.32, -1.9], [-0.1, 0.7, -1.1], [0, 1.05, -0.3], [0, 1.1, 0.4], [0, 1.0, 0.8]], [0.03, 0.14, 0.32, 0.55, 0.5, 0.3], red, { round: 6, seg: 20 }); for (let i = 0; i < 12; i++) s.post(0.09, 0.26, dark, { at: [0, 0.55 + Math.sin(Math.min(1, i / 7) * 1.5) * 0.95, -1.9 + i * 0.22], top: 0.004, seg: 6 });
  for (const q of [-1, 1]) for (const z of [-0.5, 0.55]) s.tube([[q * 0.38, 0.9, z], [q * 0.62, 0.5, z + 0.1], [q * 0.56, 0.07, z]], [0.24, 0.13, 0.1], red, { round: 4, seg: 12 }).ball([0.16, 0.07, 0.24], red, { at: [q * 0.56, 0.07, z + 0.12] }); body.add(build(s));
  const heads = Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.3, n = new Shape(), L = 1.5 - Math.abs(i - 3) * 0.09, tip: V3 = [Math.sin(a) * L, Math.cos(a) * L * 0.85, 0.75]; n.tube([[Math.sin(a) * 0.2, -0.1, 0], [Math.sin(a) * L * 0.6, L * 0.35, -0.05], [tip[0] * 0.95, tip[1] * 0.9, 0.2], [tip[0], tip[1], 0.45]], [0.2, 0.13, 0.1, 0.11], red, { round: 5, seg: 12 }).ball([0.14, 0.12, 0.22], red, { at: [tip[0], tip[1], 0.58] }).ball([0.09, 0.07, 0.15], dark, { at: [tip[0], tip[1] - 0.04, 0.78] }); for (const q of [-1, 1]) n.ball(0.03, ["#ffd040", 1.8], { at: [tip[0] + q * 0.09, tip[1] + 0.07, 0.7], seg: 8 }).tube([[tip[0] + q * 0.07, tip[1] + 0.09, 0.5], [tip[0] + q * 0.14, tip[1] + 0.3, 0.38]], [0.03, 0.004], ["#e8d8b0", 0.5], { seg: 6 }); n.turn([[0.09, 0], [0.095, 0.05]], GOLD, { at: [tip[0], tip[1] + 0.1, 0.56], seg: 12, close: false }); const m = build(n), w = new Group(); w.position.set(0, 1.15, 0.6); w.add(m); body.add(w); return w; });
  const wings = [-1, 1].map((q) => { const w = new Shape(); const rib: V3[] = [[0, 0, 0], [q * 0.8, 0.9, -0.2], [q * 1.9, 0.75, -0.5]]; w.tube(rib, [0.07, 0.05, 0.02], red, { round: 4, seg: 8 }); w.slab([[0, 0], [q * 0.8, 0.9], [q * 1.9, 0.75], [q * 1.5, 0.35], [q * 1.25, 0.42], [q * 0.95, 0], [q * 0.65, 0.12], [q * 0.3, -0.25]], 0.02, ["#7a1c1c", 0.85], { bend: (x) => -Math.abs(x) * 0.25 }); const m = build(w), a = new Group(); a.position.set(q * 0.3, 1.45, -0.1); a.add(m); body.add(a); return a; });
  void seed; return { g, body, w: 3.8, h: 3, seat: 1.6, move: (t) => { heads.forEach((h, i) => { h.rotation.z = Math.sin(t * 1.1 + i * 1.3) * 0.08; h.rotation.x = Math.sin(t * 1.4 + i * 0.9) * 0.09; }); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 1.6) * 0.16; }); body.position.y = Math.sin(t * 1.2) * 0.02; } };
}

function fishShape(s: Shape, L: number, c: string, belly: string) {
  s.tube([[0, 0, -L * 0.42], [0, 0, -L * 0.2], [0, 0, L * 0.12], [0, 0, L * 0.36], [0, -0.0, L * 0.5]], [L * 0.03, L * 0.1, L * 0.17, L * 0.14, L * 0.05], [c, 0.3], { round: 5, seg: 18 }).ball([L * 0.13, L * 0.1, L * 0.38], [belly, 0.35], { at: [0, -L * 0.055, L * 0.08], seg: 18 });
  s.slab([[0, 0], [-L * 0.2, L * 0.19], [-L * 0.13, 0], [-L * 0.2, -L * 0.17]], L * 0.02, [c, 0.4], { at: [0, 0, -L * 0.38], rot: [0, -Math.PI / 2, 0] }).slab([[-L * 0.12, 0], [L * 0.1, 0], [-L * 0.08, L * 0.14]], L * 0.018, [mixHex(c, "#102030", 0.2), 0.4], { at: [0, L * 0.14, 0], rot: [0, -Math.PI / 2, 0] });
  for (const q of [-1, 1]) s.ball([L * 0.015, L * 0.03, L * 0.09], [c, 0.4], { at: [q * L * 0.17, -L * 0.04, L * 0.12], rot: [0, -q * 0.5, 0], seg: 10 }).ball(L * 0.035, ["#fbf6ee", 0.15], { at: [q * L * 0.095, L * 0.05, L * 0.37], seg: 12 }).ball(L * 0.022, EYE, { at: [q * L * 0.118, L * 0.052, L * 0.385], seg: 10 });
}

export function animal3(name: AnyProp, l: Light, seed: number, o: { cloth?: string } = {}): Beast | null {
  void l; const k = KINDS[name]; if (k) return quad(name, k, seed, o);
  switch (name) {
    case "snake": return serpent(seed);
    case "dragon": return dragon(seed);
    case "fish": { const s = new Shape(); fishShape(s, 0.5, ["#7a98b0", "#a8b0a0", "#c09060"][seed % 3], "#eef2ee"); return simple(s, 0.6, 0.3, (m, t) => { m.rotation.y = Math.sin(t * 9 + seed) * 0.2; }); }
    case "bigfish": { const s = new Shape(); fishShape(s, 4.6, "#3a5a7a", "#c8d8e0"); s.tube([[-0.5, -0.3, 1.95], [0, -0.42, 2.2], [0.5, -0.3, 1.95]], 0.03, ["#1c2c3c", 0.6], { round: 4 }); return simple(s, 4.6, 1.8, (m, t, g) => { m.rotation.y = Math.sin(t * 1.3) * 0.06; g.position.y = 0.28; m.rotation.x = -0.06 + Math.sin(t * 0.9) * 0.03; }); }
    case "frogs": case "locusts": case "bee": case "ant": {
      const g = new Group(), body = new Group(); g.add(body); const r = random(seed), n = name === "bee" ? 5 : name === "ant" ? 6 : 9, size = name === "ant" ? 2.6 : 1.6;
      const make = () => { const s = new Shape(); s.put({ size }, () => {
        if (name === "frogs") { s.ball([0.075, 0.055, 0.09], ["#5a9a3c", 0.35], { at: [0, 0.055, 0], seg: 14 }).ball([0.05, 0.03, 0.06], ["#d8e4a0", 0.5], { at: [0, 0.035, 0.035], seg: 12 }); for (const q of [-1, 1]) s.ball(0.022, ["#7ab84c", 0.35], { at: [q * 0.035, 0.108, 0.045], seg: 10 }).ball(0.013, EYE, { at: [q * 0.038, 0.115, 0.058], seg: 8 }).ball([0.022, 0.025, 0.055], ["#4c8a34", 0.4], { at: [q * 0.075, 0.03, -0.035], rot: [0, q * 0.5, 0], seg: 10 }).ball([0.03, 0.007, 0.03], ["#4c8a34", 0.4], { at: [q * 0.07, 0.008, 0.05], seg: 8 }); }
        else if (name === "locusts") { s.tube([[0, 0.05, -0.12], [0, 0.055, 0], [0, 0.06, 0.07]], [0.008, 0.02, 0.02], ["#a8a03c", 0.5], { seg: 9 }).ball([0.021, 0.026, 0.021], ["#8a8a30", 0.5], { at: [0, 0.062, 0.09], seg: 10 }); for (const q of [-1, 1]) s.ball(0.009, EYE, { at: [q * 0.018, 0.07, 0.1], seg: 7 }).tube([[q * 0.018, 0.05, -0.01], [q * 0.045, 0.12, -0.05], [q * 0.05, 0.0, -0.1]], [0.009, 0.006, 0.003], ["#8a7a2c", 0.6], { seg: 5 }).tube([[q * 0.012, 0.045, 0.05], [q * 0.05, 0, 0.07]], 0.003, ["#8a7a2c", 0.6], { seg: 4 }).ball([0.014, 0.004, 0.08], ["#d8d0a0", 0.3], { at: [q * 0.012, 0.08, -0.05], seg: 8 }); }
        else if (name === "bee") { for (let i = 0; i < 5; i++) s.ball([0.05 * Math.sin(0.5 + i * 0.5), 0.05 * Math.sin(0.5 + i * 0.5), 0.022], [i % 2 ? "#2c1c10" : "#f0b020", 0.7], { at: [0, 0, -0.05 + i * 0.024], seg: 14 }); s.ball(0.034, ["#2c1c10", 0.6], { at: [0, 0, 0.075], seg: 12 }); for (const q of [-1, 1]) s.ball([0.06, 0.004, 0.028], ["#eef6ff", 0.15], { at: [q * 0.065, 0.045, -0.005], rot: [0, q * 0.3, q * 0.4], seg: 10 }).ball(0.012, ["#ffffff", 0.2], { at: [q * 0.018, 0.01, 0.1], seg: 7 }); }
        else { for (const [z, q] of [[-0.05, 0.03], [0, 0.018], [0.045, 0.024]]) s.ball([q * 0.9, q * 0.85, q * 1.2], ["#4a2418", 0.35], { at: [0, 0.045, z], seg: 12 }); for (const q of [-1, 1]) { for (const z of [-0.03, 0, 0.03]) s.tube([[0, 0.045, z * 0.5], [q * 0.04, 0.07, z * 1.4], [q * 0.065, 0, z * 2]], 0.0035, ["#3a1c14", 0.5], { seg: 4 }); s.tube([[q * 0.008, 0.06, 0.06], [q * 0.03, 0.09, 0.09]], 0.003, ["#3a1c14", 0.5], { seg: 4 }); } s.ball([0.018, 0.024, 0.018], ["#f0d8a0", 0.8], { at: [0, 0.09, 0.06], seg: 8 }); }
      }); return build(s); };
      const ms = Array.from({ length: n }, (_, i) => { const m = make(); m.userData = { x: (r() - 0.5) * 1.8, z: (r() - 0.5) * 1, p: r() * 9, i }; m.rotation.y = r() * 6; body.add(m); return m; });
      return { g, body, w: 2, h: name === "bee" ? 1.4 : 0.5, seat: 0, move: (t) => { for (const m of ms) { const { x, z, p, i } = m.userData as { x: number; z: number; p: number; i: number }; if (name === "bee") { m.position.set(x * 0.6 + Math.sin(t * 1.3 + p) * 0.35, 0.9 + Math.sin(t * 2.1 + p) * 0.22, z + Math.cos(t * 1.1 + p) * 0.3); m.rotation.y = t * 1.3 + p; } else if (name === "ant") { const u = ((t * 0.12 + i / n) % 1) * 2.2 - 1.1; m.position.set(u, 0, 0.3 + Math.sin(u * 3) * 0.08); m.rotation.y = Math.PI / 2; } else { const q = (t * 0.55 + p) % 1, up = q < 0.35 ? Math.sin((q / 0.35) * Math.PI) : 0; m.position.set(x + Math.sin(m.rotation.y) * Math.min(1, q / 0.35) * 0.25, up * (name === "frogs" ? 0.35 : 0.5), z + Math.cos(m.rotation.y) * Math.min(1, q / 0.35) * 0.25); } } } };
    }
  }
  return null;
}

/** Birds in the air: a dove, an eagle, or a flock. */
export function birds(name: "birds" | "dove" | "raven" | "eagle" | "dovelight", l: Light, seed: number, n = 1) {
  void l; const g = new Group(), one = { dove: ["#fbfaf4", "#f0b060", 0.34], dovelight: ["#ffffff", "#f0b060", 0.5], raven: ["#1c1a24", "#2c2a34", 0.42], eagle: ["#5a3a22", "#f0b840", 0.72], birds: ["#e8ecf2", "#f0a050", 0.26] }[name] as [string, string, number], [c, beak, k] = one, many = name === "birds" ? 8 : name === "dovelight" ? 1 : Math.min(5, Math.max(1, n)), r = random(seed + 9);
  const flock = Array.from({ length: many }, (_, i) => {
    const b = new Group(), s = new Shape(); s.tube([[0, 0, -0.42], [0, 0.01, -0.12], [0, 0, 0.12], [0, 0.05, 0.28]], [0.03, 0.12, 0.13, 0.06], [c, 0.75], { round: 5, seg: 14 }).ball(0.085, [name === "eagle" ? "#f4ecdc" : c, 0.75], { at: [0, 0.08, 0.33], seg: 16 }).post(0.03, 0.1, [beak, 0.4], { at: [0, 0.07, 0.39], rot: [Math.PI / 2, 0, 0], top: 0.002, seg: 8 }); for (const q of [-1, 1]) s.ball(0.016, EYE, { at: [q * 0.06, 0.1, 0.37], seg: 8 }); for (let j = -2; j <= 2; j++) s.ball([0.035, 0.008, 0.15], [name === "eagle" ? "#f4ecdc" : c, 0.8], { at: [j * 0.035, 0, -0.48], rot: [0, j * 0.16, 0], seg: 8 }); b.add(build(s));
    const wings = [-1, 1].map((q) => { const w = new Shape(); for (let j = 0; j < 8; j++) w.ball([0.075, 0.009, 0.17 - j * 0.008], [j > 5 && name === "eagle" ? "#2c1a10" : c, 0.8], { at: [q * (0.09 + j * 0.085), 0.02 + j * 0.006, -0.05 - j * 0.012], rot: [0, -q * j * 0.075, 0], seg: 9 }); w.tube([[0, 0.02, 0.06], [q * 0.4, 0.05, 0.08], [q * 0.72, 0.05, -0.02]], [0.04, 0.03, 0.01], [c, 0.75], { round: 4, seg: 8 }); const m = build(w), p = new Group(); p.add(m); p.position.set(q * 0.06, 0.04, 0.05); b.add(p); return p; });
    b.scale.setScalar(k * (name === "birds" ? 1.1 : 1.5)); g.add(b); return { b, wings, p: r() * 9, x: (r() - 0.5) * 5, y: (r() - 0.5) * 1.6, z: -r() * 3, i };
  });
  const tick = (t: number) => { for (const { b, wings, p, x, y, z, i } of flock) {
    const still = name === "dovelight", soar = name === "eagle", rate = soar ? 2.2 : 8.5, glide = soar || Math.sin(t * 0.8 + p) > 0.55 ? 0.3 : 1; wings.forEach((w, s) => { w.rotation.z = (s ? 1 : -1) * (0.18 + Math.sin(t * rate + p) * 0.62 * glide); });
    if (still) { b.position.set(0, Math.sin(t * 1.2) * 0.08, 0); b.rotation.set(0.5, 0, 0); }
    else if (name === "birds") { const u = ((t * 0.045 + i * 0.09) % 1.1) - 0.05; b.position.set(-6 + u * 12 + x * 0.15, 0.7 + y * 0.8 + Math.sin(t + p) * 0.12, z - 2); b.rotation.set(0, Math.PI / 2, 0); }
    else { const a = t * (soar ? 0.35 : 0.55) + p + i * 1.9, R = soar ? 2.1 : 1.35; b.position.set(Math.cos(a) * R + i * 0.3, Math.sin(a * 1.7) * 0.22 + i * 0.25, Math.sin(a) * R * 0.6); b.rotation.set(0, -a, 0); b.rotation.z = 0.25; }
  } };
  tick(0); return { g, tick };
}
