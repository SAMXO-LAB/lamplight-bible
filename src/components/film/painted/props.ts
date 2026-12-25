import type { AnyProp } from "@/components/story/cartoon/vocab";
import { TAU, across, alpha, arch, at, beam, blend, box, glow, line, oval, poly, random, shape, vertical, type Ctx, type P, type Sprites } from "./brush";
import { flame, greatStar, moon, sun } from "./setting";
import { tones, type Light } from "./light";
import { animal } from "./animals";
import { baby } from "./people";
import { thing } from "./things";

/** Things of the Bible, standing on (0, 0). `t` moves flames, leaves, cloth and water. */
export interface PropArgs { x: Ctx; t: number; l: Light; seed: number; sprites: Sprites }

const GOLD = "#e8bc5c", WOOD = "#7a5030", STONE = "#a8987f";
const rimOf = (l: Light, a = 0.7) => alpha(l.rim, a);

function planks(x: Ctx, a: number, b: number, w: number, h: number, c: [string, string, string], l: Light, n = 4) {
  box(x, a, b, w, h, across(x, a, a + w, c[2], c[1], c[0])); for (let i = 1; i < n; i++) box(x, a, b + (i * h) / n, w, 2, alpha(c[2], 0.8)); line(x, [[a, b], [a + w, b]], rimOf(l, 0.55), 2.5);
}
function blocks(x: Ctx, a: number, b: number, w: number, h: number, base: string, l: Light, seed: number, size = 40) {
  const c = tones(base, l), r = random(seed); x.fillStyle = across(x, a, a + w, c[2], c[1], c[0]); x.fillRect(a, b, w, h);
  for (let y = 0, k = 0; y < h; y += size * 0.55, k++) for (let u = (k % 2) * -size * 0.5; u < w; u += size) { const u0 = Math.max(0, u), u1 = Math.min(w, u + size); if (u1 - u0 < 4) continue; const hh = Math.min(size * 0.55, h - y); box(x, a + u0 + 1, b + y + 1, u1 - u0 - 2, Math.max(1, hh - 2), r() > 0.5 ? alpha(l.rim, 0.03 + r() * 0.07) : alpha(c[2], 0.1 + r() * 0.16)); }
  line(x, [[a, b], [a + w, b]], rimOf(l, 0.6), 3);
}
const lit = (x: Ctx, cx: number, y: number, w: number, h: number, l: Light) => { arch(x, cx, y, w, h, l.lamps > 0.5 ? vertical(x, y - h, y, "#d98a3e", "#ffd890") : tones("#4a3440", l)[2]); if (l.lamps > 0.5) glow(x, cx, y - h * 0.4, h * 1.5, 0.42 * l.lamps); };

function tree(p: PropArgs, kind: "tree" | "olive" | "fruit" | "fig") {
  const { x, t, l, seed, sprites } = p, h = kind === "olive" ? 0.86 : 1, leaf = kind === "olive" ? "#7c8a5c" : kind === "fig" ? "#4c7c3c" : "#4a8440";
  const c = tones(leaf, l), w = tones("#6a4632", l), sway = Math.sin(t * 0.8 + seed) * 0.012;
  x.save(); x.scale(h, h);
  shape(x, [[-24, 2], [-13, -50], [-17, -120], [-40, -170], [-28, -176], [-4, -140], [10, -178], [22, -176], [14, -120], [15, -50], [28, 2]], across(x, -24, 26, w[2], w[1], w[0])); line(x, [[14, -110], [15, -50], [25, -2]], rimOf(l, 0.55), 2.4);
  x.rotate(sway);
  sprites.put(x, `tree${kind}${seed % 5}`, -170, -380, 340, 290, (g) => {
    const r = random((seed % 5) * 31 + 5);
    for (const [k, n] of [[c[2], 26], [blend(c[1], c[2], 0.3), 34], [c[1], 60], [blend(c[1], c[0], 0.6), 46]] as [string, number][]) { const top = k === c[2] ? 0 : k === c[1] ? 12 : 26; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()); oval(g, Math.cos(a) * d * 122 + top * 0.6, -232 + Math.sin(a) * d * 86 - top, (top > 20 ? 9 : 24) + r() * (top > 20 ? 9 : 16), (top > 20 ? 7 : 17) + r() * (top > 20 ? 6 : 11), alpha(k, 0.92), r() * 3); } }
    for (let i = 0; i < 120; i++) { const a = r() * TAU, d = 0.5 + r() * 0.52; oval(g, Math.cos(a) * d * 138, -236 + Math.sin(a) * d * 102, 6.4, 3, r() > 0.7 ? blend(c[0], l.rim, 0.25) : c[1], r() * 3); }
    if (kind === "fruit" || kind === "fig") for (let i = 0; i < 17; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.9, u = Math.cos(a) * d * 118, v = -225 + Math.sin(a) * d * 78; oval(g, u, v, 9, 9.6, tones(kind === "fig" ? "#6a3a7a" : "#d83a34", l)[1]); oval(g, u + 2.6, v - 3, 3, 2.6, "rgba(255,240,210,.7)"); }
  });
  x.restore();
}

function palm({ x, t, l, seed }: PropArgs) {
  const w = tones("#8a6240", l), c = tones("#4c8a44", l), s = Math.sin(t * 0.9 + seed) * 5;
  shape(x, [[-15, 2], [-8, -120], [2, -262], [12, -262], [9, -120], [15, 2]], across(x, -14, 14, w[2], w[1], w[0])); for (let i = 0; i < 13; i++) line(x, [[-13 + i * 0.9, -10 - i * 20], [2, -5 - i * 20], [13 - i * 0.2, -11 - i * 20]], alpha(w[2], 0.8), 2);
  for (let i = 0; i < 11; i++) { const a = -Math.PI + (i / 10) * Math.PI, d = 122 + (i % 3) * 14, ex = 7 + Math.cos(a) * d + s, ey = -262 + Math.sin(a) * d * 0.52 + 46; const m: P = [7 + Math.cos(a) * d * 0.55 + s * 0.4, -274 + Math.sin(a) * d * 0.62]; shape(x, [[7, -266], [m[0], m[1] - 9], [ex, ey], [m[0], m[1] + 13]], i % 2 ? c[1] : c[0]); line(x, [[7, -266], m, [ex, ey]], rimOf(l, 0.35), 1.8); }
  for (const q of [-7, 4, 15]) oval(x, q, -254, 7, 8, tones("#a86a2c", l)[1]);
}

function rock(x: Ctx, l: Light, s: number, seed: number) {
  const c = tones("#8a8078", l), r = random(seed), j = () => (r() - 0.5) * 12;
  poly(x, [[-62 * s, 2], [(-54 + j()) * s, -34 * s], [(-20 + j()) * s, (-62 + j()) * s], [(20 + j()) * s, (-58 + j()) * s], [(54 + j()) * s, -28 * s], [64 * s, 2]], across(x, -60 * s, 60 * s, c[2], c[1], c[0])); poly(x, [[-18 * s, -60 * s], [22 * s, -56 * s], [6 * s, -26 * s], [-26 * s, -32 * s]], alpha(l.rim, 0.24)); line(x, [[-52 * s, -34 * s], [-18 * s, -61 * s], [22 * s, -57 * s], [55 * s, -28 * s]], rimOf(l, 0.5), 2.2);
}

