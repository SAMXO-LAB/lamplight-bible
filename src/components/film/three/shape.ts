import { BufferAttribute, BufferGeometry, Color, Euler, Matrix3, Matrix4, Quaternion, Vector3 } from "three";

/**
 * Builds the solid things of the 3D films out of simple bodies. A Shape is one mesh with a colour on every corner,
 * so a whole tent or temple is drawn in one go. The fourth part of the colour says what it is made of (see studio.ts):
 * 0 to 1 is how rough it is, below 0 is metal, and above 1 gives light of its own.
 */
export type V3 = [number, number, number];
export interface Turn { at?: V3; rot?: V3; size?: number | V3 }
export type Stuff = string | [color: string, rough: number];

export const CLOTH = 0.92, SKIN = 0.55, WOOD = 0.8, STONE = 0.94, METAL = -0.3, SHINY = 0.35;
export const GOLD: Stuff = ["#eeb04a", -0.26], BRONZE: Stuff = ["#a8743c", -0.42], IRON: Stuff = ["#8d95a2", -0.38], SILVER: Stuff = ["#d8dee8", -0.24];
export const lit = (color: string, power = 2): Stuff => [color, 1 + power];

const linear = new Map<string, V3>();
export function tint(c: string): V3 {
  let v = linear.get(c);
  if (!v) { const q = new Color(c); linear.set(c, (v = [q.r, q.g, q.b])); }
  return v;
}
/** Smooth noise that is the same every time. */
export const wobble = (a: number, b: number, s = 0) => Math.sin(a * 1.7 + s) * Math.cos(b * 1.3 + s * 2.1) * 0.6 + Math.sin(a * 3.9 + b * 2.7 + s * 3.7) * 0.4;

export class Shape {
  readonly p: number[] = [];
  readonly c: number[] = [];
  readonly i: number[] = [];
  /** How far each corner moves in the wind. */
  readonly w: number[] = [];
  /** Which way each corner faces; 0, 0, 0 is worked out from the triangles around it. */
  readonly n: number[] = [];
  private readonly stack: Matrix4[] = [new Matrix4()];
  private readonly v = new Vector3();
  private windy = 0;

  private get m() { return this.stack[this.stack.length - 1]; }
  /** Everything drawn inside is moved, turned and sized together. */
  put(t: Turn, draw: () => void) {
    const s = t.size ?? 1, k = Array.isArray(s) ? s : [s, s, s];
    this.stack.push(this.m.clone().multiply(new Matrix4().compose(new Vector3(...(t.at ?? [0, 0, 0])), new Quaternion().setFromEuler(new Euler(...(t.rot ?? [0, 0, 0]))), new Vector3(k[0], k[1], k[2]))));
    draw(); this.stack.pop(); return this;
  }
  /** What is drawn inside moves in the wind: `k` is how far per metre above the ground. */
  sway(k: number, draw: () => void) { const was = this.windy; this.windy = k; draw(); this.windy = was; return this; }

  private point(x: number, y: number, z: number, col: V3, a: number, shade = 1) {
    this.v.set(x, y, z).applyMatrix4(this.m);
    this.p.push(this.v.x, this.v.y, this.v.z); this.c.push(col[0] * shade, col[1] * shade, col[2] * shade, a); this.w.push(this.windy * Math.max(0, this.v.y)); this.n.push(0, 0, 0);
    return this.p.length / 3 - 1;
  }
  private stuff(s: Stuff, rough: number): [V3, number] { return typeof s === "string" ? [tint(s), rough] : [tint(s[0]), s[1]]; }

