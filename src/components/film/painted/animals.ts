import type { AnyProp, PropName } from "@/components/story/cartoon/vocab";
import { TAU, across, alpha, at, blend, box, glow, line, oval, poly, shape, vertical, type Ctx, type P } from "./brush";
import { tones, type Light } from "./light";

/** Animals, facing right with their feet at (0, 0). `moving` ones walk. */
const COAT: Partial<Record<PropName, string>> = { cow: "#a86a44", ox: "#7a4a34", calf: "#c08a5a", donkey: "#8a7468", horse: "#8a4e30", camel: "#c08e58", lion: "#cf9440", bear: "#5a3c2c", goat: "#a08468", pig: "#d8a090", sheep: "#efe4d6", lamb: "#fbf4ea", ram: "#e0d0b8" };

export function leg(x: Ctx, hx: number, hy: number, phase: number, on: boolean, c: string, w: number) {
  const a = phase, sw = on ? Math.sin(a) * 0.32 : 0, lift = on ? Math.max(0, Math.cos(a)) * 0.6 : 0, u = -hy * 0.47, v = -hy * 0.53;
  const kx = hx + Math.sin(sw + lift * 0.5) * u, ky = hy + Math.cos(sw + lift * 0.5) * u, fx = kx + Math.sin(sw - lift) * v, fy = ky + Math.cos(sw - lift) * v;
  x.fillStyle = c; x.beginPath(); x.moveTo(hx - w, hy - w); x.quadraticCurveTo(hx - w * 0.7, hy + u * 0.5, kx - w * 0.45, ky); x.lineTo(fx - w * 0.36, fy); x.lineTo(fx + w * 0.36, fy); x.lineTo(kx + w * 0.45, ky); x.quadraticCurveTo(hx + w * 0.8, hy + u * 0.5, hx + w, hy - w); x.fill();
  oval(x, fx + w * 0.16, fy - 1, w * 0.66, w * 0.34, blend(c, "#0c0610", 0.5));
}

export function camel(x: Ctx, t: number, l: Light, moving: boolean, rider?: () => void, cloth = "#8a2a4a") {
  const c = tones(COAT.camel!, l), ph = t * 3.4, n = moving ? Math.sin(ph * 2) * 4 : Math.sin(t) * 2, body = vertical(x, -290, -110, c[0], c[1], c[2]), gold = tones("#e0ac50", l)[0], rim = alpha(l.rim, 0.75);
  leg(x, -82, -134, ph + 0.55, moving, c[2], 17); leg(x, 92, -134, ph, moving, c[2], 17);
  line(x, [[-116, -172], [-133, -150], [-134, -118]], c[1], 6); oval(x, -134, -112, 5, 12, c[2]);
  shape(x, [[-120, -150], [-116, -184], [-88, -206], [-52, -216], [-28, -244], [-4, -258], [22, -240], [48, -212], [84, -196], [118, -184], [146, -192], [163, -224], [170 + n, -262], [172 + n, -290], [181 + n, -300], [196 + n, -296], [214 + n, -284], [232 + n, -272], [234 + n, -260], [222 + n, -255], [202 + n, -258], [194 + n, -250], [190, -222], [184, -182], [164, -150], [128, -126], [80, -116], [20, -106], [-40, -114], [-90, -122]], body);
  poly(x, [[170 + n, -292], [166 + n, -312], [181 + n, -299]], c[1]); oval(x, 200 + n, -282, 2.6, 2.6, "#1c0f1e");
  leg(x, -94, -134, ph + Math.PI + 0.55, moving, c[1], 18); leg(x, 80, -134, ph + Math.PI, moving, c[1], 18);
  line(x, [[-112, -186], [-88, -205], [-52, -215]], rim, 2.5); line(x, [[86, -195], [118, -183], [146, -191], [163, -223], [170 + n, -261], [172 + n, -289], [181 + n, -299], [196 + n, -295], [214 + n, -283], [231 + n, -272]], rim, 3);
  const k = tones(cloth, l);
  shape(x, [[-62, -210], [-34, -236], [-4, -250], [28, -236], [56, -206], [52, -136], [0, -124], [-60, -138]], across(x, -62, 56, k[2], k[1], k[0]));
  for (const y of [-150, -160]) line(x, [[-60, y], [-4, y + 9], [53, y + 3]], gold, 3.4);
  for (let i = 0; i < 7; i++) { x.save(); x.translate(-49 + i * 16, -178 + Math.sin((i / 6) * Math.PI) * 5); x.rotate(Math.PI / 4); box(x, -3.5, -3.5, 7, 7, gold); x.restore(); }
  for (let i = 0; i < 9; i++) line(x, [[-58 + i * 13.4, -138 + Math.sin((i / 8) * Math.PI) * 10], [-59 + i * 13.4 + Math.sin(ph + i) * 2, -124 + Math.sin((i / 8) * Math.PI) * 10]], gold, 2.4);
  line(x, [[222 + n, -262], [170, -226], [62, -262]], gold, 2);
  if (rider) { x.save(); x.translate(moving ? Math.sin(ph * 2 + 0.6) * 2.5 : 0, moving ? -Math.abs(Math.sin(ph)) * 2 : 0); rider(); x.restore(); }
}

