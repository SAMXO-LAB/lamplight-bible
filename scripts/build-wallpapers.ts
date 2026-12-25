/**
 * Paints the homepage pictures, one scene per theme, as plain SVG files in public/wallpapers.
 * Run: npx tsx scripts/build-wallpapers.ts
 *
 * Every scene is composed twice: "wide" (1600×1000) keeps its left side quiet for the headline,
 * "tall" (900×1950, phones) keeps everything in the upper half, above the headline. Each comes in
 * three stacked files, back, mid and front, so the browser can move a whole layer without
 * repainting (see ThemeWallpaper.tsx). No filters: only shapes and gradients, which stay cheap.
 * Midnight and Comet have their own pictures (HeroWallpaper.tsx, SpaceWallpaper.tsx).
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type P = [number, number];
interface Frame {
  tall: boolean;
  w: number;
  h: number;
  /** Where the eye should land. */
  fx: number;
  fy: number;
  /** The horizon line. */
  hy: number;
  /** Scale of the main subject. */
  s: number;
}
interface Scene { back: string; mid: string; front: string }

const WIDE: Frame = { tall: false, w: 1600, h: 1000, fx: 1150, fy: 360, hy: 640, s: 1 };
const TALL: Frame = { tall: true, w: 900, h: 1950, fx: 500, fy: 520, hy: 850, s: 1.08 };

const n = (v: number) => Math.round(v * 10) / 10;
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Building blocks ──────────────────────────────────────────────────
type Stop = [offset: number, color: string, opacity?: number];
const stops = (s: Stop[]) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const vert = (id: string, s: Stop[]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(s)}</linearGradient>`;
const round = (id: string, s: Stop[]) => `<radialGradient id="${id}">${stops(s)}</radialGradient>`;
const fill = (f: Frame, paint: string) => `<rect width="${f.w}" height="${f.h}" fill="${paint}"/>`;
const at = (x: number, y: number, s: number, inner: string, extra = "") => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s * 100) / 100})${extra}">${inner}</g>`;
const dot = (x: number, y: number, r: number, c: string, o = 1) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}"${o === 1 ? "" : ` opacity="${n(o * 10) / 10}"`}/>`;

/** A smooth curve through points. */
function curve(p: P[]) {
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}

/** Rolling ground: a few slow waves added together, so it never looks repeated. */
function rolling(f: Frame, y: number, amp: number, seed: number, waves = 1.4): P[] {
  const r = rng(seed), a = r() * 6.28, b = r() * 6.28, c = r() * 6.28, out: P[] = [];
  const k = (f.tall ? 0.62 : 1) * waves;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    out.push([-40 + t * (f.w + 80), y + amp * (0.6 * Math.sin(t * 6.28 * k + a) + 0.3 * Math.sin(t * 6.28 * k * 2.1 + b) + 0.12 * Math.sin(t * 6.28 * k * 4.3 + c))]);
  }
  return out;
}

/** A far mountain range with small crags. */
function range(f: Frame, y: number, amp: number, seed: number, rough = 0.52): P[] {
  const r = rng(seed);
  let p: number[] = [0.3, 0.8, 0.35, 1, 0.45, 0.7, 0.2].map((v) => v * (0.75 + r() * 0.5));
  if (f.tall) p = p.slice(1, 6);
  let j = 0.32;
  for (let k = 0; k < 4; k++) {
    const q: number[] = [];
    for (let i = 0; i < p.length - 1; i++) q.push(p[i], (p[i] + p[i + 1]) / 2 + (r() - 0.5) * j);
    q.push(p[p.length - 1]);
    p = q;
    j *= rough;
  }
  return p.map((v, i) => [-40 + (i / (p.length - 1)) * (f.w + 80), y - v * amp]);
}
const straight = (p: P[]) => p.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("");
const land = (f: Frame, d: string, y0: number, paint: string, extra = "") => `<path d="${d}L${f.w + 40} ${f.h + 40}L-40 ${f.h + 40}Z" fill="${paint}"${extra}/>`.replace("L" + (f.w + 40), `L${f.w + 40} ${n(y0)}L${f.w + 40}`);
const ground = (f: Frame, p: P[], paint: string, craggy = false) => land(f, craggy ? straight(p) : curve(p), p[p.length - 1][1], paint);
const heightAt = (p: P[], x: number) => {
  for (let i = 0; i < p.length - 1; i++) if (x >= p[i][0] && x <= p[i + 1][0]) return p[i][1] + ((x - p[i][0]) / (p[i + 1][0] - p[i][0])) * (p[i + 1][1] - p[i][1]);
  return p[0][1];
};
const mist = (f: Frame, id: string, y: number, h: number) => `<rect x="-40" y="${n(y)}" width="${f.w + 80}" height="${n(h)}" fill="url(#${id})"/>`;
const gull = (x: number, y: number, s: number, c: string, w = 2.4) => at(x, y, s, `<path d="M-20 -5C-13 -13 -5 -10 0 0C5 -10 13 -13 20 -5" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);

function starfield(f: Frame, seed: number, count: number, bottom: number, color: (k: number) => string) {
  const r = rng(seed);
  return Array.from({ length: count }, () => {
    const y = Math.pow(r(), 1.2) * bottom;
    return dot(r() * f.w, y, 0.6 + Math.pow(r(), 3) * 1.9 + (f.tall ? 0.4 : 0), color(r()), 0.3 + (1 - y / bottom) * 0.6);
  }).join("");
}

/** A dove in flight, wings raised, seen from the side and flying left. */
const dove = (body: string, shade: string, line: string) =>
  `<path d="M34 10C62 2 92 6 122 22C108 24 98 26 92 30C102 32 110 36 116 42C92 42 66 36 44 28Z" fill="${shade}"/>` +
  `<path d="M14 -4C26 -46 62 -86 112 -104C110 -92 106 -84 100 -76C108 -78 112 -78 118 -76C106 -58 96 -50 86 -44C92 -44 96 -42 100 -40C84 -22 62 -4 40 6Z" fill="${shade}"/>` +
  `<path d="M-58 -6C-52 -20 -36 -26 -22 -20C-6 -14 18 -12 44 6C52 14 50 24 40 28C14 38 -18 32 -34 14C-40 8 -46 4 -52 2L-66 0Z" fill="${body}"/>` +
  `<path d="M-14 -8C-22 -50 -8 -98 30 -134C34 -122 34 -112 32 -102C38 -106 44 -108 50 -108C46 -92 40 -82 34 -74C40 -76 46 -76 50 -74C44 -46 30 -18 12 4Z" fill="${body}"/>` +
  `<path d="M2 -14C2 -48 12 -78 28 -100M14 -8C18 -36 26 -56 38 -72" fill="none" stroke="${line}" stroke-width="1.6" stroke-linecap="round" opacity=".5"/><circle cx="-44" cy="-9" r="2.1" fill="${line}"/>`;

// ── Heavenly Light: first light above the clouds ─────────────────────
/** A bank of cloud: soft round tops on one long shape, with a single gradient down the whole bank. */
function cloudBank(f: Frame, id: string, y: number, size: number, seed: number, top: string, body: string, end: string) {
  const r = rng(seed);
  let d = `M-60 ${n(y)}`;
  for (let x = -60; x < f.w + 80; ) {
    const step = size * (1 + r() * 1.5), lift = step * (0.42 + r() * 0.2), y2 = y + (r() - 0.5) * size * 0.5;
    d += `C${n(x + step * 0.02)} ${n(y - lift * 1.25)} ${n(x + step * 0.98)} ${n(y - lift * 1.25)} ${n(x + step)} ${n(y2)}`;
    x += step;
  }
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${n(y - size)}" x2="0" y2="${n(y + size * 2.4)}">${stops([[0, top], [0.45, body], [1, end]])}</linearGradient></defs><path d="${d}V${f.h + 40}H-60Z" fill="url(#${id})"/>`;
}
const puff = (x: number, y: number, s: number, paint: string, o: number) =>
  at(x, y, s, `<path d="M-150 30C-178 30 -186 -2 -158 -10C-160 -40 -120 -52 -100 -34C-88 -76 -26 -84 -4 -46C22 -66 66 -54 72 -22C100 -36 136 -18 130 8C156 8 158 30 138 30Z" fill="${paint}" opacity="${o}"/>`);

