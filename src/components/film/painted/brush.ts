/**
 * Brushes for the painted films: soft curves, light and cached sprites on a 2D canvas.
 * They come from the Bible Comet Christmas film, so every chapter shares its look.
 */
export type Ctx = CanvasRenderingContext2D;
export type P = [number, number];

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
export const easeOut = (v: number) => 1 - Math.pow(1 - clamp(v), 4);
export const easeInOut = (v: number) => { const k = clamp(v); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };

/** Repeatable random numbers, so a scene is painted the same way in every frame. */
export function random(seed: number) {
  let v = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  for (let i = 0; i < 3; i++) v = (v * 16807) % 2147483647;
  return () => (v = (v * 16807) % 2147483647) / 2147483647;
}

// ── colour ──
type RGB = [number, number, number];
const parsed = new Map<string, RGB>();
export function rgb(c: string): RGB {
  let v = parsed.get(c);
  if (!v) { const n = parseInt(c.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; parsed.set(c, v); }
  return v;
}
const mixed = new Map<string, string>();
/** Mix two #rrggbb colours. */
export function blend(a: string, b: string, k: number) {
  const key = `${a}${b}${k}`;
  let v = mixed.get(key);
  if (!v) {
    const p = rgb(a), q = rgb(b);
    v = `#${p.map((n, i) => Math.round(mix(n, q[i], k)).toString(16).padStart(2, "0")).join("")}`;
    if (mixed.size > 6000) mixed.clear();
    mixed.set(key, v);
  }
  return v;
}
export const alpha = (c: string, a: number) => `rgba(${rgb(c).join(",")},${a})`;

// ── shapes ──
/** Trace a smooth curve through the points. */
export function trace(x: Ctx, p: P[], closed = true) {
  const n = p.length;
  const at = (i: number) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
  x.beginPath();
  x.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    x.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  if (closed) x.closePath();
}
export type Fill = string | CanvasGradient;
export function shape(x: Ctx, p: P[], fill: Fill) { trace(x, p); x.fillStyle = fill; x.fill(); }
export function poly(x: Ctx, p: P[], fill: Fill) {
  x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fillStyle = fill; x.fill();
}
export function line(x: Ctx, p: P[], stroke: Fill, width: number) {
  trace(x, p, false); x.strokeStyle = stroke; x.lineWidth = width; x.lineCap = "round"; x.lineJoin = "round"; x.stroke();
}
export function oval(x: Ctx, cx: number, cy: number, rx: number, ry: number, fill: Fill, rot = 0) {
  x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, TAU); x.fillStyle = fill; x.fill();
}
export function box(x: Ctx, a: number, b: number, w: number, h: number, fill: Fill, r = 0) {
  x.fillStyle = fill;
  if (!r) { x.fillRect(a, b, w, h); return; }
  // rounded corners without roundRect, which older phones lack
  const q = Math.min(r, w / 2, h / 2);
  x.beginPath(); x.moveTo(a + q, b); x.arcTo(a + w, b, a + w, b + h, q); x.arcTo(a + w, b + h, a, b + h, q); x.arcTo(a, b + h, a, b, q); x.arcTo(a, b, a + w, b, q); x.closePath(); x.fill();
}
/** An arched opening standing on y. */
export function arch(x: Ctx, cx: number, y: number, w: number, h: number, fill: Fill) {
  x.beginPath(); x.moveTo(cx - w / 2, y); x.lineTo(cx - w / 2, y - h + w / 2); x.arc(cx, y - h + w / 2, w / 2, Math.PI, 0); x.lineTo(cx + w / 2, y); x.closePath(); x.fillStyle = fill; x.fill();
}
export function vertical(x: Ctx, y0: number, y1: number, ...colors: string[]) {
  const g = x.createLinearGradient(0, y0, 0, y1);
  colors.forEach((c, i) => g.addColorStop(i / Math.max(1, colors.length - 1), c));
  return g;
}
export function across(x: Ctx, x0: number, x1: number, ...colors: string[]) {
  const g = x.createLinearGradient(x0, 0, x1, 0);
  colors.forEach((c, i) => g.addColorStop(i / Math.max(1, colors.length - 1), c));
  return g;
}
export function at(x: Ctx, dx: number, dy: number, s: number, draw: () => void, flip = false, rot = 0) {
  x.save(); x.translate(dx, dy); if (rot) x.rotate(rot); x.scale(flip ? -s : s, s); draw(); x.restore();
}