  /** A box with soft edges; `at` is its middle. */
  box(w: number, h: number, d: number, s: Stuff, t: Turn & { soft?: number; taper?: number } = {}) {
    const [col, a] = this.stuff(s, STONE), e = Math.min(t.soft ?? 0.02, w / 3, h / 3, d / 3), H = [w / 2, h / 2, d / 2], k = t.taper ?? 1;
    this.put(t, () => {
      const id: number[] = [];
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) for (let ax = 0; ax < 3; ax++) {
        const q = [x * H[0], y * H[1], z * H[2]], f = y > 0 ? k : 1;
        for (let j = 0; j < 3; j++) if (j !== ax) q[j] -= Math.sign(q[j]) * e;
        id.push(this.point(q[0] * f, q[1], q[2] * f, col, a));
      }
      const n = (x: number, y: number, z: number, ax: number) => id[(x * 4 + y * 2 + z) * 3 + ax], quad = (p: number, q: number, r: number, o: number, flip: boolean) => (flip ? this.i.push(p, r, q, p, o, r) : this.i.push(p, q, r, p, r, o));
      for (const b of [0, 1]) {
        quad(n(b, 0, 0, 0), n(b, 1, 0, 0), n(b, 1, 1, 0), n(b, 0, 1, 0), !b);
        quad(n(0, b, 0, 1), n(0, b, 1, 1), n(1, b, 1, 1), n(1, b, 0, 1), !b);
        quad(n(0, 0, b, 2), n(1, 0, b, 2), n(1, 1, b, 2), n(0, 1, b, 2), !b);
      }
      for (const p of [0, 1]) for (const q of [0, 1]) {
        quad(n(0, p, q, 1), n(1, p, q, 1), n(1, p, q, 2), n(0, p, q, 2), p === q);
        quad(n(p, 0, q, 0), n(p, 1, q, 0), n(p, 1, q, 2), n(p, 0, q, 2), p !== q);
        quad(n(p, q, 0, 0), n(p, q, 1, 0), n(p, q, 1, 1), n(p, q, 0, 1), p === q);
        for (const r of [0, 1]) { const f = (p + q + r) % 2 === 1; if (f) this.i.push(n(p, q, r, 0), n(p, q, r, 1), n(p, q, r, 2)); else this.i.push(n(p, q, r, 0), n(p, q, r, 2), n(p, q, r, 1)); }
      }
    });
    return this;
  }

  ball(r: number | V3, s: Stuff, t: Turn & { seg?: number; lumpy?: number; seed?: number; from?: number; to?: number } = {}) {
    const [col, a] = this.stuff(s, 0.85), q = Array.isArray(r) ? r : [r, r, r], n = t.seg ?? 14, m = Math.max(3, Math.round(n / 2)), from = (t.from ?? 0) * Math.PI, to = (t.to ?? 1) * Math.PI;
    this.put(t, () => {
      const id: number[][] = [];
      for (let i = 0; i <= m; i++) {
        const b = from + ((to - from) * i) / m, row: number[] = [];
        for (let j = 0; j < n; j++) {
          const c = (j / n) * Math.PI * 2, x = Math.sin(b) * Math.sin(c), y = Math.cos(b), z = Math.sin(b) * Math.cos(c), k = t.lumpy ? 1 + t.lumpy * wobble(x * 3 + y * 2, z * 3 - y, t.seed ?? 0) : 1;
          row.push(this.point(x * q[0] * k, y * q[1] * k, z * q[2] * k, col, a, t.lumpy ? 0.94 + 0.12 * (k - 1) / t.lumpy : 1));
        }
        id.push(row);
      }
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; this.i.push(id[i][j], id[i + 1][j], id[i + 1][k], id[i][j], id[i + 1][k], id[i][k]); }
    });
    return this;
  }

  /** A body turned on a wheel: [radius, height] from the bottom up. `folds` makes it hang like cloth. */
  turn(outline: [number, number][], s: Stuff, t: Turn & { seg?: number; folds?: number; deep?: number; deepTop?: number; squash?: number; smooth?: number; arc?: [number, number]; seed?: number; close?: boolean } = {}) {
    const [col, a] = this.stuff(s, CLOTH), n = t.seg ?? 24, arc = t.arc, whole = !arc, m = whole ? n : n + 1, sq = t.squash ?? 1;
    let R = outline;
    if (t.smooth) {
      const per = t.smooth, L = (R.length - 1) * per;
      let q = Array.from({ length: L + 1 }, (_, k) => { const i = Math.min(R.length - 2, Math.floor(k / per)), f = k / per - i; return [R[i][0] + (R[i + 1][0] - R[i][0]) * f, R[i][1] + (R[i + 1][1] - R[i][1]) * f] as [number, number]; });
      for (let k = 0; k < 2; k++) q = q.map((v, i) => (i && i < L ? [(q[i - 1][0] + 2 * v[0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * v[1] + q[i + 1][1]) / 4] : v));
      R = q;
    }
    this.put(t, () => {
      const id: number[][] = [];
      R.forEach(([r, y], k) => {
        const row: number[] = [], deep = (t.deep ?? 0) + ((t.deepTop ?? 0) - (t.deep ?? 0)) * (k / Math.max(1, R.length - 1));
        for (let j = 0; j < m; j++) {
          const c = (arc ? arc[0] + ((arc[1] - arc[0]) * j) / n : j / n) * Math.PI * 2, f = t.folds ? 1 + deep * (Math.sin(t.folds * c + (t.seed ?? 0)) * 0.7 + Math.sin((t.folds * 2 - 3) * c + y * 2) * 0.3) : 1;
          row.push(this.point(Math.sin(c) * r * f, y, Math.cos(c) * r * f * sq, col, a));
        }
        id.push(row);
      });
      for (let i = 0; i < id.length - 1; i++) for (let j = 0; j < n; j++) { const k = whole ? (j + 1) % n : j + 1; this.i.push(id[i][j], id[i][k], id[i + 1][k], id[i][j], id[i + 1][k], id[i + 1][j]); }
      if (t.close !== false && whole) for (const [row, up] of [[id[0], false], [id[id.length - 1], true]] as const) {
        const e = row.map((q) => { const x = this.p.length / 3; this.p.push(this.p[q * 3], this.p[q * 3 + 1], this.p[q * 3 + 2]); this.c.push(...this.c.slice(q * 4, q * 4 + 4)); this.w.push(this.w[q]); this.n.push(0, 0, 0); return x; });
        for (let j = 1; j < n - 1; j++) if (up) this.i.push(e[0], e[j], e[j + 1]); else this.i.push(e[0], e[j + 1], e[j]);
      }
    });
    return this;
  }
  /** A round post or, with a top radius of 0, a cone. */
  post(r: number, h: number, s: Stuff, t: Turn & { top?: number; seg?: number } = {}) { return this.turn([[r, 0], [t.top ?? r, h]], s, { seg: 14, ...t }); }

  /** A rope, branch or horn through points. */
  tube(pts: V3[], r: number | number[], s: Stuff, t: Turn & { seg?: number; flat?: number; round?: number; loop?: boolean } = {}) {
    const [col, a] = this.stuff(s, WOOD), n = t.seg ?? 8;
    let P = pts.map((q) => new Vector3(...q)), rad = Array.isArray(r) ? r : pts.map(() => r);
    if (t.round) { // through the points in a curve
      const per = t.round, out: Vector3[] = [], ro: number[] = [], g = (i: number) => P[Math.max(0, Math.min(P.length - 1, i))];
      for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < per; k++) {
        const u = k / per, u2 = u * u, u3 = u2 * u, [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)], f = (x0: number, x1: number, x2: number, x3: number) => 0.5 * (2 * x1 + (x2 - x0) * u + (2 * x0 - 5 * x1 + 4 * x2 - x3) * u2 + (3 * x1 - x0 - 3 * x2 + x3) * u3);
        out.push(new Vector3(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y), f(p0.z, p1.z, p2.z, p3.z))); ro.push(rad[i] + (rad[i + 1] - rad[i]) * u);
      }
      out.push(P[P.length - 1]); ro.push(rad[rad.length - 1]); P = out; rad = ro;
    }
    this.put(t, () => {
      const id: number[][] = [], d = new Vector3(), side = new Vector3(), up = new Vector3(), last = new Vector3();
      P.forEach((q, i) => {
        d.copy(P[t.loop ? (i + 1) % P.length : Math.min(i + 1, P.length - 1)]).sub(P[t.loop ? (i - 1 + P.length) % P.length : Math.max(0, i - 1)]).normalize();
        side.crossVectors(d, i ? last : Math.abs(d.y) > 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)); if (i) side.negate(); else side.normalize();
        // carry the frame along, so that it never twists
        if (i) { up.copy(last).addScaledVector(d, -last.dot(d)).normalize(); side.crossVectors(up, d).normalize(); } else up.crossVectors(side, d).normalize().negate();
        if (!i) side.crossVectors(up, d).normalize();
        last.copy(up);
        const row: number[] = [];
        for (let j = 0; j < n; j++) { const c = (j / n) * Math.PI * 2, x = Math.cos(c) * rad[i], y = Math.sin(c) * rad[i] * (t.flat ?? 1); row.push(this.point(q.x + side.x * x + up.x * y, q.y + side.y * x + up.y * y, q.z + side.z * x + up.z * y, col, a)); }
        id.push(row);
      });
      const L = t.loop ? id.length : id.length - 1;
      for (let i = 0; i < L; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, o = (i + 1) % id.length; this.i.push(id[i][j], id[o][k], id[i][k], id[i][j], id[o][j], id[o][k]); }
      if (!t.loop) for (let j = 1; j < n - 1; j++) { const e = id[0], f = id[id.length - 1]; this.i.push(e[0], e[j], e[j + 1], f[0], f[j + 1], f[j]); }
    });
    return this;
  }

  /** A flat outline (x, y) with some thickness. It must not fold back on itself as seen from its first point. */
  slab(outline: [number, number][], thick: number, s: Stuff, t: Turn & { bend?: (x: number, y: number) => number } = {}) {
    const [col, a] = this.stuff(s, CLOTH), n = outline.length, z = t.bend ?? (() => 0);
    let area = 0; outline.forEach(([x, y], i) => { const [u, v] = outline[(i + 1) % n]; area += x * v - u * y; });
    const o = area < 0 ? [...outline].reverse() : outline;
    this.put(t, () => {
      const f = o.map(([x, y]) => this.point(x, y, z(x, y) + thick / 2, col, a)), b = o.map(([x, y]) => this.point(x, y, z(x, y) - thick / 2, col, a));
      const fan = (id: number[], flip: boolean) => { // from the middle, so that round and star shapes work too
        const mx = o.reduce((q, w) => q + w[0], 0) / n, my = o.reduce((q, w) => q + w[1], 0) / n, m = this.point(mx, my, z(mx, my) + (flip ? -thick / 2 : thick / 2), col, a);
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (flip) this.i.push(m, id[j], id[i]); else this.i.push(m, id[i], id[j]); }
      };
      fan(f, false); fan(b, true);
      const f2 = o.map(([x, y]) => this.point(x, y, z(x, y) + thick / 2, col, a)), b2 = o.map(([x, y]) => this.point(x, y, z(x, y) - thick / 2, col, a));
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.i.push(f2[i], b2[i], b2[j], f2[i], b2[j], f2[j]); }
    });
    return this;
  }

  /** Ready-made corners, for instance a part of a person: `color` gives the stuff of each corner, `facing` which way it looks. */
  add(pos: ArrayLike<number>, index: ArrayLike<number>, color: (i: number) => readonly [number, number, number, number], t: Turn = {}, mirror = false, facing?: ArrayLike<number>) {
    this.put(t, () => {
      const k = this.p.length / 3, n = pos.length / 3, flip = this.m.determinant() < 0 !== mirror, s = mirror ? -1 : 1, turn = new Matrix3().getNormalMatrix(this.m);
      for (let i = 0; i < n; i++) { const c = color(i); this.v.set(pos[i * 3] * s, pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(this.m); this.p.push(this.v.x, this.v.y, this.v.z); this.c.push(c[0], c[1], c[2], c[3]); this.w.push(this.windy * Math.max(0, this.v.y)); if (facing) { this.v.set(facing[i * 3] * s, facing[i * 3 + 1], facing[i * 3 + 2]).applyMatrix3(turn).normalize(); this.n.push(this.v.x, this.v.y, this.v.z); } else this.n.push(0, 0, 0); }
      for (let i = 0; i < index.length; i += 3) if (flip) this.i.push(k + index[i], k + index[i + 2], k + index[i + 1]); else this.i.push(k + index[i], k + index[i + 1], k + index[i + 2]);
    });
    return this;
  }

  get empty() { return this.i.length === 0; }
  geometry() {
    const g = new BufferGeometry(), n = this.p.length / 3;
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(this.c), 4));
    g.setAttribute("sway", new BufferAttribute(new Float32Array(this.w), 1));
    g.setIndex(new BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeVertexNormals();
    const own = this.n, to = g.getAttribute("normal").array;
    for (let i = 0; i < own.length; i += 3) if (own[i] || own[i + 1] || own[i + 2]) { to[i] = own[i]; to[i + 1] = own[i + 1]; to[i + 2] = own[i + 2]; }
    return g;
  }
}