/** Horse, donkey, ox and the like. */
function beast(x: Ctx, name: PropName, t: number, l: Light, moving: boolean, coat?: string, rider?: () => void) {
  const c = tones(coat ?? COAT[name]!, l), rim = alpha(l.rim, 0.75), horse = name === "horse", donkey = name === "donkey", ox = !horse && !donkey, h = horse ? 100 : donkey ? 80 : 82;
  const ph = t * (horse ? 6 : 4), n = Math.sin(t * (moving ? 8 : 1)) * (moving ? 3 : 2), body = vertical(x, -h - 70, -h + 30, c[0], c[1], c[2]);
  x.save(); if (moving) x.translate(0, -Math.abs(Math.sin(ph)) * 2.5);
  leg(x, -58, -h + 14, ph + 0.5, moving, c[2], 14); leg(x, 54, -h + 14, ph, moving, c[2], 14);
  const tail = Math.sin(t * 1.7) * 9; line(x, [[-80, -h - 32], [-98 + tail * 0.3, -h - 4], [-94 + tail, -h + 34]], horse ? tones("#2c1812", l)[1] : c[1], horse ? 11 : 5); if (!horse) oval(x, -94 + tail, -h + 38, 5, 10, c[2]);
  shape(x, [[-86, -h - 4], [-82, -h - 40], [-56, -h - 50], [0, -h - 42], [46, -h - 48], [66, -h - 38], [76, -h - 6], [60, -h + 22], [10, -h + 30], [-50, -h + 24], [-78, -h + 18]], body);
  if (ox) {
    shape(x, [[46, -h - 44], [74, -h - 60 + n], [100, -h - 58 + n], [128, -h - 30 + n], [130, -h - 14 + n], [112, -h - 10 + n], [96, -h - 18 + n], [82, -h + 14], [56, -h + 10]], body);
    if (name !== "calf") line(x, [[90, -h - 60 + n], [96, -h - 84 + n], [116, -h - 88 + n]], tones("#f0e2c4", l)[0], 6); shape(x, [[80, -h - 56 + n], [58, -h - 62 + n], [66, -h - 48 + n]], c[1]);
    oval(x, 106, -h - 40 + n, 2.6, 3, "#1c0f1e"); oval(x, 125, -h - 18 + n, 5, 6, tones("#e0b8a0", l)[1]);
  } else {
    shape(x, [[36, -h - 40], [66, -h - 78 + n], [84, -h - 104 + n], [98, -h - 104 + n], [118, -h - 82 + n], [138, -h - 62 + n], [134, -h - 50 + n], [118, -h - 52 + n], [102, -h - 62 + n], [92, -h - 40], [78, -h + 6], [50, -h + 8]], body);
    const e = donkey ? 32 : 16; poly(x, [[84, -h - 100 + n], [76, -h - 102 - e + n], [90, -h - 106 + n]], c[1]); poly(x, [[92, -h - 102 + n], [94, -h - 106 - e + n], [100, -h - 100 + n]], c[0]);
    shape(x, [[36, -h - 42], [60, -h - 80 + n], [86, -h - 108 + n], [82, -h - 90 + n], [70, -h - 62 + n], [52, -h - 38]], tones(horse ? "#2c1812" : "#5a4a44", l)[1]);
    oval(x, 108, -h - 82 + n, 2.6, 3, "#1c0f1e"); if (donkey) oval(x, 132, -h - 56 + n, 7, 7, tones("#d8c8b8", l)[1]);
    line(x, [[128, -h - 66 + n], [114, -h - 58 + n], [96, -h - 98 + n]], tones("#6a3020", l)[1], 3);
  }
  leg(x, -66, -h + 14, ph + Math.PI + 0.5, moving, c[1], 15); leg(x, 46, -h + 14, ph + Math.PI, moving, c[1], 15);
  line(x, [[-82, -h - 38], [-56, -h - 49], [0, -h - 41], [44, -h - 47]], rim, 2.6);
  line(x, ox ? [[74, -h - 60 + n], [100, -h - 58 + n], [128, -h - 30 + n]] : [[84, -h - 104 + n], [98, -h - 104 + n], [118, -h - 82 + n], [138, -h - 62 + n]], rim, 2.6);
  if (rider) { const k = tones("#a04a3a", l); shape(x, [[-40, -h - 44], [0, -h - 48], [34, -h - 44], [30, -h + 6], [-4, -h + 12], [-38, -h + 6]], k[1]); line(x, [[-38, -h], [-4, -h + 5], [30, -h]], tones("#e0ac50", l)[0], 3); rider(); }
  x.restore();
}