// ── light ──
export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}
const glows = new Map<string, HTMLCanvasElement>();
function glowSprite(color: string, power: number) {
  const key = color + power;
  let c = glows.get(key);
  if (!c) {
    c = canvas(256, 256);
    const x = c.getContext("2d")!, g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (let i = 0; i <= 16; i++) g.addColorStop(i / 16, alpha(color, +Math.pow(1 - i / 16, 2.2 * power).toFixed(4)));
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    glows.set(key, c);
  }
  return c;
}
/** Soft light. It adds to what is under it. */
export function glow(x: Ctx, cx: number, cy: number, r: number, a: number, color = "#ffd68c", power = 1, add = true) {
  if (a <= 0.004 || r <= 0) return;
  const before = x.globalAlpha, op = x.globalCompositeOperation;
  x.globalAlpha = before * Math.min(1, a);
  if (add) x.globalCompositeOperation = "lighter";
  x.drawImage(glowSprite(color, power), cx - r, cy - r, 2 * r, 2 * r);
  x.globalAlpha = before; x.globalCompositeOperation = op;
}
function ray(x: Ctx, len: number, w: number, a: number) {
  const g = x.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, `rgba(255,250,232,${a})`); g.addColorStop(0.25, `rgba(255,226,160,${a * 0.55})`); g.addColorStop(1, "rgba(255,210,130,0)");
  x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.quadraticCurveTo(len * 0.12, -w * 0.25, len, 0); x.quadraticCurveTo(len * 0.12, w * 0.25, 0, w); x.closePath(); x.fill();
}
const STAR: P[] = [[0, 1.25], [90, 2.5], [180, 1.25], [270, 1.7], [45, 0.55], [135, 0.55], [225, 0.55], [315, 0.55]];
/** The star of the Christmas film. `s` is its size, `k` its brightness. */
export function star(x: Ctx, cx: number, cy: number, s: number, k: number, t: number) {
  if (k <= 0) return;
  const p = 1 + 0.05 * Math.sin(t * 2.6) + 0.03 * Math.sin(t * 6.1);
  glow(x, cx, cy, s * 3.6 * p, 0.26 * k, "#ffc46e");
  glow(x, cx, cy, s * 1.1 * p, 0.55 * k, "#ffe8b4");
  x.save(); x.translate(cx, cy); x.globalAlpha *= clamp(k); x.globalCompositeOperation = "lighter";
  STAR.forEach(([d, l], i) => { x.save(); x.rotate((d * Math.PI) / 180); ray(x, s * l * p, s * (i < 4 ? 0.1 : 0.06), 0.95); x.restore(); });
  x.restore();
  glow(x, cx, cy, s * 0.34, k, "#fffdf2", 0.9);
}
/** A beam of light from (cx, cy) down to y, `w` wide at its foot. */
export function beam(x: Ctx, cx: number, cy: number, y: number, w: number, a: number, color = "#ffe8b4", lean = 0) {
  if (a <= 0.004) return;
  x.save(); x.globalCompositeOperation = "lighter"; x.globalAlpha *= clamp(a);
  const g = x.createLinearGradient(0, cy, 0, y);
  g.addColorStop(0, alpha(color, 0.3)); g.addColorStop(0.55, alpha(color, 0.12)); g.addColorStop(1, alpha(color, 0));
  x.fillStyle = g;
  for (const k of [0.3, 0.48, 0.66, 0.84, 1]) { x.beginPath(); x.moveTo(cx - 5, cy); x.lineTo(cx + 5, cy); x.lineTo(cx + lean + w * k, y); x.lineTo(cx + lean - w * k, y); x.closePath(); x.globalAlpha = clamp(a) * 0.55; x.fill(); }
  x.restore();
}

// ── sprites: heavy pictures painted once, then moved about ──
export class Sprites {
  private made = new Map<string, HTMLCanvasElement>();
  /** `density` is pixels for each scene unit. */
  constructor(private density: number) {}
  /** Paint `draw` once inside the box (x0, y0, w, h), and place it. */
  put(x: Ctx, key: string, x0: number, y0: number, w: number, h: number, draw: (c: Ctx) => void, density = this.density) {
    let c = this.made.get(key);
    if (!c) {
      const d = Math.min(density, 2400 / Math.max(w, h));
      c = canvas(w * d, h * d);
      const g = c.getContext("2d")!;
      g.scale(d, d); g.translate(-x0, -y0);
      draw(g);
      this.made.set(key, c);
    }
    x.drawImage(c, x0, y0, w, h);
  }
  /** Give the memory back straight away; phones are slow to collect canvases. */
  clear() { for (const c of this.made.values()) { c.width = 0; c.height = 0; } this.made.clear(); }
}