export function fire(x: Ctx, t: number, s = 1) {
  x.save(); x.scale(s, s); glow(x, 0, -44, 220, 0.5 + 0.08 * Math.sin(t * 8), "#ff9c4a"); glow(x, 0, -36, 100, 0.6, "#ffc46e");
  for (const [c, k] of [["#e2502a", 1], ["#ff9430", 0.72], ["#ffe08a", 0.42]] as [string, number][]) for (let i = 0; i < 5; i++) { const a = (i - 2) * 17 * k, h = (62 + 26 * Math.sin(t * 6.4 + i * 2.1) + (2 - Math.abs(i - 2)) * 20) * k, q = Math.sin(t * 5 + i) * 7; shape(x, [[a - 14 * k, -2], [a - 12 * k, -h * 0.42], [a + q, -h], [a + 13 * k, -h * 0.4], [a + 14 * k, -2]], alpha(c, 0.9)); }
  for (let i = 0; i < 9; i++) { const q = (t * 0.5 + i / 9) % 1; glow(x, Math.sin(i * 2.4 + t) * 34 * (0.4 + q), -60 - q * 130, 7, 1 - q, "#ffb45e"); }
  x.restore();
}
function logs(x: Ctx, l: Light) { const c = tones("#6a4028", l); line(x, [[-40, -4], [36, -16]], c[1], 13); line(x, [[-34, -17], [42, -4]], c[0], 13); }

function tent(x: Ctx, l: Light, c0: string, seed: number, t: number) {
  const c = tones(c0, l), w = Math.sin(t * 1.1 + seed) * 2;
  shape(x, [[-172, 0], [-138, -96], [-62, -152], [0, -192], [62, -152], [138, -96], [172, 0], [0, 6]], across(x, -170, 170, c[2], c[1], c[0])); for (const a of [-118, -66, 66, 118]) line(x, [[a * 0.12, -186], [a * 0.75 + w, -96], [a * 1.12, -3]], alpha(c[2], 0.75), 3);
  poly(x, [[-46, 0], [0, -158], [46, 0]], l.lamps > 0.5 ? vertical(x, -150, 0, "#8a4a2c", "#ffc56e") : c[2]); if (l.lamps > 0.5) glow(x, 0, -44, 150, 0.45 * l.lamps); shape(x, [[-50, 0], [-6, -156], [-24, -66], [-26 + w, 0]], c[1]); shape(x, [[50, 0], [6, -156], [24, -66], [26 + w, 0]], c[0]);
  line(x, [[0, -188], [0, -214]], tones(WOOD, l)[1], 5); line(x, [[-172, 0], [-138, -96], [-62, -152], [0, -192], [62, -152], [138, -96], [172, 0]], rimOf(l, 0.55), 3); for (const q of [-1, 1]) line(x, [[q * 120, -110], [q * 214, 2]], alpha(l.rim, 0.4), 2);
}

/** The stable of the Christmas film, open to the front and full of light. */
function stable({ x, l, sprites }: PropArgs) {
  sprites.put(x, "stable", -350, -530, 700, 545, (c) => {
    c.beginPath(); c.moveTo(-262, 0); c.lineTo(-262, -316); c.lineTo(0, -470); c.lineTo(262, -316); c.lineTo(262, 0); c.closePath();
    const g = c.createRadialGradient(0, -96, 10, 0, -136, 390); ["#fff0c0", "#ffc873", "#d9803a", "#803c28", "#331a2c"].forEach((q, i) => g.addColorStop([0, 0.16, 0.42, 0.72, 1][i], q)); c.fillStyle = g; c.fill(); c.save(); c.clip(); for (let i = -6; i <= 6; i++) line(c, [[i * 43, -486], [i * 43, 0]], "rgba(80,32,20,.26)", 3); c.restore();
    const beamWood = (p: P[], w: number) => { line(c, p, "#170b14", w); line(c, p.map(([a, b]) => [a + (a < 0 ? w * 0.28 : -w * 0.28), b + 2] as P), "rgba(255,170,90,.42)", w * 0.16); };
    for (const q of [-1, 1]) { beamWood([[q * 262, 4], [q * 262, -320]], 24); beamWood([[q * 262, -236], [q * 196, -302]], 12); } beamWood([[-262, -304], [262, -304]], 18); beamWood([[0, -304], [0, -456]], 14);
    const r = random(17); for (const s of [-1, 1]) { poly(c, [[0, -504], [s * 338, -302], [s * 322, -274], [0, -452]], "#1a0e1a"); for (let i = 0; i < 190; i++) { const k = r(), v = r(), a = s * k * 334, b = -502 + k * 202 + v * 30; line(c, [[a, b], [a + s * (16 + r() * 18), b + 13 + r() * 14]], ["#2b1722", "#3a2028", "#4f2e2e", "#6e4634"][Math.floor(r() * 4)], 3); } }
    for (const s of [-1, 1]) line(c, [[s * 334, -304], [0, -505]], alpha(l.rim, 0.5), 3);
  }, 2);
  glow(x, 0, -96, 270, 0.22, "#ffce82");
}
/** The house at Bethlehem where the wise men came: a wide arch open on a lamplit room. */
export function openHouse({ x, l, t, seed, sprites }: PropArgs) {
  sprites.put(x, "open-house", -350, -440, 700, 450, (c) => {
    blocks(c, -320, -370, 640, 374, "#c89a70", l, seed, 58); box(c, -334, -386, 668, 20, tones("#c89a70", l)[0], 3); for (let i = 0; i < 11; i++) box(c, -300 + i * 58, -350, 12, 12, tones(WOOD, l)[2]);
    arch(c, 0, 4, 500, 336, "#2a1420"); c.save(); c.beginPath(); c.moveTo(-236, 4); c.lineTo(-236, -90); c.bezierCurveTo(-236, -250, -130, -322, 0, -322); c.bezierCurveTo(130, -322, 236, -250, 236, -90); c.lineTo(236, 4); c.closePath(); c.clip();
    const g = c.createRadialGradient(0, -100, 10, 0, -130, 340); ["#fff0c0", "#ffc873", "#cf7c3c", "#743628", "#32182a"].forEach((q, i) => g.addColorStop([0, 0.16, 0.42, 0.72, 1][i], q)); c.fillStyle = g; c.fillRect(-250, -340, 500, 350); for (let y = -300; y < 0; y += 34) line(c, [[-240, y], [0, y + 3], [240, y]], "rgba(80,32,20,.2)", 2.4); c.restore();
  }, 2);
  for (const a of [-176, 176]) { line(x, [[a, -300], [a, -238]], "#2a1420", 2.4); flame(x, a, -226, 0.9, t); }
  glow(x, 0, -96, 270, 0.2, "#ffce82");
}
function manger({ x, t, l, seed }: PropArgs, withBaby: boolean) {
  for (const q of [-1, 1]) line(x, [[q * -52, 0], [q * 42, -52]], tones("#4a2820", l)[1], 11);
  const r = random(seed); for (let i = 0; i < 90; i++) { const a = (r() - 0.5) * 124, b = -58 - r() * 16 * (1 - Math.abs(a) / 80); line(x, [[a, b], [a + (r() - 0.5) * 36, b - 4 - r() * 13]], ["#ffe09a", "#f0b95c", "#c98838", "#fff0c4"][i % 4], 2.6); }
  if (withBaby) { glow(x, 0, -82, 190, 0.5 + 0.05 * Math.sin(t * 2), "#ffe0a0"); glow(x, -6, -84, 80, 0.5, "#fff2cc"); baby(x, 0, -75, { ...l, dim: 0.02 }); }
  shape(x, [[-70, -64], [-36, -60], [0, -58], [36, -60], [70, -64], [52, -28], [0, -25], [-52, -28]], tones("#6a3a28", l)[1]); for (const y of [-52, -39]) line(x, [[-60, y], [0, y + 5], [60, y]], "rgba(255,190,110,.45)", 2);
}