function heavenly(f: Frame): Scene {
  const { fx, fy, hy, s } = f;
  const r = rng(12);
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * 6.283 + r() * 0.2, w = 0.035 + r() * 0.05, l = 620 + r() * 420;
    return `<path d="M0 0L${n(Math.cos(a - w) * l)} ${n(Math.sin(a - w) * l)}L${n(Math.cos(a + w) * l)} ${n(Math.sin(a + w) * l)}Z"/>`;
  }).join("");
  const y = hy + (f.tall ? 20 : 30);
  return {
    back:
      `<defs>${vert("a", [[0, "#efd3a0"], [f.tall ? 0.2 : 0.35, "#f7e3bb"], [f.tall ? 0.46 : 0.72, "#fdf3dc"], [1, "#f8f3ea"]])}${round("g", [[0, "#ffffff", 1], [0.16, "#fffbe9", 0.95], [0.45, "#ffeebd", 0.45], [1, "#ffeebd", 0]])}` +
      `<radialGradient id="r" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="900">${stops([[0, "#ffffff", 0.75], [0.5, "#fff6d8", 0.28], [1, "#fff6d8", 0]])}</radialGradient></defs>` +
      fill(f, "url(#a)") + at(fx, fy, 1, `<g fill="url(#r)">${rays}</g><circle r="${470 * s}" fill="url(#g)"/><circle r="${84 * s}" fill="#ffffff"/>`),
    mid:
      `<defs>${vert("c", [[0, "#ffffff"], [1, "#fbeed6"]])}</defs>` +
      puff(fx - (f.tall ? 330 : 480), fy + (f.tall ? 190 : 170), 0.62, "url(#c)", 0.85) + puff(fx + (f.tall ? 330 : 370), fy - 60, 0.95, "url(#c)", 0.9) + puff(fx + (f.tall ? 210 : 190), fy + 190, 0.55, "url(#c)", 0.8),
    front:
      cloudBank(f, "d", y - 6, 92, 3, "#fffaf0", "#f6e0b6", "#f8f3ea") + cloudBank(f, "e", y + 74, 120, 8, "#ffffff", "#f8e8cb", "#f8f3ea") + cloudBank(f, "h", y + 178, 150, 26, "#ffffff", "#fbf2e1", "#f8f3ea") +
      at(fx - (f.tall ? 236 : 236), fy + (f.tall ? 20 : -130), 0.82 * s, dove("#ffffff", "#ecd5a8", "#a07c42")),
  };
}

// ── Parchment Classic: a caravan crossing the dunes ──────────────────
const camel = (c: string, rider: boolean) =>
  `<g fill="${c}"><path d="M-46 -52C-44 -66 -30 -70 -20 -76C-12 -92 6 -92 14 -76C22 -70 32 -68 38 -64C46 -66 50 -76 52 -90C53 -100 58 -106 66 -106C76 -107 84 -102 86 -97C86 -93 80 -92 72 -93C67 -92 66 -86 65 -78C63 -62 56 -50 44 -44C30 -38 -26 -38 -40 -42C-46 -44 -47 -48 -46 -52Z"/>` +
  `<path d="M-42 -50L-34 -46L-33 -24L-37 0L-42 0L-39 -24ZM-30 -46L-20 -46L-23 -24L-20 0L-25 0L-29 -24ZM28 -46L38 -48L36 -24L41 0L36 0L31 -24ZM38 -48L48 -50L42 -24L38 0L33 0L37 -24Z"/><path d="M-45 -56C-52 -48 -51 -38 -53 -30L-50 -30C-48 -38 -47 -46 -42 -52Z"/>` +
  (rider ? `<path d="M-14 -80C-12 -100 -8 -114 -2 -120C-6 -128 -1 -136 6 -135C13 -134 14 -126 10 -120C18 -112 22 -96 24 -80C14 -70 -6 -70 -14 -80Z"/>` : `<path d="M-22 -72C-20 -86 -10 -92 -2 -90C8 -92 18 -84 20 -70Z"/>`) + `</g>`;

function parchment(f: Frame): Scene {
  const { fx, fy, hy, s, w, h } = f;
  // each dune: a lit face, and a shaded face that falls away from its crest
  const dune = (y: number, px: number, rise: number, lit: string, dark: string) =>
    `<path d="M-40 ${n(y + 40)}C${n(px * 0.4)} ${n(y + 30)} ${n(px * 0.75)} ${n(y - rise)} ${n(px)} ${n(y - rise)}C${n(px + (w - px) * 0.35)} ${n(y - rise + 6)} ${n(px + (w - px) * 0.6)} ${n(y + 34)} ${w + 40} ${n(y + 20)}L${w + 40} ${h + 40}L-40 ${h + 40}Z" fill="${lit}"/>` +
    `<path d="M${n(px)} ${n(y - rise)}C${n(px + (w - px) * 0.35)} ${n(y - rise + 6)} ${n(px + (w - px) * 0.6)} ${n(y + 34)} ${w + 40} ${n(y + 20)}L${w + 40} ${h + 40}L${n(px + 120)} ${h + 40}C${n(px + 210)} ${n(y + 190)} ${n(px - 90)} ${n(y + 90)} ${n(px)} ${n(y - rise)}Z" fill="${dark}"/>`;
  const line = hy + (f.tall ? 6 : 8);
  const walk = f.tall ? [[250, 0.78, 1], [410, 0.82, 0], [580, 0.86, 1]] : [[900, 0.74, 1], [1050, 0.78, 0], [1205, 0.82, 1]];
  return {
    back:
      `<defs>${vert("a", [[0, "#e2c48c"], [f.tall ? 0.24 : 0.4, "#ecd6a9"], [f.tall ? 0.46 : 0.7, "#f6e8c9"], [1, "#efe2c6"]])}${round("g", [[0, "#fff8e2", 0.9], [0.4, "#fbeac0", 0.45], [1, "#fbeac0", 0]])}</defs>` +
      fill(f, "url(#a)") + at(fx, fy, s, `<circle r="380" fill="url(#g)"/><circle r="118" fill="#fbf0d4"/>`),
    mid: gull(fx - 230, fy - 60, 0.9, "#8a6236") + gull(fx - 180, fy - 92, 0.66, "#8a6236") + gull(fx - 290, fy - 96, 0.56, "#8a6236"),
    front:
      `<defs>${vert("d", [[0, "#dcb67c"], [0.4, "#efe2c6"]])}${vert("e", [[0, "#c79c60"], [0.4, "#efe2c6"]])}${vert("j", [[0, "#e9cc98"], [0.35, "#efe2c6"]])}${vert("k", [[0, "#c0935a"], [0.24, "#efe2c6"]])}</defs>` +
      dune(hy - 34, w * (f.tall ? 0.78 : 0.84), 62, "#e6c792", "#d9b57b") + dune(line, w * (f.tall ? 0.34 : 0.5), 46, "url(#d)", "url(#e)") +
      `<g>${walk.map(([x, k, rider]) => at(x, line + (f.tall ? -10 : -19) + (x > w * 0.5 ? (x - w * 0.5) * 0.045 : 0), k * s, camel("#5e3b1d", Boolean(rider)))).join("")}</g>` +
      dune(hy + 120, w * (f.tall ? 0.7 : 0.72), 58, "url(#j)", "url(#k)"),
  };
}