export function donkey(x: Ctx, t: number, l: Light, moving: boolean, rider?: () => void) { beast(x, "donkey", t, l, moving, undefined, rider); }

function sheep(x: Ctx, name: PropName, t: number, l: Light, moving: boolean, coat?: string) {
  const c = tones(coat ?? COAT[name]!, l), d = tones(name === "goat" ? "#6a5444" : name === "lamb" ? "#d8b8a0" : "#4a3638", l), k = name === "lamb" ? 0.72 : 1.05, nod = Math.max(0, Math.sin(t * 0.8)) * (moving ? 2 : 8);
  x.save(); x.scale(k, k);
  for (const [a, o] of [[-26, 0], [-14, 3], [16, 3.4], [27, 0.4]]) { const s = moving ? Math.sin(t * 7 + o) * 6 : 0; line(x, [[a, -26], [a + s, 0]], d[1], 6.5); }
  if (name === "goat") { shape(x, [[-42, -30], [-38, -58], [0, -62], [36, -60], [44, -34], [20, -22], [-26, -22]], across(x, -42, 44, c[2], c[1], c[0])); line(x, [[-40, -54], [-50, -64]], c[1], 6); }
  else { x.fillStyle = vertical(x, -76, -14, c[0], c[1], c[2]); for (const [a, b, r] of [[-30, -40, 15], [-18, -52, 16], [0, -56, 17], [18, -52, 16], [30, -42, 15], [22, -30, 15], [4, -27, 15], [-16, -28, 15], [0, -41, 22]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } line(x, [[-40, -52], [-18, -68], [0, -73], [20, -68], [34, -56]], alpha(l.rim, 0.55), 2.4); x.strokeStyle = alpha(c[2], 0.4); x.lineWidth = 2; for (const [a, b] of [[-18, -42], [4, -46], [20, -38], [-4, -30]]) { x.beginPath(); x.arc(a, b, 7, 0.4, 3.4); x.stroke(); } }
  x.save(); x.translate(38, -52 + nod); x.rotate(nod * 0.02); oval(x, 9, 2, 10, 15, d[1], -0.75); oval(x, -3, -4, 9, 4, d[2], 0.5); if (name !== "goat") oval(x, 0, -10, 8, 7, c[0]); oval(x, 11, -2, 1.8, 2, "#120810"); line(x, [[4, -10], [16, 2], [19, 9]], alpha(l.rim, 0.5), 1.8);
  if (name === "ram" || name === "goat") { x.strokeStyle = tones("#c8a878", l)[0]; x.lineWidth = 5; x.beginPath(); if (name === "ram") x.arc(-4, -6, 9, -1.4, 3.4); else { x.moveTo(0, -10); x.quadraticCurveTo(-6, -30, -18, -32); } x.stroke(); if (name === "goat") line(x, [[14, 12], [15, 24]], d[1], 4); }
  x.restore(); x.restore();
}

function cat(x: Ctx, name: PropName, t: number, l: Light, moving: boolean) {
  const lion = name === "lion", c = tones(COAT[name]!, l), m = tones(lion ? "#7a3f1c" : "#4a3024", l), ph = t * 3.6, n = Math.sin(t * 1.2) * 3, body = vertical(x, -120, -20, c[0], c[1], c[2]);
  leg(x, -56, -62, ph + 0.5, moving, c[2], 15); leg(x, 50, -62, ph, moving, c[2], 15);
  if (lion) { const q = Math.sin(t * 1.6) * 12; line(x, [[-78, -84], [-112, -70 + q * 0.3], [-126, -102 + q]], c[1], 6); oval(x, -127, -106 + q, 9, 12, m[1]); }
  shape(x, [[-84, -62], [-80, -98], [-40, -110], [20, -106], [64, -116], [78, -82], [62, -46], [0, -42], [-62, -40]], body);
  if (lion) { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; oval(x, 78 + Math.cos(a) * 27, -112 + n + Math.sin(a) * 29, 19, 10, i % 2 ? m[1] : m[0], a + Math.sin(t * 1.4 + i) * 0.06); } }
  oval(x, 84, -110 + n, 25, 23, c[1]); oval(x, 104, -102 + n, 14, 11, c[0]); oval(x, 115, -106 + n, 4.6, 3.6, "#1c0f1e"); oval(x, 92, -116 + n, 2.8, 3, "#1c0f1e"); oval(x, 72, -131 + n, 8, 8, c[1]); line(x, [[114, -102 + n], [106, -95 + n], [98, -96 + n]], "#2a1410", 1.8);
  leg(x, -64, -62, ph + Math.PI + 0.5, moving, c[1], 16); leg(x, 42, -62, ph + Math.PI, moving, c[1], 16);
  line(x, [[-78, -96], [-40, -109], [20, -105], [50, -112]], alpha(l.rim, 0.7), 2.6);
}

