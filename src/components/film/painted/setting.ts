import type { Place } from "@/components/story/cartoon/vocab";
import { TAU, alpha, arch, at, blend, box, glow, beam, line, oval, poly, random, shape, star, vertical, type Ctx, type P, type Sprites } from "./brush";
import { watery, inside, type Light } from "./light";

/** What the setting needs to know to paint itself. Scene units: feet stand at y = 0, up is negative. */
export interface Stage {
  x: Ctx;
  place: Place;
  light: Light;
  seed: number;
  /** Seconds of life: clouds, water and flames move by this. */
  t: number;
  /** How far the travellers have walked. */
  scroll: number;
  sprites: Sprites;
  /** Paint at a distance: 0 is infinitely far, 1 moves with the people. */
  layer: (depth: number, draw: () => void) => void;
  /** The scene has its own sun, moon or great star. */
  ownLight: boolean;
}

export const WORLD = { left: -1300, right: 1300, top: -1500, bottom: 760 };
const SPAN = 2600;
const width = WORLD.right - WORLD.left;

const ridges = new Map<string, Path2D>();
/** Hills that repeat every SPAN, so travellers can walk past them for ever. */
function ridge(x: Ctx, key: number, base: number, amp: number, rough: number, fill: string | CanvasGradient, rim: string, scroll = 0) {
  const id = `${key} ${base} ${amp} ${rough}`;
  let p = ridges.get(id);
  if (!p) {
    const r = random(key), waves = [2, 3, 5, 8, 13].map((f, i) => [f, r() * TAU, (amp / (i + 1.4)) * (i > 2 ? rough : 1)]);
    p = new Path2D();
    for (let i = 0; i <= SPAN; i += 13) p.lineTo(i, base + waves.reduce((s, [f, a, m]) => s + Math.sin((i / SPAN) * TAU * f + a) * m, 0));
    if (ridges.size > 60) ridges.clear();
    ridges.set(id, p);
  }
  const body = new Path2D(p);
  body.lineTo(SPAN, WORLD.bottom); body.lineTo(0, WORLD.bottom); body.closePath();
  const off = ((scroll % SPAN) + SPAN) % SPAN;
  for (const dx of off ? [WORLD.left - off, WORLD.left - off + SPAN - 1] : [WORLD.left]) {
    x.save(); x.translate(dx, 0); x.fillStyle = fill; x.fill(body); x.strokeStyle = rim; x.lineWidth = 2.5; x.stroke(p); x.restore();
  }
}

export const sunX = (seed: number) => (random(seed + 5)() < 0.5 ? -1 : 1) * (150 + random(seed + 6)() * 130);

function cloud(x: Ctx, sprites: Sprites, k: number, lit: string, dark: string) {
  sprites.put(x, `cloud${k}${lit}`, -260, -110, 520, 200, (c) => {
    const r = random(k * 97 + 3);
    for (let i = 0; i < 34; i++) { const a = r() * 2 - 1, h = (1 - a * a) * 60; glow(c, a * 170, 20 - r() * h, 44 + r() * 40, 0.42, i < 14 ? dark : lit, 0.8, false); }
  }, 0.7);
}