// ── Olive Garden: one old olive tree on a terraced hill ──────────────
function oliveTree(seed: number) {
  const r = rng(seed);
  const trunk =
    `<path d="M-34 0C-22 -20 -26 -44 -20 -62C-16 -82 -40 -96 -62 -116L-54 -122C-34 -110 -18 -104 -8 -92C-8 -112 -14 -134 -22 -152L-13 -155C-4 -138 4 -120 5 -100C16 -112 34 -122 50 -136L57 -129C42 -112 24 -98 20 -78C16 -54 26 -26 40 0C28 -6 22 -3 14 -8C6 0 -6 -1 -12 -7C-20 -3 -26 -3 -34 0Z" fill="#6f5a3d"/>` +
    `<path d="M4 -94C2 -66 0 -40 8 -10M-10 -60C-12 -40 -16 -24 -22 -8M16 -70C14 -50 20 -28 28 -8" fill="none" stroke="#4f3f29" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>`;
  const lobes: [number, number, number, number][] = [[-84, -136, 50, 36], [-36, -172, 56, 42], [22, -186, 60, 44], [74, -152, 56, 38], [-4, -138, 62, 34], [108, -128, 34, 24], [-116, -118, 32, 22]];
  let out = "";
  lobes.forEach(([x, y, a, b]) => (out += `<ellipse cx="${x}" cy="${y + 7}" rx="${a}" ry="${b}" fill="#5f7340" opacity=".9"/>`));
  const tones = ["#6d8249", "#83985b", "#9bad72", "#b7c48f", "#566a39"];
  for (let i = 0; i < 520; i++) {
    const [x, y, a, b] = lobes[Math.floor(r() * lobes.length)];
    const t = r() * 6.28, q = Math.sqrt(r()) * 1.1, lx = x + Math.cos(t) * a * q, ly = y + Math.sin(t) * b * q;
    const up = ly < y ? 1 : 0;
    out += `<ellipse cx="${n(lx)}" cy="${n(ly)}" rx="${n(6 + r() * 4)}" ry="2.3" fill="${tones[Math.min(4, Math.floor(r() * 3) + up * (r() > 0.45 ? 1 : 0) + (up ? 0 : r() > 0.7 ? 4 : 0))]}" transform="rotate(${Math.round(r() * 180)} ${n(lx)} ${n(ly)})"/>`;
  }
  for (let i = 0; i < 16; i++) {
    const [x, y, a, b] = lobes[Math.floor(r() * 5)];
    out += dot(x + (r() - 0.5) * a * 1.5, y + r() * b, 3, "#3f4d2a");
  }
  return trunk + out;
}

function olive(f: Frame): Scene {
  const { fx, fy, hy, s, w } = f;
  const near = f.tall ? hy + 30 : hy + 40;
  const tx = f.tall ? 560 : 1190;
  const hill: P[] = f.tall
    ? [[-40, near + 96], [160, near + 60], [380, near + 10], [560, near - 6], [740, near + 14], [940, near + 60]]
    : [[-40, near + 130], [300, near + 116], [640, near + 70], [940, near + 14], [1190, near - 8], [1420, near + 14], [1640, near + 54]];
  const terraces = [0, 1, 2, 3].map((i) => `<path d="${curve(hill.map(([x, y]) => [x, y + 46 + i * 44 + (x - tx) * 0.02 * i] as P))}" fill="none" stroke="#7c8a57" stroke-width="${3 - i * 0.4}" opacity="${n((0.42 - i * 0.09) * 10) / 10}"/>`).join("");
  const r = rng(9);
  const cypress = (x: number, y: number, k: number, c: string) => at(x, y, k, `<path d="M0 -100C10 -74 13 -28 5 0L-5 0C-13 -28 -10 -74 0 -100Z" fill="${c}"/>`);
  const far = rolling(f, hy - 34, 26, 5, 1.2), mid = rolling(f, hy + 4, 24, 14, 1.5);
  return {
    back:
      `<defs>${vert("a", [[0, "#d3dcb4"], [f.tall ? 0.22 : 0.4, "#e4e9cb"], [f.tall ? 0.44 : 0.68, "#f7f5de"], [1, "#e9ead9"]])}${round("g", [[0, "#fffdf0", 1], [0.2, "#fdf8d8", 0.75], [1, "#fdf8d8", 0]])}</defs>` +
      fill(f, "url(#a)") + at(fx - (f.tall ? 190 : 180), fy - (f.tall ? 20 : 110), s, `<circle r="330" fill="url(#g)"/><circle r="62" fill="#fffdf2"/>`) +
      ground(f, range(f, hy - 40, 96, 4, 0.4), "#ccd6b0") + ground(f, rolling(f, hy - 66, 24, 31, 1.1), "#bfcb9f"),
    mid: gull(fx - (f.tall ? 60 : -90), fy - 130, 0.8, "#7c8a57") + gull(fx - (f.tall ? 6 : -144), fy - 160, 0.6, "#7c8a57"),
    front:
      `<defs>${vert("b", [[0, "#b1bf8c"], [0.3, "#d5dcbd"]])}${vert("c", [[0, "#9dae75"], [0.3, "#d5dcbd"]])}${vert("d", [[0, "#8fa164"], [0.12, "#a9b783"], [f.tall ? 0.42 : 0.8, "#e9ead9"]])}</defs>` +
      ground(f, far, "url(#b)") +
      Array.from({ length: f.tall ? 6 : 11 }, () => { const x = r() * w; return cypress(x, heightAt(far, x) + 6, 0.3 + r() * 0.16, "#7f9159"); }).join("") +
      ground(f, mid, "url(#c)") +
      (f.tall ? [[96, 0.62], [136, 0.8], [812, 0.7]] : [[700, 0.62], [740, 0.84], [1480, 0.74], [1522, 0.56]]).map(([x, k]) => cypress(x, heightAt(mid, x) + 14, k, "#66794a")).join("") +
      ground(f, hill, "url(#d)") + terraces + `<ellipse cx="${tx + 14}" cy="${near - 2}" rx="${118 * s}" ry="9" fill="#56643a" opacity=".32"/>` + at(tx, near + 2, 1.24 * s, oliveTree(77)),
  };
}

