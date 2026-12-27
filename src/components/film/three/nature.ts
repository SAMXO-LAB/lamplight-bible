import { random } from "../painted/brush";
import { Shape, tint as tintOf, type Stuff, type V3 } from "./shape";

/** Plants and rocks, each standing at the origin. Heights are in metres. */
const BARK: Stuff = ["#6e4a30", 0.95], PALE: Stuff = ["#8a7258", 0.95];
export const mixHex = (a: string, b: string, k: number) => { const n = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k).toString(16).padStart(2, "0")).join("")}`; };

export function tree(s: Shape, h: number, seed: number, leaf = "#4f8a3c", o: { fruit?: string; bark?: Stuff; rich?: boolean } = {}) {
  const r = random(seed * 7 + 3), bark = o.bark ?? BARK, lean = (r() - 0.5) * 0.12 * h, n = o.rich ? 13 : 6;
  s.tube([[0, 0, 0], [lean * 0.4, h * 0.25, 0], [lean, h * 0.55, 0.02]], [h * 0.055, h * 0.036, h * 0.026], bark, { round: 3, seg: o.rich ? 10 : 6 });
  if (o.rich) for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + r(); s.tube([[0, 0, 0], [Math.cos(a) * h * 0.1, 0.01, Math.sin(a) * h * 0.1]], [h * 0.03, h * 0.006], bark, { seg: 6 }); s.tube([[lean * 0.8, h * 0.42, 0], [lean + Math.cos(a) * h * 0.2, h * (0.58 + r() * 0.1), Math.sin(a) * h * 0.2]], [h * 0.02, h * 0.008], bark, { seg: 6 }); }
  s.sway(0.008, () => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + r(), up = i / n, d = h * 0.25 * Math.sqrt(1 - up * 0.85), q = h * (0.15 + r() * 0.05) * (o.rich ? 0.92 : 1.18), at: V3 = [lean + Math.cos(a) * d, h * (0.56 + up * 0.3), Math.sin(a) * d];
      s.ball([q, q * 0.82, q], [mixHex(leaf, up > 0.5 ? "#cfe08a" : "#16301c", up > 0.5 ? (up - 0.5) * 0.5 : (0.5 - up) * 0.5), 0.95], { at, seg: o.rich ? 20 : 9, lumpy: 0.16, seed: seed + i * 1.7 });
      if (o.fruit) for (let k = 0; k < 3; k++) { const b = r() * 6.283, e = (r() - 0.7) * 1.2; s.ball(h * 0.021, [o.fruit, 0.35], { at: [at[0] + Math.cos(b) * Math.cos(e) * q * 1.02, at[1] + Math.sin(e) * q * 0.88, at[2] + Math.sin(b) * Math.cos(e) * q * 1.02], seg: 8 }); }
    }
  });
}
export function cypress(s: Shape, h: number, seed: number, leaf = "#35603a") {
  s.post(h * 0.035, h * 0.16, BARK, { seg: 6 }).sway(0.01, () => { s.turn([[0.02, 0.08], [0.115, 0.22], [0.125, 0.42], [0.09, 0.72], [0.012, 1]].map(([a, b]) => [a * h, b * h] as [number, number]), [leaf, 0.95], { seg: 10, folds: 4, deep: 0.13, deepTop: 0.1, smooth: 2, seed, close: false }); });
}
export function palm(s: Shape, h: number, seed: number, rich = false, dates = true) {
  const r = random(seed * 11 + 1), lean = (r() - 0.5) * 0.3 * h, top: V3 = [lean, h * 0.82, 0], rings = rich ? 14 : 5;
  s.tube(Array.from({ length: rings + 1 }, (_, i) => { const k = i / rings; return [lean * k * k, h * 0.82 * k, 0] as V3; }), Array.from({ length: rings + 1 }, (_, i) => h * (0.034 - 0.014 * (i / rings)) * (rich && i % 2 ? 1.12 : 1)), PALE, { seg: rich ? 12 : 6 });
  s.sway(0.012, () => {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.283 + r() * 0.3, L = h * (0.40 + r() * 0.08), up = 0.12 + r() * 0.26, w = h * 0.055;
      s.put({ at: top, rot: [0, a, 0] }, () => {
        const y = (z: number) => up * z * 1.6 - (z * z * 1.75) / L; // a leaf bends down to its tip
        const m = rich ? 9 : 4;
        for (let k = 0; k < m; k++) { const z0 = (k / m) * L, z1 = ((k + 1) / m) * L, w0 = w * Math.sin(Math.PI * Math.min(1, 0.12 + k / m)) + 0.004, w1 = w * Math.sin(Math.PI * Math.min(1, 0.12 + (k + 1) / m)) + 0.002; const c: Stuff = [mixHex("#4f8a3c", "#a8c060", (i % 3) * 0.12 + (k / m) * 0.2), 0.9];
          for (const q of [-1, 1]) s.add([0, y(z0), z0, 0, y(z1), z1, q * w1, y(z1) - w1 * 0.5, z1, q * w0, y(z0) - w0 * 0.5, z0], q > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], () => { const t = tintOf(c[0]); return [t[0], t[1], t[2], 0.9]; }); }
      });
    }
    if (dates) for (let i = 0; i < 5; i++) { const a = i * 1.3; s.ball([h * 0.022, h * 0.045, h * 0.022], ["#9a5a24", 0.6], { at: [top[0] + Math.cos(a) * h * 0.04, top[1] - h * 0.03, Math.sin(a) * h * 0.04], seg: 8, lumpy: 0.3, seed: i }); }
  });
}

export function olive(s: Shape, h: number, seed: number) {
  const r = random(seed + 5);
  for (let i = 0; i < 3; i++) s.tube([[(i - 1) * 0.06 * h, 0, 0], [(i - 1) * -0.03 * h, h * 0.2, 0.02 * i], [(i - 1) * 0.16 * h, h * 0.5, 0.05 * (i - 1)]], [h * 0.055, h * 0.042, h * 0.02], ["#857866", 0.95], { round: 4, seg: 8 });
  s.sway(0.008, () => { for (let i = 0; i < 12; i++) { const a = i * 2.4, d = h * 0.3 * Math.sqrt(r()), q = h * (0.13 + r() * 0.05); s.ball([q * 1.1, q * 0.75, q], [mixHex("#7d8f5e", "#b8c48c", r() * 0.6), 0.95], { at: [Math.cos(a) * d, h * (0.6 + r() * 0.25), Math.sin(a) * d], seg: 14, lumpy: 0.22, seed: seed + i }); } });
}
export function bush(s: Shape, h: number, seed: number, leaf = "#4c7c38", berry?: string) {
  const r = random(seed + 9);
  s.sway(0.015, () => { for (let i = 0; i < 7; i++) { const a = i * 2.4, d = h * 0.45 * Math.sqrt(i / 7), q = h * (0.3 + r() * 0.12); s.ball([q, q * 0.9, q], [mixHex(leaf, "#c8d880", r() * 0.3), 0.95], { at: [Math.cos(a) * d, h * 0.36 + r() * h * 0.28, Math.sin(a) * d], seg: 12, lumpy: 0.2, seed: seed + i }); if (berry) for (let k = 0; k < 4; k++) s.ball(h * 0.035, [berry, 0.35], { at: [Math.cos(a) * d + (r() - 0.5) * q * 1.6, h * 0.5 + r() * h * 0.3, Math.sin(a) * d + q * 0.85], seg: 6 }); } });
}
export function rock(s: Shape, size: number, seed: number, c = "#8f8278") { s.ball([size, size * 0.68, size * 0.85], [c, 0.97], { at: [0, size * 0.34, 0], seg: 14, lumpy: 0.2, seed }); }
export function grass(s: Shape, h: number, c: string, n = 5) {
  s.sway(0.16, () => { for (let i = 0; i < n; i++) { const a = i * 2.4, b = 0.4 + (i % 3) * 0.22, t = tintOf(mixHex(c, "#e6ee9c", (i % 4) * 0.09)), d = tintOf(mixHex(c, "#1c3018", 0.35)), w = h * 0.055, x = Math.cos(a), z = Math.sin(a), H = h * (0.7 + (i % 3) * 0.17);
    s.add([x * 0.02 - z * w, 0, z * 0.02 + x * w, x * 0.02 + z * w, 0, z * 0.02 - x * w, x * h * b * 0.5 + z * w * 0.6, H * 0.6, z * h * b * 0.5 - x * w * 0.6, x * h * b * 0.5 - z * w * 0.6, H * 0.6, z * h * b * 0.5 + x * w * 0.6, x * h * b, H, z * h * b], [0, 1, 2, 0, 2, 3, 3, 2, 4], (k) => (k < 2 ? [d[0], d[1], d[2], 0.95] : [t[0], t[1], t[2], 0.95])); } });
}
export function flower(s: Shape, h: number, c: string) {
  s.sway(0.12, () => { s.tube([[0, 0, 0], [0.01, h * 0.5, 0], [0, h, 0.01]], h * 0.02, ["#5a8a40", 0.9], { seg: 4 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; s.ball([h * 0.11, h * 0.03, h * 0.075], [c, 0.7], { at: [Math.cos(a) * h * 0.12, h, Math.sin(a) * h * 0.12], rot: [0, -a, 0.35], seg: 6 }); } s.ball(h * 0.06, ["#f0c040", 0.7], { at: [0, h * 1.02, 0], seg: 6 }); });
}
export function wheat(s: Shape, h: number, seed: number) {
  const r = random(seed + 3);
  s.sway(0.1, () => { for (let i = 0; i < 4; i++) { const x = (r() - 0.5) * 0.12, z = (r() - 0.5) * 0.12, H = h * (0.85 + r() * 0.25), b = (r() - 0.5) * 0.16; s.tube([[x, 0, z], [x + b * 0.4, H * 0.7, z], [x + b, H, z + 0.02]], 0.006, ["#d8b050", 0.9], { seg: 3 }); s.ball([0.018, 0.075, 0.018], ["#eac060", 0.85], { at: [x + b, H + 0.05, z + 0.02], rot: [0, 0, -b], seg: 6 }); } });
}