function ark({ x, l, sprites }: PropArgs) {
  sprites.put(x, "ark", -430, -400, 860, 420, (g) => {
    const c = tones("#8a5a34", l);
    shape(g, [[-410, -196], [-370, -70], [-300, 0], [0, 12], [300, 0], [370, -70], [410, -196], [360, -170], [0, -152], [-360, -170]], vertical(g, -196, 10, c[0], c[1], c[2])); for (let i = 1; i < 6; i++) line(g, [[-386 + i * 14, -168 + i * 28], [0, -146 + i * 27], [386 - i * 14, -168 + i * 28]], alpha(c[2], 0.75), 3);
    planks(g, -270, -278, 540, 124, tones("#9a6a40", l), l, 5); poly(g, [[-320, -274], [-230, -372], [230, -372], [320, -274]], across(g, -300, 300, c[2], c[1], c[0])); line(g, [[-320, -274], [-230, -372]], rimOf(l, 0.5), 3); line(g, [[-230, -372], [230, -372]], rimOf(l), 4); line(g, [[230, -372], [320, -274]], rimOf(l), 3);
    for (let i = 0; i < 7; i++) lit(g, -225 + i * 75, -210, 26, 38, l); box(g, -60, -146, 120, 128, tones("#4a2c1c", l)[2], 4); line(g, [[-410, -196], [-360, -170], [0, -152], [360, -170], [410, -196]], rimOf(l), 4);
  });
}
function boat({ x, t, l, seed }: PropArgs, ship: boolean, front: boolean) {
  const c = tones("#8a5a38", l), w = ship ? 250 : 176;
  if (!front) {
    shape(x, [[-w - 10, -72], [-w + 30, -26], [w - 30, -26], [w + 10, -72], [w - 40, -44], [-w + 40, -44]], c[2]);
    const m = ship ? 390 : 270, b = Math.sin(t * 0.9 + seed) * 9; line(x, [[0, -30], [0, -m]], tones(WOOD, l)[1], 9); line(x, [[-w * 0.62, -m + 26], [w * 0.62, -m + 26]], tones(WOOD, l)[0], 7);
    const s = tones("#f0dcb8", l); shape(x, [[-w * 0.6, -m + 28], [0, -m + 32], [w * 0.6, -m + 28], [w * 0.62 + b, -m * 0.62], [w * 0.52, -m * 0.38], [b * 2, -m * 0.33], [-w * 0.52, -m * 0.38], [-w * 0.52 + b, -m * 0.62]], across(x, -w * 0.6, w * 0.6, s[2], s[1], s[0])); for (const q of [-0.3, 0, 0.3]) line(x, [[q * w, -m + 30], [q * w + b * 1.4, -m * 0.6], [q * w, -m * 0.36]], alpha(s[2], 0.45), 2.4); line(x, [[0, -m], [-w, -60]], alpha(l.rim, 0.4), 1.8); line(x, [[0, -m], [w, -60]], alpha(l.rim, 0.4), 1.8); return;
  }
  shape(x, [[-w - 16, -78], [-w + 14, -14], [-w + 60, 26], [w - 60, 26], [w - 14, -14], [w + 16, -78], [w - 50, -48], [0, -40], [-w + 50, -48]], vertical(x, -78, 30, c[0], c[1], c[2])); for (const q of [-20, 0]) line(x, [[-w + 18 - q, q - 8], [0, q + 2], [w - 18 + q, q - 8]], alpha(c[2], 0.8), 3); line(x, [[-w - 16, -78], [-w + 50, -48], [0, -40], [w - 50, -48], [w + 16, -78]], rimOf(l), 4);
}

function temple({ x, l, t, sprites, seed }: PropArgs, gold = true) {
  sprites.put(x, `temple${gold}`, -270, -390, 540, 400, (c) => {
    const s = gold ? "#f0dcb0" : "#c8b498", q = tones(s, l);
    box(c, -260, -22, 520, 26, q[1]); box(c, -236, -42, 472, 22, q[0]); blocks(c, -190, -290, 380, 250, s, l, seed, 46); box(c, -214, -312, 428, 26, across(c, -214, 214, q[2], q[1], q[0])); poly(c, [[-214, -312], [0, -376], [214, -312]], across(c, -214, 214, q[2], q[1], q[0])); line(c, [[-214, -312], [0, -376], [214, -312]], rimOf(l), 4);
    if (gold) { box(c, -214, -316, 428, 7, tones(GOLD, l)[0]); for (let i = 0; i < 12; i++) poly(c, [[-206 + i * 37, -316], [-200 + i * 37, -336], [-194 + i * 37, -316]], tones(GOLD, l)[0]); }
    lit(c, 0, -40, 96, 190, l); for (const a of [-160, -92, 92, 160]) { box(c, a - 15, -286, 30, 246, across(c, a - 15, a + 15, q[2], q[1], q[0])); box(c, a - 21, -292, 42, 13, gold ? tones(GOLD, l)[0] : q[0], 3); box(c, a - 20, -50, 40, 11, q[0], 3); }
  });
  if (gold) glow(x, 0, -230, 330, 0.2 + 0.03 * Math.sin(t), "#ffd88c");
}
function battlement(x: Ctx, a: number, b: number, w: number, l: Light, base: string) { const c = tones(base, l); for (let u = 0; u < w - 12; u += 30) box(x, a + u, b - 18, 18, 20, c[u > w / 2 ? 0 : 1]); }
function walls({ x, l, seed, sprites }: PropArgs, kind: "walls" | "gate" | "fortress" | "city" | "tower" | "palace") {
  sprites.put(x, kind, -420, -430, 840, 440, (c) => {
    const s = kind === "palace" ? "#e0c090" : "#c4a47c";
    if (kind === "tower") { blocks(c, -62, -330, 124, 334, s, l, seed, 36); blocks(c, -76, -362, 152, 36, s, l, seed + 1, 30); battlement(c, -76, -362, 152, l, s); lit(c, 0, -226, 24, 44, l); lit(c, 0, 0, 44, 84, l); return; }
    if (kind === "city") { const r = random(seed); for (let i = 0; i < 26; i++) { const a = -330 + r() * 600, w = 50 + r() * 50, h = 120 + r() * 150 + (300 - Math.abs(a + 25)) * 0.26, q = tones(blend(s, "#a87c5c", r() * 0.6), l); box(c, a, -h, w, h, across(c, a, a + w, q[2], q[1], q[0])); box(c, a - 2, -h - 5, w + 4, 6, q[0]); if (r() > 0.72) { c.fillStyle = q[1]; c.beginPath(); c.arc(a + w / 2, -h - 4, w * 0.36, Math.PI, 0); c.fill(); } lit(c, a + w * (0.3 + r() * 0.4), -h + 42, 11, 20, l); } }
    if (kind === "palace") { blocks(c, -250, -270, 500, 274, s, l, seed, 48); blocks(c, -120, -350, 240, 90, s, l, seed + 2, 48); battlement(c, -250, -270, 500, l, s); battlement(c, -120, -350, 240, l, s); for (const a of [-190, -110, 110, 190]) { lit(c, a, -150, 34, 66, l); lit(c, a, -24, 34, 76, l); } lit(c, 0, 0, 92, 156, l); lit(c, 0, -274, 40, 50, l); for (const a of [-250, 250]) { const g = tones(GOLD, l)[0]; line(c, [[a, -286], [a, -370]], g, 4); shape(c, [[a, -368], [a + 44, -358], [a, -338]], tones("#a02a40", l)[0]); } return; }
    const h = kind === "city" ? 96 : 176; blocks(c, -390, -h, 780, h + 4, s, l, seed, 44); battlement(c, -390, -h, 780, l, s);
    for (const a of kind === "gate" ? [-128, 128] : [-330, 0, 330]) { if (kind === "city" && a === 0) continue; blocks(c, a - 52, -h - 74, 104, h + 78, s, l, seed + a, 36); battlement(c, a - 52, -h - 74, 104, l, s); lit(c, a, -h - 10, 16, 34, l); }
    if (kind !== "walls") { arch(c, 0, 4, 118, Math.min(150, h - 6), tones("#4a3420", l)[2]); arch(c, 0, 4, 100, Math.min(140, h - 14), l.lamps > 0.5 ? vertical(c, -140, 0, "#8a4a28", "#ffc870") : vertical(c, -140, 0, tones("#6a4428", l)[1], tones("#8a5c38", l)[1])); if (l.lamps > 0.5) glow(c, 0, -50, 150, 0.4); if (kind === "gate" && l.lamps <= 0.5) { box(c, -2, -136, 4, 140, "#2a1810"); for (const y of [-40, -90]) box(c, -48, y, 96, 6, tones("#5a4a44", l)[1]); } }
  });
}