// ── Royal Burgundy: the city of David under a gold moon ──────────────
function burgundy(f: Frame): Scene {
  const { fx, fy, hy, s } = f;
  const r = rng(41);
  const mx = fx + (f.tall ? 20 : 30), my = fy + (f.tall ? 70 : 60);
  let city = "", win = "";
  const base = hy + 6;
  const spanA = f.tall ? 110 : 760, spanB = f.tall ? 860 : 1540;
  for (let x = spanA; x < spanB; ) {
    const k = 1 - Math.abs((x - mx) / ((spanB - spanA) * 0.6)), bw = 26 + r() * 34, bh = 22 + r() * 26 + k * 48;
    city += `<rect x="${n(x)}" y="${n(base - bh)}" width="${n(bw + 1)}" height="${n(bh + 60)}"/>`;
    const top = r();
    if (top > 0.74) city += `<path d="M${n(x + 4)} ${n(base - bh)}a${n(bw / 2 - 4)} ${n(bw / 2 - 4)} 0 0 1 ${n(bw - 8)} 0Z"/>`;
    else if (top < 0.18) city += `<path d="M${n(x + bw * 0.3)} ${n(base - bh)}v-22h${n(bw * 0.34)}v22Z"/>`;
    for (let i = 0; i < 2; i++) if (r() > 0.42) win += `<rect x="${n(x + 6 + r() * (bw - 14))}" y="${n(base - bh + 9 + r() * (bh * 0.55))}" width="4" height="6.4" rx="2"/>`;
    x += bw;
  }
  // the temple stands above the houses
  const temple = at(mx, base - 58, 0.95 * s, `<path d="M-92 40V-30H-84V-40H-50V-88H-58V-98H58V-88H50V-40H84V-30H92V40Z"/>`);
  const door = at(mx, base - 58, 0.95 * s, `<path d="M-12 34V-24a12 12 0 0 1 24 0V34Z" fill="#f0c678"/><path d="M-38 34V-74M-25 34V-74M25 34V-74M38 34V-74" stroke="#b9743f" stroke-width="5" opacity=".55"/><path d="M-58 -93H58M-50 -78H50" stroke="#e8b566" stroke-width="2.6" opacity=".75"/>`);
  let wall = `M${spanA - 40} ${base + 90}V${base + 4}`;
  for (let x = spanA - 40; x < spanB + 40; x += 24) wall += `h12v-9h12v9`;
  wall += `V${base + 90}Z`;
  for (const x of [spanA - 52, spanB + 12]) wall += `M${x} ${base + 90}V${base - 22}h9v-9h9v9h9v-9h9v9h9v-9h9v9V${base + 90}Z`;
  const slope = (y: number): P[] => (f.tall ? [[-40, y + 64], [120, y + 24], [420, y], [720, y + 10], [940, y + 44]] : [[-40, y + 120], [420, y + 92], [760, y + 26], [1140, y], [1480, y + 12], [1640, y + 40]]);
  return {
    back:
      `<defs>${vert("a", [[0, "#1c070b"], [f.tall ? 0.2 : 0.35, "#38101a"], [f.tall ? 0.38 : 0.58, "#66202a"], [f.tall ? 0.45 : 0.68, "#94423a"], [1, "#2a0f14"]])}${round("g", [[0, "#ffe2a0", 0.75], [0.3, "#eab065", 0.34], [1, "#c9604a", 0]])}${vert("m", [[0, "#fdebbd"], [1, "#e6b465"]])}</defs>` +
      fill(f, "url(#a)") + starfield(f, 6, f.tall ? 70 : 90, hy * 0.72, (k) => (k > 0.6 ? "#ffd9a0" : "#fff3e2")) +
      at(mx, my, s, `<circle r="440" fill="url(#g)"/><circle r="138" fill="url(#m)"/><g fill="#d79f52" opacity=".16"><circle cx="-42" cy="-28" r="30"/><circle cx="26" cy="-58" r="17"/><circle cx="44" cy="22" r="34"/><circle cx="-20" cy="52" r="20"/></g>`),
    mid: starfield(f, 19, f.tall ? 26 : 36, hy * 0.6, () => "#ffe7bd"),
    front:
      `<defs>${vert("b", [[0, "#6d2430"], [1, "#4a1822"]])}${vert("c", [[0, "#3b121b"], [0.35, "#2a0f14"]])}${vert("d", [[0, "#4a1822"], [0.4, "#2a0f14"]])}</defs>` +
      ground(f, range(f, hy - 6, 74, 15, 0.45), "url(#b)", true) + `<g fill="#40131d">${city}</g><g fill="#34101a">${temple}</g>` + door + `<g fill="#ffd58c" opacity=".85">${win}</g>` +
      `<path d="${wall}" fill="#2c0d15"/>` + ground(f, slope(base + 36), "url(#c)") + `<path d="${curve(slope(base + 36))}" fill="none" stroke="#e0a15c" stroke-width="1.6" opacity=".3"/>`,
  };
}

// ── Ocean of Peace: a fishing boat on the Sea of Galilee ─────────────
function ocean(f: Frame): Scene {
  const { fx, fy, hy, s, w } = f;
  const r = rng(33);
  const sx = fx - (f.tall ? 170 : 140), by = hy + (f.tall ? 84 : 92), bx = fx + (f.tall ? 40 : 90);
  const glints = Array.from({ length: f.tall ? 60 : 90 }, () => {
    const k = Math.pow(r(), 1.5), y = hy + 10 + k * 260, spread = 40 + k * 210, x = sx + (r() - 0.5) * 2 * spread, l = 14 + k * 60 * r();
    return `<path d="M${n(x - l)} ${n(y)}h${n(l * 2)}" opacity="${n((0.9 - k * 0.6) * 10) / 10}"/>`;
  }).join("");
  const ripples = Array.from({ length: 26 }, () => {
    const k = r(), y = hy + 20 + k * 240, x = r() * w, l = 20 + k * 60;
    return `<path d="M${n(x - l)} ${n(y)}q${n(l / 2)} -3 ${n(l)} 0t${n(l)} 0" opacity="${n((0.5 - k * 0.3) * 10) / 10}"/>`;
  }).join("");
  const boat =
    `<path d="M4 -196C44 -164 66 -112 74 -44L4 -38Z" fill="#fdfaf2"/><path d="M4 -196C44 -164 66 -112 74 -44L46 -42C44 -104 30 -156 4 -196Z" fill="#dfe5e8"/><path d="M-4 -178C-32 -146 -50 -96 -54 -48L-4 -42Z" fill="#eef1f1"/>` +
    `<path d="M0 -206V-18" stroke="#4a4038" stroke-width="4.4" stroke-linecap="round"/><path d="M-88 -30C-72 -24 -40 -20 0 -20C42 -20 78 -26 100 -38C92 -8 72 14 48 18H-40C-64 14 -82 -4 -88 -30Z" fill="#5b4a3c"/><path d="M-88 -30C-72 -24 -40 -20 0 -20C42 -20 78 -26 100 -38L98 -29C76 -17 42 -11 0 -11C-40 -11 -70 -15 -85 -21Z" fill="#8a7058"/>`;
  return {
    back:
      `<defs>${vert("a", [[0, "#b4cadb"], [0.55, "#d6e3eb"], [1, "#f6f2e6"]])}${round("g", [[0, "#fffdf4", 1], [0.22, "#fff7de", 0.7], [1, "#fff7de", 0]])}${vert("k", [[0, "#e4ebec"], [0.08, "#b5cad8"], [f.tall ? 0.16 : 0.34, "#97b6ca"], [f.tall ? 0.36 : 0.8, "#e6ebef"], [1, "#e6ebef"]])}${vert("m", [[0, "#ffffff", 0], [1, "#f4f3ec", 0.75]])}</defs>` +
      `<rect width="${w}" height="${hy + 2}" fill="url(#a)"/>` + at(sx, fy + (f.tall ? 60 : 50), s, `<circle r="380" fill="url(#g)"/><circle r="66" fill="#fffef8"/>`) +
      `<path d="${straight(range(f, hy, 150, 23, 0.44))}V${hy}H-40Z" fill="#bacddb"/>` + `<path d="${straight(range(f, hy, 96, 62, 0.44))}V${hy}H-40Z" fill="#9db7c9"/>` + mist(f, "m", hy - 90, 90) +
      `<rect y="${hy}" width="${w}" height="${f.h - hy}" fill="url(#k)"/><g stroke="#fffdf2" stroke-width="2.6" stroke-linecap="round">${glints}</g><g stroke="#6f94ad" stroke-width="2" fill="none" stroke-linecap="round">${ripples}</g>`,
    mid:
      `<defs>${vert("v", [[0, "#5b7488", 0.42], [1, "#5b7488", 0]])}</defs>` +
      at(bx, by, 1.12 * s, `<path d="M-46 20H54C46 70 30 120 6 168C-14 120 -34 70 -46 20Z" fill="url(#v)"/>` + boat + `<path d="M-120 20q14 -5 28 0t28 0t28 0t28 0t28 0t28 0t28 0t28 0" fill="none" stroke="#f7fbfc" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>`),
    front: gull(fx + (f.tall ? 210 : 230), fy - 80, 1, "#5d7d95") + gull(fx + (f.tall ? 268 : 292), fy - 112, 0.72, "#5d7d95") + gull(fx + (f.tall ? 156 : 176), fy - 122, 0.6, "#5d7d95"),
  };
}