function sky(s: Stage) {
  const { x, light: l, seed, t, place } = s;
  s.layer(0.12, () => {
    x.fillStyle = vertical(x, -1080, -110, ...l.sky); x.fillRect(WORLD.left, WORLD.top, width, WORLD.bottom - WORLD.top);
    const r = random(seed + 11);
    if (l.stars > 0) {
      // the milky way of the Christmas film
      const lean = r() < 0.5 ? 1 : -1;
      s.sprites.put(x, "milky", WORLD.left, WORLD.top, width, 1500, (c) => {
        for (let i = 0; i < 90; i++) { const k = r(); glow(c, lean * (k * 1500 - 750) + (r() - 0.5) * 220, -80 - k * 1100 + (r() + r() - 1) * 170, 210, (0.03 + 0.05 * r()) * l.stars, ["#7882e6", "#a078d2", "#5a8cdc"][i % 3], 1.1); }
        for (let i = 0; i < 900; i++) { const k = r(), band = i > 500; const a = band ? lean * (k * 1500 - 750) + (r() + r() - 1) * 170 : WORLD.left + r() * width, b = band ? -80 - k * 1100 + (r() + r() - 1) * 150 : -100 - r() * 1300; c.fillStyle = `rgba(${r() > 0.8 ? "255,226,190" : "225,232,255"},${(0.15 + 0.5 * r()) * l.stars})`; const q = 0.8 + r() * 1.3; c.fillRect(a, b, q, q); }
      }, 0.8);
      for (let i = 0; i < 44; i++) { const a = WORLD.left + r() * width, b = -230 - r() * 1000, q = 1.2 + r() * 2, w = 0.7 + r() * 1.6; glow(x, a, b, q * 5.5, l.stars * (0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * w + i), 2)), "#e6ecff", 1.3); }
    }
    // a glow along the horizon
    glow(x, sunX(seed) * 0.6, -150, 900, l.time === "storm" ? 0.12 : l.time === "day" ? 0.14 : 0.3, l.sky[4]);
  });
  if (!s.ownLight && place !== "void" && l.time !== "storm") s.layer(0.18, () => {
    const a = sunX(seed);
    if (l.time === "night") moon(x, a, -700, 34);
    else sun(x, a, l.time === "day" ? -720 : -270, l.time === "day" ? 46 : 60, t, l.rim);
  });
  if (l.time !== "night" && place !== "void") s.layer(0.25, () => {
    const storm = l.time === "storm", r = random(seed + 21);
    const lit = storm ? "#5c6a76" : l.time === "day" ? "#ffffff" : blend(l.sky[3], "#ffffff", 0.35), dark = storm ? "#161e2a" : l.time === "day" ? "#a9cbe6" : l.sky[2];
    for (let i = 0; i < (storm ? 13 : 7); i++) {
      const q = 0.7 + r() * 0.9 + (storm ? 0.7 : 0), v = 3 + r() * 7;
      const a = ((r() * width + t * v + 300) % (width + 600)) + WORLD.left - 300, b = storm ? -300 - r() * 640 : -330 - r() * 560;
      x.save(); x.translate(a, b); x.scale(q * (i % 2 ? 1 : -1), q * 0.8); x.globalAlpha *= storm ? 0.95 : 0.75; cloud(x, s.sprites, i % 4, lit, dark); x.restore();
    }
  });
}

export function sun(x: Ctx, a: number, b: number, r: number, t: number, color = "#fff2c4") {
  glow(x, a, b, r * 9, 0.4, color, 1, false); glow(x, a, b, r * 3.2, 0.5, "#ffe2a0", 1, false);
  x.save(); x.translate(a, b); x.globalCompositeOperation = "lighter"; x.rotate(t * 0.02);
  for (let i = 0; i < 16; i++) { const w = r * (4.4 + 1.6 * Math.sin(i * 2.4 + t * 0.5)); x.rotate(TAU / 16); const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "rgba(255,236,186,.2)"); g.addColorStop(1, "rgba(255,226,160,0)"); x.fillStyle = g; x.beginPath(); x.moveTo(0, -r * 0.16); x.lineTo(w, -r * 0.3); x.lineTo(w, r * 0.3); x.lineTo(0, r * 0.16); x.fill(); }
  x.restore();
  oval(x, a, b, r, r, "#fffbe8"); glow(x, a, b, r * 1.5, 0.6, "#fffbe8", 0.6);
}
export function moon(x: Ctx, a: number, b: number, r: number) {
  glow(x, a, b, r * 9, 0.26, "#a9bcff"); glow(x, a, b, r * 2.6, 0.5, "#dfe6ff");
  oval(x, a, b, r, r, "#f6f2df"); oval(x, a - r * 0.3, b - r * 0.2, r * 0.22, r * 0.18, "#dcd8cc"); oval(x, a + r * 0.32, b + r * 0.25, r * 0.28, r * 0.22, "#e0dccf"); oval(x, a + r * 0.1, b - r * 0.5, r * 0.14, r * 0.1, "#dcd8cc");
}

/** A round tree, cypress or bush for the distance. */
function farTree(x: Ctx, a: number, b: number, h: number, c: string, rim: string, kind: number) {
  if (kind === 1) { shape(x, [[a, b - h * 1.5], [a + h * 0.16, b - h * 0.7], [a + h * 0.12, b], [a - h * 0.12, b], [a - h * 0.16, b - h * 0.7]], c); line(x, [[a + 1, b - h * 1.45], [a + h * 0.15, b - h * 0.7], [a + h * 0.13, b - h * 0.2]], rim, 1.6); return; }
  box(x, a - h * 0.05, b - h * 0.5, h * 0.1, h * 0.5, blend(c, "#1c1020", 0.5));
  for (const [u, v, r] of [[-0.24, 0.55, 0.26], [0.24, 0.58, 0.26], [0, 0.82, 0.3], [0, 0.55, 0.28]]) oval(x, a + u * h, b - v * h, r * h, r * h * 0.86, c);
  line(x, [[a, b - h * 1.07], [a + h * 0.24, b - h * 0.95], [a + h * 0.44, b - h * 0.68]], rim, 1.8);
}