function house({ x, l, seed, sprites }: PropArgs, kind: "house" | "synagogue") {
  sprites.put(x, `${kind}${seed % 3}`, -210, -290, 420, 300, (c) => {
    const s = ["#d0a878", "#c89a70", "#dab890"][seed % 3], w = kind === "house" ? 150 : 184, h = kind === "house" ? 186 : 226; blocks(c, -w, -h, w * 2, h + 4, s, l, seed, 52); box(c, -w - 8, -h - 12, w * 2 + 16, 16, tones(s, l)[0], 2); lit(c, -20, 0, 66, 118, l); lit(c, 84, -82, 34, 48, l);
    if (kind === "house") { for (let i = 0; i < 7; i++) box(c, -w + 16 + i * 42, -h - 2, 9, 9, tones(WOOD, l)[2]); line(c, [[-w - 34, 0], [-w - 10, -h - 26]], tones(WOOD, l)[1], 6); line(c, [[-w - 10, 0], [-w + 14, -h - 26]], tones(WOOD, l)[1], 6); for (let i = 1; i < 8; i++) line(c, [[-w - 34 + i * 3, -i * 25], [-w - 10 + i * 3, -i * 25]], tones(WOOD, l)[0], 4); }
    else { poly(c, [[-w - 12, -h - 10], [0, -h - 58], [w + 12, -h - 10]], tones(s, l)[1]); for (const a of [-130, 134]) box(c, a - 12, -h, 24, h, tones(s, l)[0]); c.strokeStyle = tones(GOLD, l)[0]; c.lineWidth = 4; for (const q of [0, Math.PI]) { c.beginPath(); for (let i = 0; i < 4; i++) { const a = q - Math.PI / 2 + (i * TAU) / 3; c.lineTo(Math.cos(a) * 17, -h - 24 + Math.sin(a) * 17); } c.stroke(); } }
  });
}

function cross(x: Ctx, l: Light, s = 1, a = 0) { x.save(); x.translate(a, 0); x.scale(s, s); const c = tones("#6a4028", l); box(x, -11, -330, 22, 334, across(x, -11, 11, c[2], c[1], c[0])); box(x, -92, -262, 184, 21, vertical(x, -262, -241, c[0], c[1], c[2])); line(x, [[11, -328], [11, 0]], rimOf(l), 2.5); line(x, [[-92, -262], [92, -262]], rimOf(l), 2.5); box(x, -20, -314, 40, 20, tones("#d8c098", l)[1], 2); x.restore(); }

function pile(x: Ctx, l: Light, t: number, seed: number) { const r = random(seed); for (let i = 0; i < 30; i++) { const a = (r() + r() - 1) * 52, b = -4 - r() * 26 * (1 - Math.abs(a) / 58), c = tones(i % 3 ? "#f0c04c" : "#d8d8e0", l); oval(x, a, b, 9, 5, c[2]); oval(x, a, b - 2, 9, 5, c[0]); } for (let i = 0; i < 4; i++) glow(x, (r() - 0.5) * 80, -8 - r() * 20, 15, Math.pow(Math.max(0, Math.sin(t * 2 + i * 2)), 4), "#fff6d0"); }
function jar(x: Ctx, a: number, s: number, l: Light, c0 = "#b0683e") { const c = tones(c0, l); x.save(); x.translate(a, 0); x.scale(s, s); shape(x, [[-15, 0], [-29, -30], [-21, -58], [-11, -68], [11, -68], [21, -58], [29, -30], [15, 0]], across(x, -29, 29, c[2], c[1], c[0])); box(x, -14, -76, 28, 9, c[0], 3); line(x, [[14, -68], [32, -56], [24, -38]], c[1], 5); line(x, [[-25, -38], [0, -33], [26, -38]], alpha(c[2], 0.7), 3); line(x, [[18, -58], [27, -30], [15, -2]], rimOf(l, 0.6), 2); x.restore(); }
function wheel(x: Ctx, a: number, b: number, r: number, rot: number, l: Light) { const c = tones(WOOD, l)[1]; x.strokeStyle = c; x.lineWidth = 7; x.beginPath(); x.arc(a, b, r, 0, TAU); x.stroke(); for (let i = 0; i < 6; i++) { const q = rot + (i * Math.PI) / 3; line(x, [[a - Math.cos(q) * r, b - Math.sin(q) * r], [a + Math.cos(q) * r, b + Math.sin(q) * r]], c, 3.5); } oval(x, a, b, 7, 7, tones(GOLD, l)[0]); }
function menorah(x: Ctx, l: Light, t: number) { const g = tones(GOLD, l); line(x, [[0, 0], [0, -140]], g[1], 8); box(x, -30, -8, 60, 10, g[0], 3); x.strokeStyle = g[0]; x.lineWidth = 6; for (const r of [24, 46, 68]) { x.beginPath(); x.arc(0, -140, r, 0, Math.PI); x.stroke(); } for (let i = -3; i <= 3; i++) { const a = i * 23; box(x, a - 7, -146, 14, 8, g[0], 2); flame(x, a, -146, 0.62, t + i, 0.55); } }
function idol(x: Ctx, l: Light, seed: number) { const c = tones(seed % 2 ? GOLD : "#b89a70", l), g = across(x, -44, 44, c[2], c[1], c[0]); box(x, -58, -34, 116, 36, tones(STONE, l)[1], 3); shape(x, [[-40, -34], [-44, -90], [-32, -150], [-18, -180], [18, -180], [32, -150], [44, -90], [40, -34]], g); oval(x, 0, -204, 23, 27, g); poly(x, [[-25, -214], [-34, -262], [-9, -232], [0, -254], [9, -232], [34, -262], [25, -214]], c[0]); for (const q of [-9, 9]) oval(x, q, -206, 4, 2.6, "#2a0c10"); line(x, [[-10, -192], [0, -190], [10, -192]], "#2a0c10", 2.4); line(x, [[-34, -140], [-8, -112], [10, -124]], c[2], 9); line(x, [[34, -140], [8, -106], [-10, -118]], c[2], 9); line(x, [[19, -178], [33, -150], [44, -90], [40, -36]], rimOf(l), 3); }