// ── Rosewater: an almond branch in blossom ───────────────────────────
const blossom = (r: () => number, big: number) => {
  const turn = r() * 72;
  let o = "";
  for (let i = 0; i < 5; i++) o += `<path d="M0 0C-13 -8 -13 -27 -4 -30L0 -26L4 -30C13 -27 13 -8 0 0Z" fill="${["#fff7f5", "#fdeceb", "#fbdfe0"][Math.floor(r() * 3)]}" stroke="#eab9bd" stroke-width=".8" transform="rotate(${n(turn + i * 72)})"/>`;
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28 + r(); o += `<path d="M0 0L${n(Math.cos(a) * 10)} ${n(Math.sin(a) * 10)}" stroke="#d47f8b" stroke-width="1"/>` + dot(Math.cos(a) * 11, Math.sin(a) * 11, 1.5, "#d99a4e"); }
  return `<g transform="scale(${n(big * 100) / 100})">${o}<circle r="3.6" fill="#c9616f"/></g>`;
};
function rosewater(f: Frame): Scene {
  const { fx, fy, hy, s, w } = f;
  const r = rng(58);
  // the branch grows in from the right edge
  const q = (x: number, y: number): P => (f.tall ? [w + 40 - x * 0.98, 250 + y * 0.98] : [w + 40 - x * 1.02, 196 + y * 0.94]);
  const limb: P[] = [q(0, 20), q(150, 74), q(300, 104), q(440, 170), q(570, 196), q(690, 256)];
  const twigs: P[][] = [[q(150, 74), q(220, 20), q(310, -8), q(380, -50)], [q(300, 104), q(340, 180), q(420, 244), q(470, 320)], [q(440, 170), q(520, 118), q(600, 100)], [q(210, 90), q(214, 170), q(262, 240)], [q(570, 196), q(610, 262), q(624, 320)]];
  const wood = `<g fill="none" stroke="#7d5450" stroke-linecap="round">` + limb.slice(0, -1).map((_, i) => `<path d="${curve(limb.slice(0, limb.length - i))}" stroke-width="${n(3 + i * 2.1)}"/>`).join("") + twigs.map((t) => `<path d="${curve(t)}" stroke-width="4"/>`).join("") + `</g>`;
  const spots: [number, number, number][] = [];
  const along = (p: P[], step: number, j: number, from = 0) => { for (let i = 0; i < p.length - 1; i++) for (let k = i === 0 ? from : 0; k < 1; k += step) spots.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k + (r() - 0.5) * j, p[i][1] + (p[i + 1][1] - p[i][1]) * k + (r() - 0.5) * j, 0.72 + r() * 0.46]); };
  along(limb, 0.42, 34, 0.5);
  twigs.forEach((t) => along(t, 0.5, 22, 0.5));
  twigs.forEach((t) => spots.push([...t[t.length - 1], 0.95] as [number, number, number]));
  const flowers = spots.map(([x, y, k]) => at(x, y, k * (f.tall ? 1.16 : 1.08), blossom(r, 1))).join("");
  const buds = [limb[limb.length - 1], ...twigs.map((t) => t[t.length - 2])].map(([x, y]) => `<g transform="translate(${n(x - 10)} ${n(y + 12)}) rotate(${n(r() * 60 + 10)})"><ellipse rx="6" ry="9" fill="#e8a1a8"/><path d="M-5 5Q0 12 5 5Z" fill="#8f6d5a"/></g>`).join("");
  const fall = Array.from({ length: f.tall ? 13 : 18 }, () => { const x = (f.tall ? 60 : 620) + r() * (f.tall ? 780 : 900), y = fy - 60 + r() * (f.tall ? 480 : 500); return `<path d="M0 0C-8 -6 -8 -17 -2 -19L0 -16L2 -19C8 -17 8 -6 0 0Z" fill="${r() > 0.5 ? "#f7c9cb" : "#fff4f2"}" transform="translate(${n(x)} ${n(y)}) rotate(${n(r() * 360)}) scale(${n((0.7 + r() * 0.6) * 10) / 10})"/>`; }).join("");
  return {
    back:
      `<defs>${vert("a", [[0, "#f0c3bd"], [f.tall ? 0.2 : 0.36, "#f7d9d3"], [f.tall ? 0.42 : 0.68, "#fdf0e9"], [1, "#f7ede9"]])}${round("g", [[0, "#fffaf5", 0.95], [0.3, "#ffeee4", 0.6], [1, "#ffeee4", 0]])}${vert("b", [[0, "#ecc3bf"], [0.24, "#f7ede9"]])}${vert("c", [[0, "#e2b0ae"], [0.26, "#f7ede9"]])}${vert("d", [[0, "#d79c9e"], [0.3, "#f7ede9"]])}${vert("m", [[0, "#fdf0e9", 0], [0.6, "#fdf0e9", 0.6], [1, "#fdf0e9", 0]])}</defs>` +
      fill(f, "url(#a)") + at(fx - (f.tall ? 190 : 120), fy + (f.tall ? 110 : 110), s, `<circle r="330" fill="url(#g)"/><circle r="88" fill="#fffaf6"/>`) +
      ground(f, range(f, hy + 10, 92, 27, 0.42), "url(#b)") + mist(f, "m", hy - 50, 110) + ground(f, rolling(f, hy + 40, 34, 7, 1.3), "url(#c)") + ground(f, rolling(f, hy + 116, 40, 18, 1.1), "url(#d)"),
    mid: fall,
    front: wood + buds + flowers,
  };
}