export function fish(x: Ctx, t: number, l: Light, big = false) {
  const c = tones(big ? "#3a5a80" : "#9ab4c4", l), f = Math.sin(t * (big ? 1.6 : 7)) * (big ? 12 : 6);
  if (big) {
    shape(x, [[-220, 10], [-190, -60], [-90, -128], [40, -140], [150, -104], [206, -40], [180, 20], [40, 48], [-120, 44]], vertical(x, -140, 48, c[0], c[1], c[2]));
    shape(x, [[-200, -10], [-262, -44 + f], [-300, -96 + f], [-292, -26 + f], [-306, 34 + f], [-250, 14 + f]], c[1]); shape(x, [[-20, 10], [20, 50 + f], [-40, 66 + f], [-60, 16]], c[2]);
    shape(x, [[196, -10], [120, 8], [30, 26], [60, 42], [170, 26]], tones("#d8e0e4", l)[1]); line(x, [[204, -36], [150, -16], [96, -10]], alpha("#0c1424", 0.7), 4); oval(x, 128, -58, 8, 8, "#f4f0e0"); oval(x, 130, -58, 4, 5, "#0c1020"); line(x, [[-190, -60], [-90, -127], [40, -139], [150, -103]], alpha(l.rim, 0.7), 4);
    for (let i = 0; i < 9; i++) { const q = (t * 0.8 + i / 9) % 1; oval(x, 40 + (i - 4) * 9 * q, -146 - q * 80 + q * q * 60, 5, 5, `rgba(230,244,255,${0.7 * (1 - q)})`); }
    return;
  }
  x.save(); x.translate(0, -12); shape(x, [[-20, 0], [-4, -11], [18, -7], [28, 0], [18, 7], [-4, 10]], vertical(x, -11, 10, c[0], c[1], c[2])); poly(x, [[-16, 0], [-34, -11 + f], [-30, 0], [-34, 11 + f]], c[1]); oval(x, 19, -2, 2, 2, "#101020"); line(x, [[-14, -4], [-2, -10], [18, -6]], alpha(l.rim, 0.8), 1.6); x.restore();
}

export function bird(x: Ctx, a: number, b: number, s: number, t: number, body: string, tip = body, rate = 9) {
  const f = Math.sin(t * rate), g = f * 0.9;
  x.save(); x.translate(a, b + f * -2 * s); x.scale(s, s);
  shape(x, [[2, -2], [-6, -18 - g * 16], [-26, -30 - g * 30], [-20, -14 - g * 14], [-12, 0]], tip); shape(x, [[-26, 4], [-10, -5], [14, -6], [24, -2], [14, 5], [-8, 7]], body); shape(x, [[-20, 1], [-40, -5], [-38, 8]], body); shape(x, [[8, -2], [6, -22 - g * 18], [-10, -38 - g * 30], [-10, -16 - g * 14], [-6, 0]], body);
  poly(x, [[23, -4], [31, -1], [23, 1]], "#d89a40"); oval(x, 18, -3, 1.4, 1.4, "#201018"); x.restore();
}

function snake(x: Ctx, t: number, l: Light) {
  const c = tones("#5a8a3a", l), p: P[] = Array.from({ length: 15 }, (_, i) => [-62 + i * 7.6, -7 + Math.sin(i * 0.9 - t * 2.2) * 6 * (1 - i / 22)] as P); p.push([54, -24], [56, -44 + Math.sin(t) * 3], [70, -52 + Math.sin(t) * 3]);
  line(x, p, c[2], 15); line(x, p.map(([a, b]) => [a, b - 2] as P), c[1], 10); line(x, p.map(([a, b]) => [a, b - 5] as P), alpha(l.rim, 0.55), 2);
  oval(x, 74, -53 + Math.sin(t) * 3, 12, 8, c[1]); oval(x, 77, -56 + Math.sin(t) * 3, 1.8, 2, "#ffe070"); if (Math.sin(t * 3) > 0.2) line(x, [[85, -52 + Math.sin(t) * 3], [96, -54 + Math.sin(t) * 3]], "#d8304a", 1.8);
}