/** Paint a thing by name. `into` is how long it has been in view, for things that open, pour or grow. */
export function prop(p: PropArgs, name: AnyProp, into = 9): void {
  const { x, t, l, seed, sprites } = p, r = random(seed), g = tones(GOLD, l), wood = tones(WOOD, l), stone = tones(STONE, l);
  if (animal(x, name, t, l, false, name === "calf" ? GOLD : undefined)) return;
  switch (name) {
    // growing things
    case "tree": return tree(p, "tree"); case "olive": return tree(p, "olive"); case "tree-fruit": return tree(p, "fruit"); case "fig": return tree(p, "fig"); case "palm": return palm(p);
    case "vine": box(x, -70, -96, 7, 98, wood[1]); box(x, 64, -96, 7, 98, wood[1]); line(x, [[-68, -92], [0, -86], [68, -92]], wood[0], 6); for (let i = 0; i < 26; i++) { const a = -76 + r() * 152; oval(x, a + Math.sin(t + i) * 1.4, -104 + r() * 40, 13, 9, i % 3 ? tones("#4a8438", l)[1] : tones("#6aa048", l)[0], r() * 3); } for (let i = 0; i < 5; i++) for (let k = 0; k < 8; k++) { const a = -56 + i * 28; oval(x, a + ((k % 3) - 1) * 7, -58 + Math.floor(k / 3) * 8, 5, 5, tones("#6a2f82", l)[k % 2]); } return;
    case "bush": case "burningbush": case "thorns": { const th = name === "thorns"; for (let i = 0; i < 24; i++) { const a = -1.5 + r() * 3 - Math.PI / 2, d = 44 + r() * 52, q = Math.sin(t * 1.2 + i) * 2; line(x, [[(r() - 0.5) * 20, 0], [Math.cos(a) * d * 0.5, Math.sin(a) * d * 0.6], [Math.cos(a) * d + q, Math.sin(a) * d]], tones(th ? "#6a5444" : "#5a4430", l)[i % 2], th ? 3 : 2.4); if (!th) oval(x, Math.cos(a) * d * 0.92 + q, Math.sin(a) * d * 0.92, 14, 10, tones("#5a8a44", l)[i % 3 ? 1 : 0], r() * 3); else for (const k of [0.5, 0.8]) line(x, [[Math.cos(a) * d * k, Math.sin(a) * d * k], [Math.cos(a) * d * k + 7, Math.sin(a) * d * k - 6]], rimOf(l, 0.6), 1.6); } if (name === "burningbush") { fire(x, t, 1.25); glow(x, 0, -80, 340, 0.4, "#ffc46e"); } return; }
    case "reeds": for (let i = 0; i < 20; i++) { const a = -70 + i * 7.4, h = 60 + r() * 68, q = Math.sin(t * 1.1 + i * 0.4) * 7; line(x, [[a, 4], [a + q * 0.4, -h * 0.6], [a + q, -h]], tones("#6a8a44", l)[i % 3], 3); if (i % 3 === 0) oval(x, a + q, -h - 6, 4, 12, tones("#7a4a2c", l)[1]); } return;
    case "flowers": for (let i = 0; i < 15; i++) { const a = -80 + r() * 160, b = r() * 14, h = 22 + r() * 26, q = Math.sin(t * 1.4 + i) * 3; line(x, [[a, b], [a + q, b - h]], tones("#5a8a44", l)[1], 2.4); const c = ["#ff8fa8", "#ffd66e", "#fff6ea", "#c79af0"][i % 4]; for (let k = 0; k < 5; k++) oval(x, a + q + Math.cos(k * 1.26) * 5, b - h + Math.sin(k * 1.26) * 5, 4.4, 4.4, tones(c, l)[0]); oval(x, a + q, b - h, 3, 3, "#ffd25a"); } return;
    case "grain": for (let i = 0; i < 44; i++) { const a = -120 + r() * 240, b = r() * 16, h = 66 + r() * 32, q = Math.sin(t * 1.3 + a * 0.03) * 8, c = tones(i % 2 ? "#e0b04c" : "#c8923c", l)[i % 3 ? 1 : 0]; line(x, [[a, b], [a + q * 0.4, b - h * 0.6], [a + q, b - h]], c, 2.4); oval(x, a + q * 1.1, b - h - 8, 4, 12, c, q * 0.02); } return;
    case "sheaves": for (const a of [-62, 0, 62]) { for (let i = 0; i < 18; i++) { const q = (i - 8.5) * 3.6; line(x, [[a + q * 0.9, 0], [a + q * 0.3, -46], [a + q * 1.4, -98 - (i % 4) * 5]], tones(i % 2 ? "#e8b850" : "#c88c34", l)[i % 3 ? 1 : 0], 4); } box(x, a - 14, -52, 28, 9, wood[1], 3); } return;
    case "rock": case "stone": return rock(x, l, name === "rock" ? 1.35 : 0.72, seed);
    case "rocks": for (const [a, s] of [[-66, 0.7], [58, 0.95], [6, 0.5]]) at(x, a, a === 6 ? 10 : 0, 1, () => rock(x, l, s, seed + a)); return;
    // buildings
    case "tent": return tent(x, l, ["#a8744c", "#8a5a44", "#b88c5c"][seed % 3], seed, t);
    case "city": case "walls": case "gate": case "fortress": case "tower": case "palace": return walls(p, name);
    case "temple": return temple(p); case "synagogue": case "house": return house(p, name); case "stable": return stable(p); case "manger": return manger(p, false); case "ark": return ark(p);
    case "ruins": sprites.put(x, "ruins", -230, -270, 460, 290, (c) => { for (const [a, h] of [[-160, 230], [-72, 120], [30, 180], [138, 90]]) { blocks(c, a - 21, -h, 42, h + 3, "#a8987f", l, seed + a, 40); poly(c, [[a - 21, -h], [a - 8, -h - 16], [a + 4, -h - 4], [a + 21, -h - 10], [a + 21, -h]], stone[1]); } for (let i = 0; i < 9; i++) at(c, -190 + i * 46, 4 + r() * 8, 0.24 + r() * 0.2, () => rock(c, l, 1, seed + i)); }); for (let i = 0; i < 3; i++) glow(x, -80 + i * 90 + Math.sin(t * 0.3 + i) * 10, -190 - ((t * 9 + i * 50) % 150), 74, 0.12, "#8a8290", 0.8, false); return;
    case "pyramid": sprites.put(x, "pyramid", -420, -330, 840, 340, (c) => { for (const [a, s] of [[210, 0.62], [-70, 1]]) { const q = tones("#d8b070", l); poly(c, [[a - 260 * s, 0], [a, -300 * s], [a + 260 * s, 0]], q[2]); poly(c, [[a, -300 * s], [a + 260 * s, 0], [a - 60 * s, 0]], across(c, a - 60 * s, a + 260 * s, q[1], q[0])); for (let i = 1; i < 10; i++) line(c, [[a - 26 * i * s, (-300 + i * 30) * s], [a - 6 * i * s, (-300 + i * 30) * s], [a + 26 * i * s, (-300 + i * 30) * s]], alpha(q[2], 0.4), 2); line(c, [[a, -300 * s], [a + 260 * s, 0]], rimOf(l), 3); } }); return;
    case "market": for (const q of [-1, 0, 1]) at(x, q * 170, 0, 1, () => { for (const a of [-62, 62]) box(x, a - 4, -150, 8, 150, wood[1]); for (let i = 0; i < 6; i++) { const c = tones(i % 2 ? "#f0e0c0" : ["#a83a3a", "#3f6c94", "#c08a34"][q + 1], l)[1]; poly(x, [[-76 + i * 25, -176], [-51 + i * 25, -176], [-47 + i * 26, -136 + Math.sin(t + i) * 2], [-79 + i * 26, -136 + Math.sin(t + i) * 2]], c); } planks(x, -70, -62, 140, 60, wood, l, 3); for (let i = 0; i < 12; i++) oval(x, -58 + i * 10.5, -68 - (i % 2) * 6, 8, 8, tones(["#d8502c", "#e8b040", "#6a9a3a"][(i + q + 3) % 3], l)[0]); }); return;
    case "tabernacle": { const c = tones("#a83a4a", l); planks(x, -190, -160, 380, 164, tones("#d8a850", l), l, 1); for (let i = 0; i < 10; i++) box(x, -186 + i * 38, -158, 34, 160, [tones("#3a4a9a", l)[1], tones("#7a2f7a", l)[1], c[1], tones("#e8dcc4", l)[1]][i % 4]); shape(x, [[-212, -152], [-190, -184], [0, -192], [190, -184], [212, -152], [0, -146]], across(x, -210, 210, tones("#8a5a40", l)[2], tones("#a87450", l)[0])); for (let i = 0; i < 7; i++) box(x, -194 + i * 62, -160, 8, 162, g[0]); line(x, [[-212, -152], [-190, -184], [0, -192], [190, -184], [212, -152]], rimOf(l), 3); glow(x, 0, -200, 260, 0.32, "#ffe0a0"); return; }
    case "tomb": { sprites.put(x, "tomb", -300, -300, 600, 320, (c) => { const q = tones("#a89884", l); shape(c, [[-280, 6], [-262, -130], [-180, -230], [-40, -282], [120, -262], [230, -170], [276, 6]], across(c, -270, 270, q[2], q[1], q[0])); for (let i = 0; i < 26; i++) line(c, [[-230 + r() * 430, -30 - r() * 190], [-200 + r() * 430, -30 - r() * 190]], alpha(q[2], 0.18), 3); line(c, [[-262, -130], [-180, -230], [-40, -282], [120, -262], [230, -170]], rimOf(l), 4); arch(c, 0, 4, 128, 156, "#140a18"); c.strokeStyle = alpha(q[0], 0.8); c.lineWidth = 6; c.beginPath(); c.arc(0, -88, 66, Math.PI, 0); c.stroke(); }); glow(x, 0, -56, 130, 0.55 + 0.06 * Math.sin(t * 1.6), "#ffe6a8"); const q = tones("#b8a890", l); oval(x, 112, -66, 68, 70, across(x, 44, 180, q[2], q[1], q[0])); x.strokeStyle = rimOf(l, 0.6); x.lineWidth = 3; x.beginPath(); x.arc(112, -66, 66, -1.5, 0.7); x.stroke(); x.strokeStyle = alpha(q[2], 0.5); x.beginPath(); x.arc(112, -66, 42, 0, TAU); x.stroke(); return; }
    case "cross": glow(x, 0, -240, 380, 0.42 + 0.05 * Math.sin(t), "#ffd68c"); beam(x, 0, -900, 0, 190, 0.6); return cross(x, l);
    case "crosses": glow(x, 0, -240, 420, 0.42, "#ffc07a"); cross(x, l, 0.8, -190); cross(x, l, 0.8, 190); return cross(x, l, 1.05);
    case "furnace": blocks(x, -140, -250, 280, 254, "#8a5444", l, seed, 40); blocks(x, -60, -330, 120, 84, "#7a4a3c", l, seed + 1, 34); arch(x, 0, 2, 150, 170, vertical(x, -170, 0, "#b83a1c", "#ffb040", "#fff0b0")); fire(x, t, 1.3); glow(x, 0, -70, 360, 0.5, "#ff8a3c"); return;
    case "statue": case "idol": return name === "idol" ? idol(x, l, seed) : at(x, 0, 0, 1.5, () => idol(x, l, 1));
    // furniture
    case "altar": blocks(x, -66, -80, 132, 82, "#a89880", l, seed, 36); box(x, -76, -92, 152, 15, stone[0], 3); for (const q of [-70, 60]) poly(x, [[q, -92], [q + 5, -112], [q + 11, -92]], stone[0]); x.save(); x.translate(0, -90); logs(x, l); fire(x, t, 0.85); x.restore(); return;
    case "well": blocks(x, -56, -58, 112, 60, "#a89880", l, seed, 30); oval(x, 0, -58, 60, 15, stone[0]); oval(x, 0, -58, 46, 10, "#0e1830"); glow(x, 8, -58, 26, 0.4, "#8ab4e0"); for (const a of [-58, 52]) box(x, a, -160, 7, 104, wood[1]); line(x, [[-66, -158], [66, -158]], wood[0], 8); line(x, [[0, -158], [Math.sin(t) * 3, -92]], tones("#c8a878", l)[1], 2.6); box(x, -12 + Math.sin(t) * 3, -94, 24, 22, wood[0], 3); return;
    case "boat": case "ship": boat(p, name === "ship", false); return boat(p, name === "ship", true);
    case "throne": box(x, -78, -18, 156, 20, g[1], 3); box(x, -62, -36, 124, 20, g[0], 3); shape(x, [[-46, -36], [-52, -180], [-34, -246], [0, -268], [34, -246], [52, -180], [46, -36]], across(x, -52, 52, g[2], g[1], g[0])); shape(x, [[-32, -40], [-36, -176], [-22, -226], [0, -240], [22, -226], [36, -176], [32, -40]], tones("#8a2038", l)[1]); for (const q of [-1, 1]) { box(x, q > 0 ? 40 : -56, -104, 16, 74, g[1], 4); oval(x, q * 48, -108, 12, 9, g[0]); } oval(x, 0, -252, 8, 8, "#fff0b8"); glow(x, 0, -220, 170, 0.35); return;
    case "table": planks(x, -120, -76, 240, 13, wood, l, 1); for (const a of [-108, 96]) box(x, a, -64, 12, 66, wood[2]); shape(x, [[-104, -77], [104, -77], [98, -42], [-98, -42]], tones("#f0e4d0", l)[1]); for (const a of [-62, 6, 66]) oval(x, a, -84, 21, 9, tones("#c8884a", l)[0]); at(x, -26, -76, 0.42, () => jar(x, 0, 1, l)); line(x, [[38, -78], [38, -92]], g[0], 4); shape(x, [[28, -92], [48, -92], [45, -108], [31, -108]], g[0]); flame(x, 100, -80, 0.5, t, 0.8); return;
    case "bed": box(x, -100, -44, 200, 17, wood[1], 3); for (const a of [-98, 86]) box(x, a, -62, 12, 64, wood[2]); shape(x, [[-96, -44], [-90, -62], [0, -66], [92, -62], [98, -44]], tones("#8a4a5a", l)[1]); box(x, -92, -70, 46, 20, tones("#f0e4d0", l)[1], 8); return;
    case "wagon": case "chariot": { const m = t * 2.4; if (name === "chariot") { shape(x, [[-58, -34], [-66, -96], [-40, -110], [40, -110], [58, -72], [50, -34]], across(x, -66, 58, g[2], g[1], g[0])); line(x, [[50, -48], [132, -52]], wood[1], 7); line(x, [[-40, -109], [40, -109], [57, -72]], rimOf(l), 3); wheel(x, -6, -36, 36, m, l); } else { planks(x, -106, -92, 212, 46, wood, l, 3); for (const a of [-60, -10, 42]) held(x, a, -92, l); wheel(x, -66, -34, 34, m, l); wheel(x, 66, -34, 34, m, l); } return; }
    case "stairs": x.save(); for (let i = 0; i < 17; i++) { const k = i / 17, w = 150 - k * 94; box(x, 60 * k - w / 2, -i * 40, w, 13, alpha("#fff0c4", 0.85 - k * 0.4), 3); glow(x, 60 * k, -i * 40, w * 0.8, 0.22 + 0.1 * Math.sin(t * 1.4 - i * 0.6), "#ffe6a8"); } glow(x, 60, -700, 420, 0.7, "#fff0c4"); x.restore(); return;
    case "pit": oval(x, 0, 4, 116, 27, stone[2]); oval(x, 0, 6, 98, 20, "#07040c"); for (let i = 0; i < 12; i++) at(x, Math.cos(i * 0.52) * 110, 4 + Math.sin(i * 0.52) * 25, 0.2, () => rock(x, l, 1, seed + i)); return;
    case "ark-covenant": glow(x, 0, -110, 260, 0.5 + 0.05 * Math.sin(t * 1.4), "#ffe0a0"); line(x, [[-140, -34], [140, -34]], g[1], 7); box(x, -78, -76, 156, 64, across(x, -78, 78, g[2], g[1], g[0]), 3); box(x, -86, -86, 172, 13, g[0], 3); for (let i = 0; i < 5; i++) box(x, -66 + i * 28, -66, 20, 44, alpha(g[2], 0.5), 2); for (const q of [-1, 1]) { x.save(); x.translate(q * 50, -86); x.scale(q, 1); shape(x, [[-8, 0], [-12, -28], [-2, -44], [10, -28], [14, 0]], g[0]); oval(x, -3, -50, 8, 9, g[0]); shape(x, [[4, -30], [-6, -66], [-46, -74], [-30, -52], [-8, -30]], "#fff0b8"); x.restore(); } glow(x, 0, -128, 70, 0.8, "#fff8e0"); return;
    case "lampstand": return menorah(x, l, t);
    case "window": arch(x, 0, -150, 104, 150, "#2a1620"); arch(x, 0, -156, 88, 136, vertical(x, -290, -156, l.sky[1], l.sky[3], l.sky[4])); box(x, -2, -290, 5, 134, "#2a1620"); return;
    case "prisonbars": for (let i = 0; i < 12; i++) { box(x, -200 + i * 36, -330, 9, 332, across(x, -200 + i * 36, -191 + i * 36, "#1a1622", "#6a6874")); } for (const y of [-300, -150]) box(x, -206, y, 412, 10, "#3a3844"); return;
    // things in the hand or on the ground
    case "scroll": case "book": case "seal": x.save(); x.translate(0, -20); x.rotate(-0.1); glow(x, 0, -8, 120, 0.35); if (name === "book") { for (const q of [-1, 1]) shape(x, [[0, 6], [q * 30, -6], [q * 62, 0], [q * 62, -28], [q * 30, -36], [0, -24]], tones("#f4e6c4", l)[q > 0 ? 0 : 1]); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) line(x, [[q * 10, -16 + i * 6 - 4], [q * 32, -26 + i * 6], [q * 54, -20 + i * 6]], alpha("#7a5238", 0.6), 1.8); } else { const c = tones("#f0dcb0", l); box(x, -52, -30, 104, 40, vertical(x, -30, 10, c[0], c[1])); for (let i = 0; i < 5; i++) box(x, -42, -23 + i * 6.4, 84 - (i % 3) * 14, 2, alpha("#6a4430", 0.7)); for (const q of [-56, 50]) { box(x, q, -40, 8, 60, wood[1], 3); oval(x, q + 4, -42, 6, 6, g[0]); } if (name === "seal") for (let i = 0; i < 7; i++) oval(x, -42 + i * 14, 12, 8, 8, tones("#b0242c", l)[0]); } x.restore(); return;
    case "tablets": glow(x, 0, -50, 150, 0.45, "#ffe6a8"); for (const q of [-30, 30]) { arch(x, q, 0, 52, 92, across(x, q - 26, q + 26, stone[2], stone[1], stone[0])); for (let i = 0; i < 5; i++) box(x, q - 16, -66 + i * 12, 32 - (i % 2) * 8, 3, alpha("#2a1c24", 0.6)); } return;
    case "sword": case "spear": x.save(); x.translate(0, -12); x.rotate(1.35); if (name === "sword") { poly(x, [[-6, -8], [6, -8], [4, -96], [0, -110], [-4, -96]], across(x, -6, 6, "#7a86a0", "#ffffff")); box(x, -20, -10, 40, 7, g[0], 3); box(x, -4, -4, 8, 26, wood[1], 2); } else { line(x, [[0, 80], [0, -90]], wood[0], 6); poly(x, [[-9, -88], [0, -124], [9, -88]], "#dfe6f2"); } x.restore(); glow(x, 40, -16, 60, 0.3, "#eaf2ff"); return;
    case "shield": { oval(x, 0, -46, 42, 46, across(x, -42, 42, g[2], g[1], g[0])); oval(x, 0, -46, 32, 36, tones("#a03034", l)[1]); oval(x, 0, -46, 11, 12, g[0]); x.strokeStyle = rimOf(l); x.lineWidth = 3; x.beginPath(); x.ellipse(0, -46, 41, 45, 0, -1.4, 0.9); x.stroke(); return; }
    case "sling": line(x, [[-34, -4], [-8, -14], [6, -4], [22, -16], [44, -6]], tones("#b08a5a", l)[0], 4); for (let i = 0; i < 5; i++) oval(x, -20 + i * 13, 6, 6, 5, stone[i % 2]); return;
    case "harp": at(x, 0, -44, 1.2, () => { line(x, [[-16, 38], [-26, -18], [-12, -48]], g[1], 8); line(x, [[-12, -48], [12, -36], [38, -48]], g[0], 7); line(x, [[-16, 38], [18, 8], [38, -48]], g[1], 7); for (let i = 0; i < 7; i++) line(x, [[-13 + i * 7, 30 - i * 9], [-10 + i * 7, -40]], "rgba(255,240,200,.75)", 1.4); }); return;
    case "trumpet": x.save(); x.translate(0, -26); x.rotate(-0.24); line(x, [[-66, 6], [0, 0], [40, -4]], g[0], 7); poly(x, [[36, -8], [74, -26], [74, 18], [36, 1]], across(x, 36, 74, g[1], g[0])); oval(x, 74, -4, 6, 22, g[2]); x.restore(); for (let i = 0; i < 3; i++) { const q = (t * 0.6 + i / 3) % 1; x.strokeStyle = `rgba(255,232,170,${0.5 * (1 - q)})`; x.lineWidth = 3; x.beginPath(); x.arc(70, -44, 20 + q * 60, -0.9, 0.35); x.stroke(); } return;
    case "cup": glow(x, 0, -36, 90, 0.4); shape(x, [[-23, -62], [-20, -38], [0, -27], [20, -38], [23, -62]], across(x, -23, 23, g[2], g[1], g[0])); box(x, -4, -32, 8, 24, g[1]); oval(x, 0, -6, 19, 6, g[0]); oval(x, 0, -62, 23, 6, "#6a1428"); return;
    case "bread": case "basket": if (name === "basket") { const c = tones("#b08444", l); shape(x, [[-44, -34], [44, -34], [34, 2], [-34, 2]], across(x, -44, 44, c[2], c[1], c[0])); for (let i = 0; i < 3; i++) line(x, [[-40 + i * 3, -26 + i * 10], [0, -23 + i * 10], [40 - i * 3, -26 + i * 10]], alpha(c[2], 0.6), 2.4); } for (let i = 0; i < 5; i++) { const a = -34 + i * 17, b = name === "basket" ? -38 : -9; const c = tones("#d0904c", l); oval(x, a, b - (i % 2) * 9, 21, 12, c[1]); line(x, [[a - 13, b - (i % 2) * 9 - 6], [a, b - (i % 2) * 9 - 10], [a + 13, b - (i % 2) * 9 - 6]], rimOf(l, 0.6), 2.4); } return;
    case "jar": return jar(x, 0, 1, l, seed % 2 ? "#b0683e" : "#a87c54"); case "jars": for (let i = 0; i < 6; i++) jar(x, -110 + i * 44, 0.9 + (i % 2) * 0.18, l, i % 2 ? "#b0683e" : "#a87c54"); return;
    case "bowl": { const c = tones("#c08a4c", l); shape(x, [[-36, -30], [-25, -5], [0, 1], [25, -5], [36, -30]], across(x, -36, 36, c[2], c[1], c[0])); oval(x, 0, -30, 36, 9, c[0]); oval(x, 0, -30, 29, 6, "#5a1c28"); return; }
    case "sacks": for (const a of [-46, 0, 46]) held(x, a, 0, l); return;
    case "coat": { const c = ["#d8404a", "#e8b040", "#3a7ac0", "#4aa060", "#8a4aa8", "#e88040"]; x.save(); x.translate(0, -8); for (let i = 0; i < 6; i++) shape(x, [[-52 + i * 16, 0], [-44 + i * 13, -44], [-34 + i * 13, -48], [-38 + i * 18, 0]], tones(c[i], l)[1]); line(x, [[-46, -42], [0, -52], [38, -44]], rimOf(l), 3); x.restore(); return; }
    case "crown": glow(x, 0, -34, 120, 0.5); poly(x, [[-36, -4], [-44, -46], [-21, -25], [0, -60], [21, -25], [44, -46], [36, -4]], across(x, -44, 44, g[1], g[0], "#fff0b8")); box(x, -37, -10, 74, 11, g[1], 3); for (let i = -2; i <= 2; i++) oval(x, i * 14, -5, 3.6, 3.6, ["#d8304a", "#3a8ad8", "#3ab070"][(i + 2) % 3]); return;
    case "staff": x.save(); x.rotate(0.08); line(x, [[0, 2], [0, -186]], wood[1], 8); line(x, [[3, 0], [3, -184]], rimOf(l, 0.5), 2); line(x, [[0, -186], [8, -208], [25, -202], [22, -186]], wood[1], 8); x.restore(); return;
    case "net": { x.strokeStyle = rimOf(l, 0.5); x.lineWidth = 1.8; x.beginPath(); for (let i = -6; i <= 6; i++) { x.moveTo(i * 13, 0); x.quadraticCurveTo(i * 9, -30, i * 5, -44); x.moveTo(-78 + Math.abs(i) * 5, -6 - (i + 6) * 3.2); x.lineTo(78 - Math.abs(i) * 5, -6 - (i + 6) * 3.2); } x.stroke(); return; }
    case "lamp": { const c = tones("#b0703c", l); shape(x, [[-30, -10], [-20, -25], [8, -25], [34, -20], [30, -12], [12, -3], [-18, -2]], across(x, -30, 34, c[2], c[1], c[0])); flame(x, 33, -18, 1.15, t); glow(x, 30, -36, 170, 0.3, "#ffc46e"); return; }
    case "fire": logs(x, l); return fire(x, t);
    case "gifts": for (const [a, k] of [[-52, 0], [0, 1], [52, 2]]) { glow(x, a, -28, 74, 0.4); box(x, a - 21, -38, 42, 39, across(x, a - 21, a + 21, g[2], g[1], g[0]), 4); shape(x, [[a - 23, -38], [a, -60], [a + 23, -38]], g[0]); oval(x, a, -58, 4.5, 4.5, "#fff0b8"); oval(x, a, -20, 6, 6, ["#d8304a", "#3a8ad8", "#3ab070"][k]); } return;
    case "coins": case "money": return pile(x, l, t, seed);
    case "chains": for (let i = 0; i < 11; i++) { x.strokeStyle = i % 2 ? "#8a8e9c" : "#5c606e"; x.lineWidth = 5; x.beginPath(); x.ellipse(-70 + i * 14, -8 + Math.sin(i * 0.8) * 8, 10, 6, i % 2 ? 0.7 : -0.5, 0, TAU); x.stroke(); } return;
    case "rope": x.strokeStyle = tones("#c8a468", l)[1]; x.lineWidth = 8; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(0, -4 - i * 7, 38 - i * 2, 12, 0, 0, TAU); x.stroke(); } return;
    case "anchor": x.save(); x.translate(0, -4); x.rotate(0.3); x.strokeStyle = "#6c7282"; x.lineWidth = 10; x.beginPath(); x.moveTo(0, -96); x.lineTo(0, 0); x.moveTo(-28, -76); x.lineTo(28, -76); x.stroke(); x.beginPath(); x.arc(0, -38, 38, 0.2, Math.PI - 0.2); x.stroke(); x.beginPath(); x.arc(0, -106, 11, 0, TAU); x.stroke(); x.restore(); return;
    case "pillar": sprites.put(x, "pillar", -60, -350, 120, 360, (c) => { box(c, -34, -310, 68, 300, across(c, -34, 34, stone[2], stone[1], stone[0])); for (let i = 1; i < 5; i++) box(c, -34 + i * 13.6, -306, 3, 292, alpha(stone[2], 0.5)); box(c, -46, -334, 92, 26, stone[0], 4); box(c, -46, -18, 92, 20, stone[0], 4); }); return;
    // the sky
    case "rainbow": ["#e84a4a", "#f09040", "#f0d850", "#58b868", "#4a90e0", "#7a5ac8"].forEach((c, i) => { x.strokeStyle = alpha(c, 0.5); x.lineWidth = 15; x.beginPath(); x.arc(0, 0, 560 - i * 14, Math.PI, 0); x.stroke(); }); glow(x, 0, -300, 640, 0.18, "#ffffff"); return;
    case "bigstar": beam(x, 0, 0, 760, 190, 0.7); return greatStar(x, 0, 0, t);
    case "moon": return moon(x, 0, 0, 44); case "sun": return sun(x, 0, 0, 56, t);
    case "cloud": for (let i = 0; i < 13; i++) glow(x, (i - 6) * 26 + Math.sin(t * 0.2 + i) * 6, Math.sin(i * 2.1) * 20, 86, 0.42, l.time === "night" ? "#8a94d0" : "#fff4e4", 0.8, false); glow(x, 0, 0, 220, 0.3); return;
    case "cloudpillar": case "firepillar": { const f = name === "firepillar"; for (let i = 0; i < 26; i++) { const k = i / 26, q = Math.sin(t * (f ? 2.4 : 0.8) + i * 0.9) * (16 + 20 * k); glow(x, q, -k * 860, 86 + 58 * k, f ? 0.4 : 0.4, f ? ["#ff7a30", "#ffb040", "#ffe08a"][i % 3] : "#fff6e6", 0.8, f); } glow(x, 0, -260, 420, f ? 0.6 : 0.12, f ? "#ff9c4a" : "#ffe6b0"); return; }
    case "seawall": return seawall(p);
    default: return thing(p, name, into);
  }
}
const held = (x: Ctx, a: number, b: number, l: Light) => { const c = tones("#b8925c", l); shape(x, [[a - 25, b], [a - 29, b - 30], [a - 9, b - 55], [a + 9, b - 55], [a + 29, b - 30], [a + 25, b]], across(x, a - 29, a + 29, c[2], c[1], c[0])); line(x, [[a - 11, b - 48], [a, b - 45], [a + 11, b - 48]], tones("#6a4a30", l)[1], 4); shape(x, [[a - 9, b - 50], [a - 13, b - 64], [a, b - 60], [a + 13, b - 64], [a + 9, b - 50]], c[0]); };