// ── Minimal White: a few fine lines ──────────────────────────────────
function minimal(f: Frame): Scene {
  const { fx, fy, hy, s } = f;
  const cx = f.tall ? 560 : 1190;
  const top = hy - (f.tall ? 40 : 60);
  const hill: P[] = f.tall
    ? [[-40, top + 170], [130, top + 150], [330, top + 60], [cx, top], [760, top + 64], [940, top + 128]]
    : [[-40, top + 232], [420, top + 224], [760, top + 160], [990, top + 40], [cx, top], [1390, top + 44], [1640, top + 150]];
  const second = hill.map(([x, y], i) => [x, y + 74 + (i % 2) * 18] as P);
  const third = hill.map(([x, y], i) => [x, y + 150 + ((i + 1) % 2) * 22] as P);
  const ink = `fill="none" stroke="#1c1c1c" stroke-linecap="round"`;
  return {
    back: `<defs>${vert("a", [[0, "#ffffff"], [1, "#ffffff"]])}${round("g", [[0, "#f3f3f3"], [0.86, "#f6f6f6"], [1, "#f9f9f9"]])}</defs>` + fill(f, "#ffffff") + at(cx - (f.tall ? 90 : 90), fy + (f.tall ? 50 : 40), s, `<circle r="172" fill="url(#g)"/><circle r="172" ${ink} stroke-width="1.5"/>`),
    mid: gull(fx - (f.tall ? 330 : 290), fy - (f.tall ? 30 : 150), 0.9, "#1c1c1c", 1.8) + gull(fx - (f.tall ? 276 : 236), fy - (f.tall ? 58 : 178), 0.66, "#1c1c1c", 2),
    front:
      `<defs>${vert("b", [[0, "#ffffff"], [1, "#ffffff"]])}</defs>` + ground(f, hill, "#ffffff") + `<path d="${curve(hill)}" ${ink} stroke-width="2"/>` +
      `<path d="M${cx} ${n(top)}v${n(-128 * s)}M${n(cx - 34 * s)} ${n(top - 88 * s)}h${n(68 * s)}" ${ink} stroke-width="4"/>` +
      ground(f, second, "#ffffff") + `<path d="${curve(second)}" ${ink} stroke-width="1.4" opacity=".5"/>` + ground(f, third, "#ffffff") + `<path d="${curve(third)}" ${ink} stroke-width="1.2" opacity=".25"/>`,
  };
}

// ── Vintage Bible: the ark, engraved as in an old family Bible ───────
function vintage(f: Frame): Scene {
  const { fx, fy, hy, s, w } = f;
  const r = rng(71), ink = "#5d3f25";
  const sx = fx + (f.tall ? 20 : 10), sy = fy + (f.tall ? 30 : 20);
  const rays = Array.from({ length: 96 }, (_, i) => {
    const a = (i / 96) * 6.283, l = i % 4 === 0 ? 360 : i % 2 ? 230 : 290, k = 104 + (i % 2) * 8;
    return `M${n(Math.cos(a) * k)} ${n(Math.sin(a) * k)}L${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)}`;
  }).join("");
  const wave = (y: number, len: number, amp: number, o: number, sw: number, shift: number) => {
    let d = `M${n(-60 - shift)} ${n(y)}`;
    for (let x = -60 - shift; x < w + 60; x += len) d += `q${n(len * 0.3)} ${n(-amp * 1.7)} ${n(len * 0.55)} ${n(-amp * 0.2)}q${n(len * 0.1)} ${n(amp * 0.9)} ${n(len * 0.45)} ${n(amp * 0.2)}`;
    return `<path d="${d}" stroke-width="${sw}" opacity="${o}"/>`;
  };
  const rows = Array.from({ length: 15 }, (_, i) => wave(hy + 58 + i * (9 + i * 1.5), 62 + i * 9, 5 + i * 0.8, n(Math.max(0.08, 0.75 - i * 0.048) * 100) / 100, n((2 - i * 0.05) * 10) / 10, r() * 60)).join("");
  // engraved cloud: an outline with a few inner arcs
  const cloud = (x: number, y: number, k: number) => at(x, y, k, `<path d="M-110 26C-138 24 -138 -8 -108 -10C-104 -40 -62 -46 -48 -24C-34 -56 22 -56 32 -22C54 -38 92 -24 88 2C116 0 122 26 98 28" /><path d="M-92 14C-92 0 -80 -4 -70 2M-36 6C-36 -14 -12 -22 2 -8M44 10C46 -4 60 -8 70 0M-60 26H-18M6 28H64" stroke-width="1.5" opacity=".7"/>`);
  const hull = "M-196 -34C-150 -14 -80 -6 0 -6C84 -6 156 -16 206 -40C196 14 166 58 122 74H-112C-158 58 -188 16 -196 -34Z";
  const hatch = Array.from({ length: 7 }, (_, i) => `<path d="M${-188 + i * 7} ${-20 + i * 13}C-120 ${2 + i * 11} 110 ${2 + i * 11} ${198 - i * 8} ${-26 + i * 14}"/>`).join("");
  const shade = Array.from({ length: 17 }, (_, i) => `<path d="M${44 + i * 8.6} ${n(-6 - i * 0.9)}l${n(-6 - i * 0.7)} ${n(74 - i * 3.6)}"/>`).join("");
  const ark =
    `<path d="${hull}" fill="#cfae7c"/><g fill="none" stroke="${ink}" stroke-linecap="round"><g stroke-width="1.6" opacity=".75">${hatch}</g><g stroke-width="1.3" opacity=".6">${shade}</g><path d="${hull}" stroke-width="3.2" stroke-linejoin="round"/></g>` +
    `<path d="M-112 -14V-78H118V-16C60 -6 -50 -5 -112 -14Z" fill="#e6cfa3"/><path d="M-136 -76L-100 -122H104L142 -76Z" fill="#b88f5c"/><g fill="none" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round"><path d="M-112 -14V-78M118 -78V-17M-136 -76L-100 -122H104L142 -76Z" stroke-width="3"/>` +
    `<path d="M-126 -88H132M-117 -100H122M-108 -111H113" stroke-width="1.4" opacity=".7"/><path d="M-112 -56H118M-112 -36H118" stroke-width="1.3" opacity=".5"/><path d="M66 -74V-14M78 -74V-15M90 -74V-16M102 -74V-17" stroke-width="1.3" opacity=".6"/></g>` +
    `<g fill="#5d3f25"><path d="M-20 -14V-50a16 16 0 0 1 32 0V-13Z"/><rect x="-86" y="-60" width="17" height="19" rx="2"/><rect x="-54" y="-60" width="17" height="19" rx="2"/><rect x="38" y="-60" width="17" height="19" rx="2"/></g>`;
  const by = hy + 28;
  return {
    back:
      `<defs>${vert("a", [[0, "#dcc698"], [f.tall ? 0.24 : 0.4, "#e8d6b0"], [f.tall ? 0.45 : 0.7, "#f0e4c9"], [1, "#e8dcc3"]])}${round("g", [[0, "#fbf1d6", 0.95], [1, "#fbf1d6", 0]])}</defs>` + fill(f, "url(#a)") +
      at(sx, sy, s, `<circle r="360" fill="url(#g)"/><path d="${rays}" stroke="#9a7444" stroke-width="1.5" stroke-linecap="round" opacity=".62"/><circle r="86" fill="#f7e8c2" stroke="#7f5a32" stroke-width="2.4"/><circle r="78" fill="none" stroke="#7f5a32" stroke-width="1" opacity=".6"/>`) +
      `<g fill="none" stroke="#7f5a32" stroke-width="2.2" stroke-linecap="round">${cloud(sx - (f.tall ? 330 : 390), sy + (f.tall ? 40 : -200), 0.86)}${cloud(sx + (f.tall ? 340 : 350), sy - 50, 0.92)}</g>`,
    mid: at(fx + (f.tall ? 0 : 20), by, (f.tall ? 1.16 : 1.1) * s, ark) + at(sx - (f.tall ? 230 : 216), sy + (f.tall ? 170 : 128), 0.42, dove("#fbf4e0", "#e4d0a6", "#5d3f25")),
    front:
      `<defs>${vert("w", [[0, "#d9c394"], [0.24, "#e8dcc3"], [1, "#e8dcc3"]])}</defs><rect x="-40" y="${hy + 62}" width="${w + 80}" height="${f.h}" fill="url(#w)"/><g fill="none" stroke="${ink}" stroke-linecap="round">${rows}</g>`,
  };
}