/** Paint an animal by name. False when it is not one. */
export function animal(x: Ctx, name: AnyProp, t: number, l: Light, moving: boolean, coat?: string): boolean {
  switch (name) {
    case "sheep": case "lamb": case "ram": case "goat": sheep(x, name, t, l, moving, coat); return true;
    case "cow": case "ox": case "horse": case "donkey": beast(x, name, t, l, moving, coat); return true;
    case "calf": at(x, 0, 0, 0.72, () => beast(x, name, t, l, moving, coat)); return true;
    case "camel": camel(x, t, l, moving); return true;
    case "lion": case "bear": cat(x, name, t, l, moving); return true;
    case "pig": { const c = tones(COAT.pig!, l); for (const a of [-24, -10, 16, 28]) box(x, a, -18, 7, 18, c[2]); shape(x, [[-40, -28], [-24, -50], [14, -50], [36, -38], [38, -20], [8, -11], [-30, -13]], vertical(x, -50, -10, c[0], c[1], c[2])); oval(x, 42, -32, 8, 8, c[0]); poly(x, [[22, -46], [32, -58], [35, -42]], c[1]); oval(x, 31, -36, 1.8, 2, "#201018"); line(x, [[-38, -34], [-48, -40], [-44, -48]], c[1], 3); return true; }
    case "snake": snake(x, t, l); return true;
    case "fish": fish(x, t, l); return true;
    case "bigfish": x.save(); x.translate(0, Math.sin(t * 0.8) * 8); fish(x, t, l, true); x.restore(); return true;
    case "frogs": for (let i = 0; i < 9; i++) { const j = Math.pow(Math.max(0, Math.sin(t * 2.2 + i * 1.9)), 3) * 24, c = tones("#6a9a3a", l), a = -150 + i * 38; oval(x, a, -8 - j + (i % 3) * 7, 13, 9, c[1]); oval(x, a + 8, -17 - j + (i % 3) * 7, 5, 5, c[0]); oval(x, a + 9, -18 - j + (i % 3) * 7, 2, 2, "#120810"); line(x, [[a - 8, -3 - j + (i % 3) * 7], [a - 16, (i % 3) * 7 - j * 0.6]], c[2], 4); } return true;
    case "locusts": for (let i = 0; i < 46; i++) { const a = ((i * 173 + t * (50 + (i % 5) * 16)) % 1500) - 750, b = -60 - ((i * 97) % 480) + Math.sin(t * 3 + i) * 12, f = Math.sin(t * 40 + i) * 5; line(x, [[a - 9, b + 2], [a + 8, b]], tones("#8a7a34", l)[1], 4.5); line(x, [[a, b], [a - 9, b - 8 - f]], alpha(l.rim, 0.55), 2.5); } return true;
    case "birds": for (let i = 0; i < 7; i++) { const a = ((i * 210 + t * 26) % 1500) - 750; bird(x, a, -470 - ((i * 83) % 190) + Math.sin(t * 0.7 + i) * 14, 0.62 + (i % 3) * 0.12, t + i, l.time === "day" ? "#fffaf0" : blend("#f0e6e0", l.shade, l.dim), blend("#c8c4d0", l.shade, l.dim)); } return true;
    case "dove": bird(x, 40 + Math.sin(t * 0.5) * 60, -300 + Math.sin(t * 0.9) * 22, 1.15, t, "#ffffff", "#e4ecf8", 7); return true;
    case "raven": bird(x, 60 + Math.sin(t * 0.5) * 70, -320 + Math.sin(t * 0.9) * 20, 1.15, t, "#1c1826", "#2e2a3c", 6); return true;
    case "eagle": bird(x, Math.sin(t * 0.25) * 170, -460 + Math.sin(t * 0.5) * 30, 2.3, t, "#5a3a26", "#7a5434", 1.8); return true;
    case "dovelight": glow(x, 0, -460, 300, 0.6, "#ffe6a4", 1, l.time !== "day"); glow(x, 0, -460, 120, 0.5, "#fff4d0", 1, l.time !== "day"); bird(x, 0, -460 + Math.sin(t) * 12, 1.7, t, "#ffffff", "#f4f0ff", 4); return true;
  }
  return false;
}