/** The walls of water at the Red Sea, rising on both sides with the way through between them. */
function seawall({ x, t, l }: PropArgs) {
  const top = tones("#5ab4d0", l)[0], mid = tones("#2a7aa8", l)[1], low = tones("#0e3058", l)[2];
  for (const q of [-1, 1]) {
    x.save(); x.scale(q, 1);
    const crest: P[] = Array.from({ length: 12 }, (_, i) => [262 + i * 90, -430 - i * 26 + Math.sin(t * 1.6 + i * 1.3) * 16] as P);
    x.beginPath(); x.moveTo(186, 40); x.bezierCurveTo(240, -120, 196, -330, crest[0][0], crest[0][1]); for (const c of crest) x.lineTo(c[0], c[1]); x.lineTo(1310, 40); x.closePath(); x.fillStyle = vertical(x, -640, 40, top, mid, low); x.fill();
    x.save(); x.clip(); for (let i = 0; i < 26; i++) { const a = 186 + i * 42, o = ((t * 60 + i * 61) % 240) - 120; line(x, [[a + 20, -700], [a - 14 + Math.sin(t + i) * 9, -330 + o * 0.3], [a + 8, 40]], alpha(i % 3 ? "#bfe8f4" : l.rim, 0.13 + 0.06 * (i % 4)), 3 + (i % 3) * 2); } x.restore();
    line(x, [[186, 40], [218, -140], [218, -330], ...crest], "rgba(240,252,255,.75)", 7); for (let i = 0; i < 20; i++) { const k = (t * 0.7 + i * 0.37) % 1; glow(x, 300 + ((i * 97) % 900), -440 - ((i * 97) % 900) * 0.28 - Math.sin(k * Math.PI) * 60, 20, 0.6 * (1 - k), "#e8f8ff"); }
    x.restore();
  }
}
export { boat, manger };