function town(x: Ctx, seed: number, l: Light, from: number, to: number, big: number) {
  const r = random(seed);
  let a = from;
  const wall = blend(l.mid, l.key, l.time === "day" ? 0.34 : 0.1), lit = blend(wall, l.rim, l.time === "day" ? 0.4 : 0.12);
  while (a < to) {
    const w = (44 + r() * 54) * big, h = (44 + r() * 96) * big, dome = r() > 0.72, tone = r() * 0.16;
    const c = blend(wall, l.shade, tone);
    x.fillStyle = vertical(x, -h, 30, c, blend(c, l.shade, 0.35)); x.fillRect(a, -h, w, h + 90);
    x.fillStyle = blend(lit, l.shade, tone); x.fillRect(a, -h, w * 0.16, h + 90);
    if (dome) { x.fillStyle = c; x.beginPath(); x.arc(a + w / 2, -h, w * 0.36, Math.PI, 0); x.fill(); line(x, [[a + w * 0.2, -h - w * 0.2], [a + w * 0.4, -h - w * 0.34], [a + w * 0.6, -h - w * 0.35]], alpha(l.rim, 0.5), 2); }
    else { x.fillStyle = blend(c, l.rim, 0.25); x.fillRect(a - 3, -h - 5, w + 6, 7); }
    for (let k = 0; k < 2; k++) if (r() > 0.4) {
      const u = a + w * (0.3 + r() * 0.4), v = -h * (0.4 + k * 0.3);
      arch(x, u, v + 18 * big, 11 * big, 18 * big, l.lamps > 0.5 ? "#ffcf7d" : blend(c, l.shade, 0.7));
      if (l.lamps > 0.5) glow(x, u, v + 8, 40 * big, 0.5 * l.lamps);
    }
    a += w + r() * 5;
  }
}