// ── Celestial: an old star chart in gold on navy ─────────────────────
function celestial(f: Frame): Scene {
  const { fx, fy, s } = f;
  const cx = fx + (f.tall ? -30 : 40), cy = fy + (f.tall ? 40 : 90);
  const ring = (rad: number, o: number, sw = 1.2, dash = "") => `<circle r="${rad}" stroke-width="${sw}" opacity="${o}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  let ticks = "";
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.283, l = i % 10 === 0 ? 22 : i % 5 === 0 ? 14 : 8; ticks += `M${n(Math.cos(a) * 330)} ${n(Math.sin(a) * 330)}L${n(Math.cos(a) * (330 - l))} ${n(Math.sin(a) * (330 - l))}`; }
  const star = (x: number, y: number, k: number, o = 1) => `<path d="M0 -12L1.8 -1.8L12 0L1.8 1.8L0 12L-1.8 1.8L-12 0L-1.8 -1.8Z" transform="translate(${n(x)} ${n(y)}) scale(${k})" fill="#ffe9b4" opacity="${o}"/>`;
  // Orion, the Pleiades and the Bear, which Job names
  const orion: P[] = [[-52, -92], [44, -78], [-22, -8], [0, -2], [22, 6], [-38, 88], [58, 78]];
  const oLines = [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1]];
  const bear: P[] = [[-150, -26], [-104, -46], [-58, -34], [-14, -18], [0, 34], [70, 26], [72, -26]];
  const bLines = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]];
  const chart = (pts: P[], lines: number[][], x: number, y: number, k: number, turn = 0) =>
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${k})"><g stroke="#e0c27a" stroke-width="1.5" opacity=".55">${lines.map(([a, b]) => `<path d="M${pts[a].join(" ")}L${pts[b].join(" ")}"/>`).join("")}</g>${pts.map(([a, b], i) => dot(a, b, 9, "#e0c27a", 0.18) + dot(a, b, 3.2 + (i % 3) * 0.9, "#fff1cc")).join("")}</g>`;
  const planet = (rad: number, deg: number, size: number, c: string) => dot(Math.cos((deg * Math.PI) / 180) * rad, Math.sin((deg * Math.PI) / 180) * rad, size, c);
  return {
    back:
      `<defs>${vert("a", [[0, "#080d26"], [f.tall ? 0.28 : 0.5, "#141d4c"], [f.tall ? 0.5 : 1, "#0c1330"], [1, "#0c1330"]])}${round("g", [[0, "#3a4a9c", 0.55], [0.6, "#2a3780", 0.22], [1, "#2a3780", 0]])}</defs>` + fill(f, "url(#a)") + at(cx, cy, s, `<circle r="620" fill="url(#g)"/>`) +
      starfield(f, 8, f.tall ? 150 : 190, f.h * (f.tall ? 0.62 : 0.95), (k) => (k > 0.7 ? "#ffe3a6" : "#dfe6ff")) +
      `<g fill="none" stroke="#e0c27a" transform="translate(${cx} ${cy}) scale(${f.tall ? 1.02 : 1})">${ring(330, 0.55, 1.6)}${ring(340, 0.3, 1)}${ring(262, 0.4, 1.2, "2 9")}${ring(196, 0.45)}<path d="${ticks}" stroke-width="1.2" opacity=".5"/><ellipse rx="330" ry="120" stroke-width="1.1" opacity=".32" transform="rotate(-24)"/></g>`,
    mid:
      starfield(f, 77, f.tall ? 40 : 60, f.h * (f.tall ? 0.5 : 0.9), () => "#fff3d2") + star(cx - 250, cy - (f.tall ? 300 : 330), 1.3) + star(cx + (f.tall ? 360 : 400), cy + 150, 1) + star(cx - (f.tall ? 380 : 470), cy + 60, 0.9) + star(cx + 170, cy - 150, 0.9),
    front:
      `<defs>${round("m", [[0, "#ffe7a8", 0.4], [1, "#ffe7a8", 0]])}<linearGradient id="n" x1="0" y1="0" x2="1" y2="1">${stops([[0, "#fff3cf"], [1, "#d9ae58"]])}</linearGradient></defs>` +
      at(cx, cy, f.tall ? 1.02 : 1, `<circle r="230" fill="url(#m)"/><path d="M34 -104A110 110 0 1 0 104 46A92 92 0 1 1 34 -104Z" fill="url(#n)"/>${planet(196, -38, 9, "#f0d392")}${planet(262, 152, 12, "#c9a35a")}${planet(262, 152, 6, "#ffe9b4")}${planet(330, 24, 8, "#ffe9b4")}${planet(330, 236, 6, "#e0c27a")}`) +
      (f.tall ? chart(orion, oLines, 742, 300, 0.74, 14) + chart(bear, bLines, 178, 330, 0.72, -14) : chart(orion, oLines, 1488, 230, 0.9, 14) + chart(bear, bLines, 720, 190, 0.9, -12)),
  };
}

// ── Christmas: the stable under the star, snow all round ─────────────
function fir(x: number, y: number, h: number, lights: boolean, seed: number, dark: string, lit: string) {
  const r = rng(seed);
  let o = `<rect x="${n(x - h * 0.025)}" y="${n(y - h * 0.1)}" width="${n(h * 0.05)}" height="${n(h * 0.12)}" fill="#2a1a14"/>`;
  for (let i = 4; i >= 0; i--) {
    const top = y - h + (i * h * 0.82) / 5, bot = top + h * 0.33, half = h * (0.1 + i * 0.042);
    o += `<path d="M${n(x)} ${n(top)}C${n(x + half * 0.3)} ${n(top + (bot - top) * 0.6)} ${n(x + half * 0.7)} ${n(bot - 4)} ${n(x + half)} ${n(bot)}Q${n(x)} ${n(bot + h * 0.045)} ${n(x - half)} ${n(bot)}C${n(x - half * 0.7)} ${n(bot - 4)} ${n(x - half * 0.3)} ${n(top + (bot - top) * 0.6)} ${n(x)} ${n(top)}Z" fill="${i % 2 ? dark : lit}"/>` +
      `<path d="M${n(x)} ${n(top)}C${n(x - half * 0.3)} ${n(top + (bot - top) * 0.6)} ${n(x - half * 0.7)} ${n(bot - 4)} ${n(x - half)} ${n(bot)}C${n(x - half * 0.4)} ${n(bot - h * 0.03)} ${n(x - half * 0.16)} ${n(top + (bot - top) * 0.5)} ${n(x)} ${n(top)}Z" fill="#eef5fa" opacity=".85"/>`;
  }
  if (lights) for (let i = 0; i < 13; i++) { const t = 0.2 + (i / 12) * 0.72, ly = y - h + t * h * 0.94, c = ["#ff4d5e", "#ffffff", "#ffd36b"][i % 3], lx = x + (r() * 2 - 1) * h * (0.06 + t * 0.16); o += dot(lx, ly, h * 0.034, c, 0.25) + dot(lx, ly, h * 0.014, c); }
  return o;
}
function christmas(f: Frame): Scene {
  const { fx, fy, hy, s } = f;
  const sy = fy - (f.tall ? 120 : 130), base = hy + (f.tall ? 4 : 34);
  const hillA = rolling(f, hy - 20, 34, 5, 1.2), hillB: P[] = f.tall ? [[-40, base + 60], [200, base + 18], [500, base], [760, base + 14], [940, base + 50]] : [[-40, base + 110], [420, base + 84], [800, base + 22], [1150, base], [1440, base + 16], [1640, base + 52]];
  const stable =
    `<path d="M-150 0V-104L0 -178L150 -104V0Z" fill="#3a2016"/><path d="M-128 0V-98L0 -160L128 -98V0Z" fill="url(#sg)"/>` +
    `<g fill="#4a2414"><path d="M-62 0C-64 -34 -54 -58 -38 -66C-46 -80 -34 -94 -22 -88C-10 -84 -12 -70 -18 -64C-8 -52 -4 -30 -2 0Z"/><path d="M66 0C68 -44 60 -72 46 -80C54 -94 42 -108 30 -102C18 -98 20 -84 26 -78C14 -64 14 -34 14 0Z"/><path d="M74 0V-92C74 -102 86 -102 86 -92" fill="none" stroke="#4a2414" stroke-width="4"/></g>` +
    `<path d="M-20 -20H30L22 0H-12Z" fill="#6b3a1e"/><ellipse cx="5" cy="-25" rx="22" ry="7" fill="#fff6dc"/><circle cx="-10" cy="-30" r="6.5" fill="#ffe2b8"/>` +
    `<path d="M-150 -98V0M150 -98V0" stroke="#5a3322" stroke-width="13"/><path d="M-184 -84L0 -186L184 -84" fill="none" stroke="#5a3322" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/><path d="M-186 -93L0 -196L186 -93" fill="none" stroke="#f7fbff" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/>`;
  const firs: [number, number, number, boolean][] = f.tall ? [[96, 20, 250, true], [206, 6, 160, false], [806, 14, 226, true], [716, 0, 140, false]] : [[770, 24, 180, false], [860, 10, 250, true], [1450, 14, 270, true], [1360, 6, 170, false], [1546, 30, 190, false]];
  return {
    back:
      `<defs>${vert("a", [[0, "#04170f"], [f.tall ? 0.2 : 0.32, "#0a3325"], [f.tall ? 0.36 : 0.55, "#1d5f49"], [f.tall ? 0.45 : 0.68, "#7fb098"], [1, "#0c3526"]])}${round("g", [[0, "#fffbe8", 0.95], [0.14, "#fff0c4", 0.5], [1, "#fff0c4", 0]])}<linearGradient id="b" x1="0" y1="0" x2="0" y2="1">${stops([[0, "#fff3cf", 0.5], [1, "#fff3cf", 0]])}</linearGradient></defs>` + fill(f, "url(#a)") +
      starfield(f, 3, f.tall ? 90 : 120, hy * 0.8, (k) => (k > 0.75 ? "#ffe9b8" : "#ffffff")) + `<path d="M${fx - 5} ${sy}H${fx + 5}L${fx + 150 * s} ${base}H${fx - 150 * s}Z" fill="url(#b)"/>` +
      at(fx, sy, s, `<circle r="250" fill="url(#g)"/><path d="M0 -104L7 -7L74 0L7 7L0 136L-7 7L-74 0L-7 -7Z" fill="#fffaf0"/><path d="M0 -32L4 -4L32 0L4 4L0 32L-4 4L-32 0L-4 -4Z" fill="#ffffff" transform="rotate(45)"/>`),
    mid: starfield(f, 29, f.tall ? 34 : 46, hy * 0.7, () => "#ffffff"),
    front:
      `<defs>${round("sg", [[0, "#ffe9a8"], [0.6, "#f0a850"], [1, "#a8602c"]])}${round("lg", [[0, "#ffd68a", 0.6], [1, "#ffd68a", 0]])}${vert("h", [[0, f.tall ? "#cfe1e0" : "#7fa898"], [0.3, f.tall ? "#5f8f7c" : "#2b5e4a"]])}${vert("i", [[0, "#ffffff"], [f.tall ? 0.045 : 0.08, "#dbe9ea"], [f.tall ? 0.105 : 0.36, "#0c3526"]])}</defs>` +
      ground(f, hillA, "url(#h)") + ground(f, hillB, "url(#i)") + firs.map(([x, d, h, l], i) => fir(x, heightAt(hillB, x) + d, h, l, i + 4, "#0d4631", "#13593f")).join("") +
      `<circle cx="${fx}" cy="${base - 50}" r="${270 * s}" fill="url(#lg)"/>` + at(fx, base + 14, 0.98 * s, stable) + `<ellipse cx="${fx}" cy="${base + 18}" rx="${230 * s}" ry="13" fill="#ffffff" opacity=".9"/><ellipse cx="${fx}" cy="${base + 22}" rx="${130 * s}" ry="9" fill="#ffe0a0" opacity=".7"/>`,
  };
}

// ── Write the files ──────────────────────────────────────────────────
const SCENES: Record<string, (f: Frame) => Scene> = { heavenly, parchment, olive, burgundy, ocean, rosewater, minimal, vintage, celestial, christmas };
const out = join(process.cwd(), "public", "wallpapers");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
let total = 0;
for (const [theme, paint] of Object.entries(SCENES))
  for (const f of [WIDE, TALL]) {
    const scene = paint(f);
    for (const layer of ["back", "mid", "front"] as const) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}">${scene[layer]}</svg>\n`;
      total += svg.length;
      writeFileSync(join(out, `${theme}-${f.tall ? "tall" : "wide"}-${layer}.svg`), svg);
    }
  }
console.log(`${Object.keys(SCENES).length} themes, ${Math.round(total / 1024)} KB in all`);