function water(s: Stage, top: number, calm: number) {
  const { x, light: l, t, seed } = s;
  s.layer(0.45, () => {
    x.fillStyle = vertical(x, top, top + 420, blend(l.water, l.sky[4], 0.3), l.water, l.waterDeep); x.fillRect(WORLD.left, top, width, WORLD.bottom - top);
    // the light's path on the water
    const a = s.ownLight ? 60 : sunX(seed), r = random(seed + 41);
    x.save(); x.globalCompositeOperation = "lighter";
    for (let i = 0; i < 46; i++) { const k = r(), y = top + 6 + k * k * 330, w = (14 + 70 * k) * (0.6 + 0.4 * Math.sin(t * 1.6 + i)); x.fillStyle = alpha(l.rim, 0.34 * (1 - k * 0.6) * (0.55 + 0.45 * Math.sin(t * 2 + i * 1.7))); x.fillRect(a + (r() - 0.5) * (60 + 190 * k) - w / 2, y, w, 1.6 + k * 2.4); }
    x.restore();
  });
  for (let i = 0; i < 5; i++) s.layer(0.55 + i * 0.09, () => {
    const y0 = top + 28 + i * i * 9 + i * 20, amp = (3 + i * 3.2) * calm, len = (130 + i * 56) * (calm > 2 ? 1.7 : 1), sp = (12 + i * 9) * (calm > 2 ? 2 : 1);
    x.beginPath(); x.moveTo(WORLD.left, WORLD.bottom);
    const pts: P[] = [];
    for (let a = WORLD.left; a <= WORLD.right; a += 26) { const q = (a + t * sp * (i % 2 ? 1 : -1)) / len; pts.push([a, y0 + Math.sin(q * TAU) * amp + Math.sin(q * 2.3 * TAU + i) * amp * 0.45]); }
    for (const p of pts) x.lineTo(p[0], p[1]);
    x.lineTo(WORLD.right, WORLD.bottom); x.closePath();
    x.fillStyle = vertical(x, y0 - amp, y0 + 240, blend(l.water, l.waterDeep, i * 0.14), l.waterDeep); x.fill();
    x.beginPath(); pts.forEach((p, k) => (k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.strokeStyle = alpha(calm > 2 ? "#dfeaf2" : l.rim, 0.2 + i * 0.05); x.lineWidth = calm > 2 ? 3.4 : 1.8; x.stroke();
  });
}

function outdoors(s: Stage) {
  const { x, light: l, place, seed, scroll, t } = s;
  const day = l.time === "day";
  const rim = (a: number) => alpha(l.rim, a);
  if (place === "heaven" || place === "void") return;
  s.layer(0.3, () => {
    ridge(x, seed + 1, -205, place === "desert" ? 26 : 52, 1.5, vertical(x, -320, -110, l.far, blend(l.far, l.sky[4], 0.45)), rim(0.26), scroll * 0.12);
    if (place === "mountain") {
      const c = blend(l.far, l.shade, 0.3), r = random(seed + 2), d = (r() - 0.5) * 300;
      poly(x, [[-760 + d, -110], [-420 + d, -330], [-300 + d, -300], [-60 + d, -560], [40 + d, -640], [110 + d, -580], [180 + d, -560], [330 + d, -370], [430 + d, -390], [780 + d, -110]], vertical(x, -640, -110, c, blend(l.far, l.sky[4], 0.35)));
      poly(x, [[40 + d, -640], [110 + d, -580], [180 + d, -560], [330 + d, -370], [430 + d, -390], [780 + d, -110], [330 + d, -110], [200 + d, -300], [120 + d, -330], [90 + d, -470]], alpha(l.rim, 0.2));
      poly(x, [[-60 + d, -560], [40 + d, -640], [110 + d, -580], [150 + d, -568], [112 + d, -520], [70 + d, -548], [30 + d, -500], [-10 + d, -540]], blend("#ffffff", l.sky[2], day ? 0.08 : 0.4));
      line(x, [[40 + d, -640], [110 + d, -580], [180 + d, -560], [330 + d, -370]], rim(0.7), 3);
    }
  });
  if (place === "valley") s.layer(0.5, () => {
    for (const q of [-1, 1]) { x.save(); x.scale(q, 1); x.fillStyle = vertical(x, -700, 0, blend(l.mid, l.shade, 0.15), l.near); x.beginPath(); x.moveTo(1300, -760); x.bezierCurveTo(820, -700, 640, -300, 250, -90); x.lineTo(1300, 100); x.fill(); x.restore(); line(x, [[q * 1300, -760], [q * 850, -600], [q * 560, -300], [q * 250, -90]], rim(q * sunX(seed) < 0 ? 0.5 : 0.18), 3); }
  });
  if (watery(place)) {
    if (place === "lake" || place === "shore") s.layer(0.36, () => ridge(x, seed + 3, -176, 24, 1, vertical(x, -210, -130, l.mid, blend(l.mid, l.sky[4], 0.25)), rim(0.3)));
    water(s, -150, l.time === "storm" ? 2.5 : 1);
    if (place === "shore") s.layer(1, () => {
      // wet sand, with foam that comes and goes
      const e = Math.sin(t * 0.6) * 8;
      const edge: P[] = [[-1300, -8 + e], [-800, -34 + e], [-300, -18 + e], [200, -36 + e], [760, -14 + e], [1300, -30 + e]];
      x.beginPath(); x.moveTo(-1300, 760); edge.forEach(([a, b]) => x.lineTo(a, b)); x.lineTo(1300, 760); x.fillStyle = vertical(x, -40, 330, l.ground, l.deep); x.fill(); line(x, edge, "rgba(255,255,255,.55)", 5);
    });
    return;
  }
  s.layer(0.5, () => {
    ridge(x, seed + 3, -128, place === "hills" || place === "valley" ? 46 : place === "wilderness" ? 34 : 20, place === "wilderness" ? 2.4 : 1, vertical(x, -190, 0, l.mid, blend(l.mid, l.deep, 0.35)), rim(0.34), scroll * 0.35);
    if (place === "city") { x.save(); x.translate(0, -104); town(x, seed + 4, l, -1240, 1240, 1.25); x.restore(); }
    if (["garden", "field", "hills", "valley", "river", "vineyard"].includes(place)) {
      const r = random(seed + 5);
      for (let i = 0; i < (place === "garden" ? 30 : 17); i++) { const a = ((r() * SPAN - scroll * 0.35) % SPAN + SPAN) % SPAN + WORLD.left; farTree(x, a, -96 + r() * 20, 44 + r() * 54, blend(l.leaf, l.mid, 0.25 + r() * 0.3), rim(0.4), r() > 0.62 ? 1 : 0); }
    }
    if (place === "camp") { const r = random(seed + 6); for (let i = 0; i < 15; i++) { const a = -1220 + i * 172 + r() * 70, q = 0.5 + r() * 0.28; at(x, a, -92 + r() * 14, q, () => farTent(x, l, i)); } }
  });
  s.layer(0.8, () => {
    ridge(x, seed + 7, -58, 13, 0.7, vertical(x, -80, 210, l.near, l.ground, l.deep), rim(0.4), scroll * 0.72);
  });
  if (place === "river" || place === "garden") s.layer(0.88, () => {
    const y = place === "river" ? -44 : -36, h = place === "river" ? 40 : 17;
    const bank = (o: number): P[] => [[-1300, y + 8 + o], [-700, y - 8 + o], [-150, y + 6 + o], [420, y - 7 + o], [1300, y + 5 + o]];
    x.beginPath(); bank(0).forEach(([a, b]) => x.lineTo(a, b)); bank(h).reverse().forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fillStyle = vertical(x, y - 8, y + h + 8, blend(l.water, l.sky[4], 0.4), l.water); x.fill(); line(x, bank(0), rim(0.55), 2);
    const r = random(seed + 8); for (let i = 0; i < 40; i++) { const a = ((r() * width + t * 24) % width) + WORLD.left, b = y + 8 + r() * (h - 10); box(x, a, b, 18 + r() * 44, 1.8, alpha("#ffffff", 0.16 + 0.24 * Math.abs(Math.sin(t + i)))); }
  });
  s.layer(1, () => {
    // the ground under the feet, lit in the middle and falling into the dark where the subtitles sit
    x.fillStyle = vertical(x, -26, 330, l.ground, blend(l.ground, l.deep, 0.62), l.deep);
    x.beginPath(); x.moveTo(-1300, -6); x.bezierCurveTo(-620, -34, 620, -34, 1300, -6); x.lineTo(1300, 760); x.lineTo(-1300, 760); x.fill();
    x.save(); x.scale(1, 0.17); glow(x, 0, 90, 640, day ? 0.3 : 0.26, l.rim, 0.8); x.restore();
    if (place === "road") { x.fillStyle = vertical(x, -24, 260, blend(l.ground, l.key, 0.3), blend(l.ground, l.deep, 0.75)); x.beginPath(); x.moveTo(-1300, 4); x.bezierCurveTo(-500, -16, 500, -16, 1300, 4); x.lineTo(1300, 70); x.bezierCurveTo(500, 56, -500, 56, -1300, 70); x.fill(); }
    const r = random(seed + 9), green = ["garden", "field", "hills", "valley", "river", "vineyard", "mountain"].includes(place);
    if (place === "vineyard") for (let i = 0; i < 15; i++) { const a = -1260 + i * 180 + r() * 50; at(x, a, -20, 0.8, () => vineRow(x, l, r)); }
    for (let i = 0; i < 150; i++) {
      const a = ((r() * SPAN - scroll) % SPAN + SPAN) % SPAN + WORLD.left, k = r(), b = -14 + k * k * 210, q = 0.6 + k, w = r(), v = r();
      if (green) { const sway = Math.sin(t * 1.3 + a * 0.02) * 2.4 * q, c = alpha(blend(l.leaf, l.rim, 0.1 + 0.35 * w), 0.75 * (1 - k * 0.6)); x.strokeStyle = c; x.lineWidth = 2 * q; x.lineCap = "round"; x.beginPath(); for (const d of [-4, 0, 4]) { x.moveTo(a + d * 0.4 * q, b); x.lineTo(a + d * q + sway, b - (9 + 7 * v) * q); } x.stroke(); if ((place === "garden" && i % 2) || i % 11 === 0) { oval(x, a + sway, b - 15 * q, 3.2 * q, 3.2 * q, blend(["#ff8fa0", "#ffd66e", "#fff6e6", "#c79af0"][i % 4], l.shade, l.dim)); } }
      else if (i % 3 === 0) { oval(x, a, b, (4 + 12 * w) * q, (2 + 3 * v) * q, alpha(blend(l.ground, l.deep, 0.5), 0.6)); line(x, [[a - 6 * w * q, b - 2 * q], [a, b - (2 + 3 * v) * q], [a + 6 * w * q, b - 2 * q]], rim(0.18), 1.4); }
    }
  });
}

function farTent(x: Ctx, l: Light, i: number) {
  const c = blend(["#8a5a44", "#74503e", "#9a6c4c"][i % 3], l.shade, 0.15 + l.dim);
  poly(x, [[-120, 0], [-84, -104], [0, -142], [84, -104], [120, 0]], c); poly(x, [[0, -142], [84, -104], [120, 0], [40, 0]], alpha(l.rim, 0.16)); poly(x, [[-24, 0], [0, -96], [24, 0]], l.lamps > 0.5 ? "#ffbe6a" : blend(c, l.shade, 0.6));
  if (l.lamps > 0.5) glow(x, 0, -30, 100, 0.4 * l.lamps); line(x, [[-120, 0], [-84, -104], [0, -142], [84, -104], [120, 0]], alpha(l.rim, 0.4), 2.5);
}
function vineRow(x: Ctx, l: Light, r: () => number) {
  box(x, -70, -70, 5, 70, blend("#5a3a2a", l.shade, l.dim)); box(x, 66, -70, 5, 70, blend("#5a3a2a", l.shade, l.dim));
  for (let i = 0; i < 16; i++) oval(x, -76 + r() * 152, -72 + r() * 24, 10 + r() * 8, 8 + r() * 6, blend(blend("#3f7a3c", l.shade, l.dim), l.rim, r() * 0.2), r());
  for (let i = 0; i < 4; i++) { const a = -56 + i * 36; for (let k = 0; k < 6; k++) oval(x, a + ((k % 3) - 1) * 6, -46 + Math.floor(k / 3) * 7 + (k % 3 === 1 ? 3 : 0), 4.4, 4.4, blend("#6a2f78", l.shade, l.dim)); }
}

/** A hanging or standing lamp with a living flame. */
export function flame(x: Ctx, a: number, b: number, s: number, t: number, k = 1) {
  const f = 1 + 0.12 * Math.sin(t * 9 + a) + 0.08 * Math.sin(t * 15.7 + b), sway = Math.sin(t * 5 + a) * 2 * s;
  glow(x, a, b - 8 * s, 92 * s * f, 0.4 * k, "#ffb45e"); glow(x, a, b - 8 * s, 30 * s * f, 0.7 * k, "#ffe2a0");
  shape(x, [[a - 5 * s, b - 3 * s], [a - 4 * s, b - 12 * s], [a + sway, b - 26 * s * f], [a + 5 * s, b - 12 * s], [a + 5 * s, b - 3 * s], [a, b]], "#ffb040"); shape(x, [[a - 2.4 * s, b - 3 * s], [a + sway * 0.5, b - 15 * s * f], [a + 2.6 * s, b - 3 * s], [a, b - s]], "#fff3c4");
}

function indoors(s: Stage) {
  const { x, place, light: l, seed, t } = s;
  const r0 = random(seed + 31), side = r0() < 0.5 ? -1 : 1, dayish = l.time === "day" || l.time === "dawn" || l.time === "dusk";
  if (place === "cave") {
    s.layer(0.7, () => s.sprites.put(x, "cave", -1300, -1500, 2600, 1500, (c) => {
      c.fillStyle = "#130c1e"; c.beginPath(); c.rect(-1300, -1500, 2600, 1500); c.moveTo(-430, 0); c.bezierCurveTo(-520, -330, -350, -640, 10, -650); c.bezierCurveTo(330, -640, 520, -380, 440, 0); c.closePath(); c.fill("evenodd");
      const r = random(seed); for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 480 + r() * 420, u = Math.cos(a) * d * 1.05, v = -250 + Math.sin(a) * d; if (v > -10) continue; poly(c, [[u - 40 - r() * 60, v], [u, v - 30 - r() * 40], [u + 50 + r() * 50, v + 10], [u + 10, v + 30 + r() * 30]], alpha(["#2a1c34", "#1c1228", "#382640"][i % 3], 0.6)); }
      line(c, [[-430, 0], [-470, -260], [-330, -560], [10, -650], [320, -570], [480, -300], [440, 0]], alpha(l.rim, 0.45), 6);
    }));
    return;
  }
  const holy = place === "temple", royal = place === "palace", jail = place === "prison";
  const wall = holy ? "#7a5232" : royal ? "#6a3a3c" : jail ? "#3c3644" : "#7c5238";
  s.layer(0.62, () => s.sprites.put(x, "wall", -1300, -1300, 2600, 1310, (c) => {
    c.fillStyle = "#170d1e"; c.fillRect(-1300, -1300, 2600, 1310);
    const g = c.createRadialGradient(0, -190, 30, 0, -230, 900); const bright = blend(wall, "#ffd08a", jail ? 0.12 : 0.42);
    g.addColorStop(0, bright); g.addColorStop(0.35, wall); g.addColorStop(0.72, blend(wall, "#1c1028", 0.7)); g.addColorStop(1, "#130b1c"); c.fillStyle = g; c.fillRect(-1300, -1300, 2600, 1310);
    const r = random(seed + 1);
    // courses of stone
    c.lineWidth = 2; for (let k = 0; k < 24; k++) { const y = -k * 54 - 20; c.strokeStyle = "rgba(20,8,24,.16)"; c.beginPath(); c.moveTo(-1300, y); c.lineTo(1300, y); for (let a = -1300 + (k % 2) * 60; a < 1300; a += 120) { c.moveTo(a, y); c.lineTo(a, y - 54); } c.stroke(); for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(255,214,150,${0.02 + r() * 0.05})`; c.fillRect(-1300 + (k % 2) * 60 + Math.floor(r() * 21) * 120 + 2, y - 52, 116, 50); } }
    if (holy) { arch(c, 0, 0, 330, 560, "#2a1420"); arch(c, 0, 0, 300, 540, vertical(c, -540, 0, "#8a2f4a", "#5a2456", "#2a1a4c")); for (let i = -6; i <= 6; i++) line(c, [[i * 22, -500 + Math.abs(i) * 14], [i * 23, -200], [i * 22 + 4, 0]], "rgba(10,4,24,.34)", 4); for (const y of [-300, -290, -120]) line(c, [[-146, y], [0, y + 8], [146, y]], "rgba(255,206,110,.6)", 3); }
    if (royal) for (const q of [-1, 1]) { c.save(); c.scale(q, 1); c.fillStyle = vertical(c, -820, -60, "#8a2036", "#4a1230"); c.beginPath(); c.moveTo(330, -900); c.bezierCurveTo(340, -500, 560, -420, 620, -60); c.lineTo(860, -60); c.lineTo(860, -900); c.fill(); for (let i = 0; i < 6; i++) line(c, [[380 + i * 70, -900], [470 + i * 55, -480], [630 + i * 42, -60]], "rgba(20,2,16,.35)", 6); c.restore(); }
    if (!holy) { // window
      const a = side * (jail ? 210 : 250), w = jail ? 96 : royal ? 130 : 104, h = jail ? 90 : 170, y = jail ? -360 : -220;
      const view = dayish ? vertical(c, y - h, y, l.sky[1], l.sky[3], l.sky[4]) : vertical(c, y - h, y, "#0a1238", "#2a2f74");
      if (jail) box(c, a - w / 2 - 8, y - h - 8, w + 16, h + 16, "#1e1826", 4); else arch(c, a, y + 8, w + 20, h + 20, "#2a1620");
      if (jail) box(c, a - w / 2, y - h, w, h, view); else arch(c, a, y, w, h, view);
      if (!dayish) for (let i = 0; i < 9; i++) oval(c, a - w * 0.4 + r() * w * 0.8, y - h * 0.8 + r() * h * 0.7, 1.4, 1.4, "#fff");
      if (jail) for (let i = 1; i < 4; i++) box(c, a - w / 2 + (i * w) / 4 - 3, y - h, 6, h, "#120c1a"); else { box(c, a - 3, y - h, 6, h, "#2a1620"); box(c, a - w / 2, y - h * 0.5, w, 5, "#2a1620"); }
      if (place === "house") { const b = -side * 280; arch(c, b, -190, 74, 74, "#2a1620"); for (let i = 0; i < 3; i++) oval(c, b - 20 + i * 20, -200, 9, 12, ["#a8583a", "#c98a4a", "#8a4a38"][i]); box(c, -1300, -640, 2600, 26, "#2a1620"); for (let i = -7; i < 8; i++) box(c, i * 170, -690, 30, 60, "#22121c"); }
    }
  }, 1.1));
  if (holy || royal) s.layer(0.78, () => s.sprites.put(x, "columns", -1300, -1300, 2600, 1320, (c) => {
    for (const a of [-1010, -640, -345, 345, 640, 1010]) {
      const b = holy ? "#a87444" : "#96584a", w = 66;
      c.fillStyle = a < 0 ? acrossCol(c, a - w / 2, a + w / 2, "#2a1424", b, blend(b, "#ffe0a0", 0.55)) : acrossCol(c, a - w / 2, a + w / 2, blend(b, "#ffe0a0", 0.55), b, "#2a1424"); c.fillRect(a - w / 2, -1300, w, 1310);
      for (let i = 1; i < 5; i++) box(c, a - w / 2 + (i * w) / 5, -1300, 2.5, 1290, "rgba(30,10,26,.28)");
      for (const [y, h, e] of [[-26, 30, 12], [-44, 18, 6], [-640, 26, 10], [-664, 24, 20]]) box(c, a - w / 2 - e, y, w + 2 * e, h, vertical(c, y, y + h, "#f0c878", "#8a5a34"), 4);
    }
    c.fillStyle = vertical(c, -900, -660, "#120a1a", "#3a2028"); c.fillRect(-1300, -1300, 2600, 636); box(c, -1300, -668, 2600, 7, "#d6a050");
  }, 1.1));
  s.layer(0.9, () => {
    if (dayish) { const a = holy ? side * 330 : side * (jail ? 210 : 250); beam(x, a, holy ? -900 : jail ? -400 : -330, 60, 150, holy ? 0.9 : 0.75, l.rim, -side * 270); }
    const lampAt: P[] = holy ? [[-345, -330], [345, -330], [-640, -330], [640, -330]] : royal ? [[-345, -330], [345, -330]] : jail ? [[-side * 300, -270]] : [[-side * 280, -196], [-side * 90, -440]];
    for (const [a, b] of lampAt) { box(x, a - 14, b, 28, 7, "#c08a3c", 3); if (place === "house" && b < -400) line(x, [[a, -640], [a, b + 2]], "#2a1620", 2.5); flame(x, a, b, 0.95, t, l.lamps); }
  });
}
const acrossCol = (c: Ctx, a: number, b: number, ...cols: string[]) => { const g = c.createLinearGradient(a, 0, b, 0); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };

function floor(s: Stage) {
  const { x, light: l, place, seed } = s;
  s.layer(1, () => {
    x.fillStyle = vertical(x, -20, 300, blend(l.ground, "#ffd08a", 0.2), l.ground, l.deep); x.fillRect(-1300, -20, 2600, 780);
    if (place === "temple" || place === "palace") { x.strokeStyle = "rgba(30,10,26,.3)"; x.lineWidth = 2; x.beginPath(); for (let i = -16; i <= 16; i++) { x.moveTo(i * 80, -20); x.lineTo(i * 210, 420); } for (const y of [6, 44, 104, 200]) { x.moveTo(-1300, y); x.lineTo(1300, y); } x.stroke(); }
    if (place === "palace") { x.fillStyle = vertical(x, -18, 300, "#a02a40", "#3a1024"); x.beginPath(); x.moveTo(-130, -20); x.lineTo(130, -20); x.lineTo(330, 420); x.lineTo(-330, 420); x.fill(); }
    if (place === "house" || place === "cave" || place === "prison") { const r = random(seed + 77); for (let i = 0; i < 90; i++) { const a = r() * 1500 - 750, b = -6 + r() * 130; line(x, [[a, b], [a + 14 + r() * 16, b - 3 + r() * 6]], alpha(l.rim, 0.1 + r() * 0.12), 1.8); } }
    x.save(); x.scale(1, 0.2); glow(x, 0, 60, 620, 0.42, "#ffb868", 0.8); x.restore();
    box(x, -1300, -23, 2600, 4, "rgba(24,8,22,.5)");
  });
}

function heavenly(s: Stage) {
  const { x, light: l, t, seed } = s, r = random(seed + 51);
  s.layer(0.3, () => { glow(x, 0, -620, 640, 0.6, "#fff2c8", 1, false); x.save(); x.translate(0, -620); x.globalCompositeOperation = "lighter"; x.rotate(t * 0.012); for (let i = 0; i < 18; i++) { x.rotate(TAU / 18); x.fillStyle = `rgba(255,240,200,${0.06 + 0.03 * Math.sin(t * 0.7 + i)})`; x.beginPath(); x.moveTo(0, 0); x.lineTo(1200, -60 - (i % 3) * 26); x.lineTo(1200, 60); x.fill(); } x.restore(); });
  for (const [d, y, n, q] of [[0.4, -150, 9, 1.2], [0.65, -60, 8, 1.4], [1, 60, 9, 1.7]] as const) s.layer(d, () => { for (let i = 0; i < n; i++) { const a = WORLD.left + ((i + r() * 0.6) / n) * width + Math.sin(t * 0.12 + i) * 24; x.save(); x.translate(a, y + r() * 40); x.scale(q * (i % 2 ? 1 : -1), q); cloud(x, s.sprites, i % 4, "#fff8e6", blend(l.sky[2], "#ffdca0", d * 0.6)); x.restore(); } });
  s.layer(1, () => { x.fillStyle = vertical(x, 20, 420, "rgba(255,236,196,0)", "#b08aa8", "#4a3a70"); x.fillRect(-1300, 20, 2600, 760); });
}

/** Everything behind the people. */
export function paintSetting(s: Stage) {
  if (inside(s.place)) {
    if (s.place === "cave") sky(s);
    indoors(s); floor(s);
    return;
  }
  sky(s);
  if (s.place === "heaven") heavenly(s);
  if (s.place === "void") water(s, -120, 1.4);
  outdoors(s);
}

export const greatStar = (x: Ctx, a: number, b: number, t: number, k = 1) => star(x, a, b, 92, k, t);
