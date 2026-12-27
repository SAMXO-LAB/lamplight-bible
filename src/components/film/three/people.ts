import { BufferAttribute, CanvasTexture, Group, Mesh, MeshStandardMaterial, Object3D, SRGBColorSpace, Vector3, type BufferGeometry } from "three";
import type { Pose, Role } from "@/components/story/cartoon/vocab";
import { random } from "../painted/brush";
import { BRONZE, CLOTH, GOLD, SKIN, Shape, tint, type Stuff, type Turn, type V3 } from "./shape";
import { build } from "./studio";

/**
 * The people of the 3D films. Their faces, hands, hair and robes are shaped ahead of time by scripts/film3d/bake.py
 * and come from public/film3d/people-1.bin; here they are dressed, coloured, put together at the joints and brought to life.
 * People stand at the origin, look along +z, and a grown-up is 1.78 m tall.
 */

// ── the shapes ──
interface Part { pos: Float32Array; index: Uint16Array; slot: Uint8Array; morphs: Record<string, Float32Array> }
type Slot = "robe" | "trim" | "gold" | "sash" | "shawl" | "hem" | "skin" | "hair" | "lip" | "inside" | "lash";
const SLOTS: Slot[] = ["robe", "trim", "gold", "sash", "shawl", "hem", "skin", "hair", "lip", "inside", "lash"];
let parts: Map<string, Part> | null = null, coming: Promise<void> | null = null;

/** Its number goes up when the shapes change, because browsers keep it for good. It is packed (gzip); servers do not do that for such files. */
export const FILE = "/film3d/people-1.bin";
async function unpack(r: Response) {
  if (!r.ok) throw new Error(`people ${r.status}`);
  const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  return h[0] === 0x1f && h[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : b;
}
/** Fetches the shapes, once. */
export function loadPeople(): Promise<void> {
  return (coming ??= fetch(FILE).then(unpack).then((b) => {
    const n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { parts: Record<string, { n: number; t: number; s: number; at: number; m?: Record<string, { s: number; at: number }> }> }, base = 4 + n;
    const vec = (at: number, count: number, s: number) => { const q = new Int16Array(b, base + at, count * 3), out = new Float32Array(count * 3); for (let i = 0; i < out.length; i++) out[i] = q[i] * s; return out; };
    parts = new Map(Object.entries(head.parts).map(([k, e]) => [k, {
      pos: vec(e.at, e.n, e.s), index: new Uint16Array(b, base + e.at + e.n * 6, e.t * 3), slot: new Uint8Array(b, base + e.at + e.n * 6 + e.t * 6, e.n),
      morphs: Object.fromEntries(Object.entries(e.m ?? {}).map(([q, m]) => [q, vec(m.at, e.n, m.s)])),
    }]));
  }).catch((e) => { coming = null; throw e; }));
}
export const peopleReady = () => !!parts;
const part = (name: string) => { const p = parts?.get(name); if (!p) throw new Error(`no part ${name}`); return p; };

// ── how somebody looks ──
type Cover = "veil" | "cloth" | "turban" | "crown" | "tiara" | "hair" | "nemes" | "helmet" | "mitre" | "wrap";
type Head = "man" | "old" | "youth" | "woman" | "child";
export interface Look { head: Head; hair: "curly" | "short" | "long" | "ring"; beard?: "short" | "full" | "long"; cover: Cover; cloth: string; band: string; cloak: "shawl" | "cloak" | null; lower: "stand" | "short"; size: number; iris: string; armour: boolean; ephod: boolean; stuff: Record<Slot, Stuff> }

const SKINS = ["#c98d62", "#b87a50", "#d6a077", "#a5683f", "#935a36"];
const ROBES = ["#b0603c", "#44739c", "#d9c7a0", "#738a50", "#96587f", "#c89a62", "#566693", "#e2d5b8", "#4f847f", "#a87848"];
const CLOAKS = ["#8a363a", "#33538a", "#6d5836", "#486b4e", "#69396a", "#9c6632", "#34667a", "#a24f2c"];
const CLOTHS = ["#ecdab4", "#dcc6a6", "#ba5a46", "#507a9c", "#e6e2d0", "#b08844"];
const HAIRS = ["#24140e", "#33200f", "#3f2716", "#1a100d"];
const looks = new Map<string, Look>();

export function lookOf(role: Role, seed: number): Look {
  const key = `${role}${seed}`, had = looks.get(key);
  if (had) return had;
  const r = random(seed * 13 + 7), pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  let robe = pick(ROBES), cloak = pick(CLOAKS), cloth = pick(CLOTHS), skin = pick(SKINS), hair = pick(HAIRS), trim = pick(["#7c2c30", "#2c4c7c", "#6a4a24", "#3c5c40", "#5c3260"]), sash = pick(["#8c2f34", "#3a5c8c", "#7c5c30", "#4c6c48"]);
  const L: Look = { head: pick(["man", "man", "youth"] as const), hair: pick(["curly", "short"] as const), beard: pick(["short", "full", "full"] as const), cover: pick(["cloth", "hair", "hair", "turban"] as const), cloth, band: pick(["#3a2418", "#7c2c30"]), cloak: pick(["shawl", "shawl", "cloak", null] as const), lower: "stand", size: 1 - r() * 0.05, iris: pick(["#5c3416", "#4a2a14", "#6a4a20"]), armour: false, ephod: false, stuff: {} as Look["stuff"] };
  const set = (o: Partial<Look> & { robe?: string; cloakColor?: string; skin?: string; hairColor?: string; trim?: string; sash?: string }) => { const { robe: a, cloakColor: b, skin: c, hairColor: d, trim: e, sash: f, ...rest } = o; if (a) robe = a; if (b) cloak = b; if (c) skin = c; if (d) hair = d; if (e) trim = e; if (f) sash = f; if (rest.cloth) cloth = rest.cloth; Object.assign(L, rest); };
  switch (role) {
    case "woman": set({ head: "woman", hair: "long", beard: undefined, cover: "veil", cloth: pick(["#d9b8c4", "#c8d4ea", "#e8d2a8", "#b8727c", "#8aa8b8"]), cloak: null, size: 0.94 }); break;
    case "mary": set({ head: "woman", hair: "long", beard: undefined, cover: "veil", cloth: "#4a6ad0", robe: "#e6e4ee", trim: "#4a6ad0", sash: "#5a74b8", cloak: "cloak", cloakColor: "#4a6ad0", skin: "#d6a077", size: 0.94 }); break;
    case "oldwoman": set({ head: "old", hair: "long", beard: undefined, cover: "veil", cloth: "#cfc6c8", robe: "#7a6880", cloak: "shawl", cloakColor: "#5c4c66", hairColor: "#c8c0bc", size: 0.89 }); break;
    case "girl": set({ head: "child", hair: "long", beard: undefined, cover: "hair", cloak: null, size: 0.68 + r() * 0.05, robe: pick(["#d0848a", "#dcae5c", "#74a6bc"]) }); break;
    case "boy": case "child": set({ head: "child", hair: pick(["curly", "short"] as const), beard: undefined, cover: "hair", cloak: pick(["shawl", null] as const), size: 0.68 + r() * 0.05 }); break;
    case "baby": set({ head: "child", hair: "short", beard: undefined, cover: "hair", cloak: null, size: 0.4 }); break;
    case "youth": set({ head: "youth", beard: undefined, cover: "hair", hair: pick(["curly", "short"] as const), size: 0.94 }); break;
    case "elder": set({ head: "old", hair: "ring", beard: "long", cover: pick(["cloth", "cloth", "hair"] as const), cloth: "#ece4d4", hairColor: "#dcd6ce", cloak: pick(["shawl", "cloak"] as const) }); break;
    case "prophet": set({ head: "old", hair: "long", beard: pick(["long", "full"] as const), cover: pick(["hair", "cloth"] as const), robe: "#9a7248", cloakColor: "#64472f", cloak: "cloak", hairColor: pick(["#b8aea4", "#584030", "#d8d0c8"]), cloth: "#c49c6c", trim: "#5a3c22", sash: "#54381f" }); break;
    case "joseph": set({ head: "man", hair: "short", beard: "short", robe: "#d8c096", cloakColor: "#a5503a", cloak: "shawl", cover: "cloth", cloth: "#e8d2a8", hairColor: "#33200f", skin: "#c98d62" }); break;
    case "jesus": set({ head: "man", hair: "long", beard: "short", cover: "hair", robe: "#f2ead8", cloakColor: "#a83a3a", cloak: "shawl", trim: "#d8b878", sash: "#c8a468", hairColor: "#402614", skin: "#c98d62", iris: "#5a3a1c", size: 1 }); break;
    case "king": set({ head: "man", hair: "curly", beard: "long", cover: "crown", robe: "#6d3484", cloakColor: "#8c2438", cloak: "cloak", trim: "#e0a840", sash: "#e0a840" }); break;
    case "queen": set({ head: "woman", hair: "long", beard: undefined, cover: "tiara", robe: "#ac4274", cloakColor: "#643686", cloak: "cloak", trim: "#e0a840", sash: "#e0a840", size: 0.95 }); break;
    case "pharaoh": set({ head: "man", hair: "short", beard: undefined, cover: "nemes", robe: "#f3e8cc", cloth: "#2a5a9a", cloakColor: "#2a5a9a", cloak: "shawl", trim: "#e0a840", sash: "#e0a840", skin: "#a5683f" }); break;
    case "priest": set({ head: pick(["old", "man"] as const), hair: "short", beard: "full", cover: "mitre", cloth: "#f4eedc", robe: "#ece6d8", cloakColor: "#2f5590", cloak: null, ephod: true, trim: "#2f5590", sash: "#c8963c", hairColor: pick(["#6a5a50", "#d8d0c8", "#33200f"]) }); break;
    case "soldier": set({ head: "man", hair: "short", beard: "short", cover: "helmet", robe: "#9a332c", cloakColor: "#a83430", cloak: "cloak", armour: true, lower: "short", trim: "#c8963c" }); break;
    case "giant": set({ head: "man", hair: "curly", beard: "full", cover: "helmet", robe: "#6c5638", cloakColor: "#542c26", cloak: "cloak", armour: true, lower: "short", size: 1.62 }); break;
    case "wiseman": { const k = seed % 3; set({ head: (["old", "man", "man"] as const)[k], hair: "curly", beard: (["long", "full", "short"] as const)[k], cover: k === 1 ? "turban" : "crown", robe: ["#7444a8", "#b8446a", "#33889a"][k], cloakColor: ["#4c2c80", "#842448", "#21567a"][k], cloak: "cloak", cloth: ["#5a2a7a", "#3f9aac", "#7a5a20"][k], trim: "#e0a840", sash: "#e0a840", hairColor: ["#dcd6ce", "#24140e", "#1a100d"][k], skin: SKINS[[0, 3, 4][k]] }); break; }
    case "leper": set({ robe: "#968f82", cloakColor: "#74706a", cover: "wrap", cloth: "#c0b8a8", beard: undefined, cloak: "shawl" }); break;
    case "shepherd": set({ robe: pick(["#c89c6c", "#9c7a50", "#b88458"]), cloakColor: pick(["#745236", "#84643f", "#5c4630"]), cloak: "shawl", cover: "cloth", lower: "short" }); break;
    case "farmer": set({ cover: "wrap", cloth: "#e0c890", lower: "short", cloak: null }); break;
    case "fisherman": set({ lower: "short", cover: pick(["wrap", "hair"] as const), cloak: null }); break;
    case "servant": set({ cloak: null, cover: pick(["wrap", "hair"] as const) }); break;
    case "angel": set({ head: "youth", hair: "long", beard: undefined, cover: "hair", robe: "#fff6e4", cloakColor: "#ffe6b4", cloak: null, trim: "#f0c060", sash: "#f0c060", hairColor: "#c08a48", skin: "#e2b48c", size: 1.05, iris: "#3c6c94" }); break;
  }
  if (L.cloak === "cloak" && (L.hair === "long" || L.beard === "long") && L.size < 0.9) L.cloak = null;
  const c = tint(skin), cheek = (k: V3) => `rgb(${k.map((v) => Math.round(255 * Math.pow(Math.max(0, v), 1 / 2.2))).join(",")})`;
  const royal = trim === "#e0a840";
  L.stuff = { robe: [robe, CLOTH], trim: royal ? ["#e2a440", -0.4] : [trim, 0.8], gold: ["#c89440", -0.45], sash: royal ? ["#d89c3c", -0.45] : [sash, 0.85], shawl: [cloak, CLOTH], hem: royal ? ["#e2a440", -0.4] : [trim, 0.85], skin: [skin, SKIN], hair: [hair, 0.5], lip: [cheek([c[0] * 0.86, c[1] * 0.52, c[2] * 0.5]), 0.45], inside: ["#3a1210", 0.6], lash: ["#1a100c", 0.7] };
  L.cloth = cloth;
  if (looks.size > 3000) looks.clear();
  looks.set(key, L);
  return L;
}

// ── putting a body together ──
const paint = (L: Look, over: Partial<Record<Slot, Stuff>> = {}) => {
  const all = SLOTS.map((k) => { const s = over[k] ?? L.stuff[k], [c, a] = typeof s === "string" ? [s, CLOTH] : s, v = tint(c); return [v[0], v[1], v[2], a] as const; });
  return (p: Part) => (i: number) => all[p.slot[i]];
};
function put(s: Shape, name: string, color: ReturnType<typeof paint>, t: Turn = {}, mirror = false) { const p = part(name); s.add(p.pos, p.index, color(p), t, mirror); }

/** Under a shawl the robe takes its colour at the shoulders, so that no edge of it shows through. */
const under = (L: Look, name: string, over: Partial<Record<Slot, Stuff>> = {}) => {
  const a = paint(L, over), b = paint(L, { robe: L.stuff.shawl });
  return (p: Part) => { const c = a(p), d = b(p); return (i: number) => (L.cloak === "shawl" && p.slot[i] === 0 && (name.startsWith("sleeve") ? p.pos[i * 3 + 1] > -0.09 : Math.abs(p.pos[i * 3]) > 0.115 && p.pos[i * 3 + 1] > 0.12) ? d(i) : c(i)); };
};

const HIP = 0.95, NECK = 1.41 - HIP;
/** Where the middle of the skull is above the neck, and how large the head is: children have larger ones. */
const skull = (L: Look): [number, number] => { const y = L.head === "child" ? 1 : L.head === "youth" ? 0.35 : 0; const k = 1.12 + 0.1 * y; return [0.205 * k * (1 - 0.05 * y), k * (L.head === "child" ? 1.2 : 1)]; };

function hat(s: Shape, L: Look, lo: boolean) {
  const c: Stuff = [L.cloth, CLOTH], tail = lo ? "-lo" : "", col = paint(L, { shawl: c, hem: [L.band, 0.8] }), n = lo ? 12 : 28;
  switch (L.cover) {
    case "veil": put(s, lo ? "cloth-lo" : "veil", paint(L, { shawl: c, hem: c }), { at: [0, 0.006, -0.002], size: lo ? 1 : [1.05, 1.045, 1.05] }); break;
    case "cloth": put(s, `cloth${tail}`, col); break;
    case "wrap": s.ball([0.151, 0.150, 0.163], c, { at: [0, 0.062, -0.026], to: 0.45, seg: n }).tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 0.148, 0.088 + Math.cos(a) * 0.014, -0.022 + Math.cos(a) * 0.160] as V3; }), 0.017, c, { loop: false, seg: 6 }); break;
    case "turban": for (let k = 0; k < 4; k++) s.tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.sin(a) * (0.145 - k * 0.018), 0.100 + k * 0.036 + Math.sin(a * 1 + k * 2) * 0.014, -0.022 + Math.cos(a) * (0.158 - k * 0.02)] as V3; }), 0.036 - k * 0.002, c, { seg: 8 }); s.ball([0.1, 0.05, 0.11], c, { at: [0, 0.215, -0.02], seg: n }); if (!lo) s.ball(0.017, ["#c03048", 0.1], { at: [0, 0.118, 0.172] }).ball(0.026, GOLD, { at: [0, 0.118, 0.158], size: [1, 1, 0.5] }); break;
    case "crown": {
      s.turn([[0.149, 0.09], [0.153, 0.095], [0.153, 0.14], [0.149, 0.145], [0.140, 0.142], [0.140, 0.092]], GOLD, { at: [0, 0, -0.022], squash: 1.09, seg: lo ? 14 : 36, close: false });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; s.post(0.026, 0.06, GOLD, { at: [Math.sin(a) * 0.146, 0.138, -0.022 + Math.cos(a) * 0.160], top: 0.002, seg: 6 }).ball(0.0105, GOLD, { at: [Math.sin(a) * 0.146, 0.2, -0.022 + Math.cos(a) * 0.160], seg: 8 }); if (!lo) s.ball(0.0125, [["#c03048", "#3070c8", "#30a070"][i % 3], 0.1], { at: [Math.sin(a) * 0.154, 0.118, -0.022 + Math.cos(a) * 0.168], seg: 8 }); }
      break;
    }
    case "tiara": s.tube([[-0.15, 0.09, -0.03], [-0.12, 0.13, 0.07], [0, 0.165, 0.115], [0.12, 0.13, 0.07], [0.15, 0.09, -0.03]], 0.011, GOLD, { round: 4 }); for (const [x, y, q] of [[-0.06, 0.168, 0.095], [0, 0.185, 0.112], [0.06, 0.168, 0.095]]) s.ball(0.016, ["#d04068", 0.1], { at: [x, y, q] }); break;
    case "nemes": s.ball([0.152, 0.150, 0.164], c, { at: [0, 0.066, -0.026], to: 0.47, seg: n }).tube([[-0.145, 0.085, 0.02], [-0.09, 0.105, 0.115], [0, 0.112, 0.146], [0.09, 0.105, 0.115], [0.145, 0.085, 0.02]], 0.0145, GOLD, { round: 3 }).tube([[0, 0.12, 0.146], [0, 0.165, 0.168], [0, 0.178, 0.198]], [0.010, 0.014, 0.007], GOLD, { round: 3 }); for (const q of [-1, 1]) { s.slab([[0, 0.13], [0.055, 0.1], [0.085, -0.06], [0.07, -0.29], [-0.01, -0.29], [-0.02, -0.02]].map(([x, y]) => [x * q, y] as [number, number]), 0.03, c, { at: [q * 0.115, 0, 0.0], rot: [0, q * 0.35, 0] }); for (let i = 0; i < 5; i++) s.box(0.088, 0.013, 0.036, GOLD, { at: [q * 0.150, -0.04 - i * 0.052, -0.012], rot: [0, q * 0.35, 0], soft: 0.004 }); } break;
    case "helmet": s.ball([0.152, 0.165, 0.166], BRONZE, { at: [0, 0.066, -0.026], to: 0.46, seg: n }).turn([[0.156, 0], [0.160, 0.02], [0.152, 0.03]], GOLD, { at: [0, 0.07, -0.026], squash: 1.08, seg: n, close: false }); for (const q of [-1, 1]) s.slab([[0, 0], [0.05, -0.01], [0.04, -0.13], [0.01, -0.15]].map(([x, y]) => [x * q, y] as [number, number]), 0.014, BRONZE, { at: [q * 0.130, 0.08, 0.052], rot: [0, q * 1.1, 0] }); if (!lo) for (let i = 0; i < 11; i++) { const a = -0.75 + i * 0.23; s.box(0.03, 0.075, 0.052, ["#b83030", 0.95], { at: [0, 0.072 + Math.cos(a) * 0.202, -0.026 - Math.sin(a) * 0.205], rot: [-a, 0, 0], soft: 0.012 }); } break;
    case "mitre": s.turn([[0.147, 0.075], [0.162, 0.11], [0.168, 0.17], [0.13, 0.235], [0.05, 0.265], [0.001, 0.268]], c, { at: [0, 0, -0.024], squash: 1.08, seg: n, folds: 9, deep: 0.03, smooth: 3 }).slab([[-0.055, 0], [0.055, 0], [0.055, 0.034], [-0.055, 0.034]], 0.008, GOLD, { at: [0, 0.098, 0.158], bend: (x) => -x * x * 4 }); break;
    case "hair": break;
  }
}

/** Head, hair and beard, around the middle of the skull. */
function headShape(L: Look, lo: boolean) {
  const s = new Shape(), col = paint(L), covered = L.cover !== "hair" && L.cover !== "tiara" && L.cover !== "crown";
  put(s, lo ? "head-lo" : `head-${L.head}`, col);
  if (lo) { if (!covered) put(s, "hair-lo", col); if (L.beard) put(s, "beard-lo", col, L.beard === "long" ? { size: [1, 1.5, 1], at: [0, 0.055, 0] } : {}); }
  else {
    if (!covered || (L.cover === "helmet" || L.cover === "mitre" || L.cover === "wrap" || L.cover === "turban")) { if (!covered || L.hair !== "long") put(s, covered ? "hair-ring" : `hair-${L.hair}`, col); else put(s, "hair-long", col, { size: [1, 0.96, 0.97] }); }
    if (L.cover === "veil") put(s, "hair-long", col, { size: [0.985, 0.985, 0.97], at: [0, -0.004, 0] });
    if (L.beard) put(s, `beard-${L.beard}`, col);
  }
  hat(s, L, lo);
  return s;
}
function torsoShape(L: Look, lo: boolean) {
  const s = new Shape(), col = paint(L);
  if (L.armour) {
    s.turn([[0.205, 0.02], [0.215, 0.12], [0.24, 0.29], [0.222, 0.385], [0.15, 0.455]], BRONZE, { squash: 0.68, seg: lo ? 14 : 32, smooth: 3 });
    for (let i = 0; i < (lo ? 7 : 13); i++) { const a = (i / (lo ? 7 : 13)) * Math.PI * 2; s.box(0.072, 0.2, 0.016, ["#6c3c22", 0.7], { at: [Math.sin(a) * 0.222, -0.075, Math.cos(a) * 0.168], rot: [0, a, 0], soft: 0.006 }); }
    s.turn([[0.212, 0], [0.22, 0.01], [0.22, 0.045], [0.212, 0.055]], ["#5c3420", 0.6], { at: [0, 0.005, 0], squash: 0.72, seg: lo ? 14 : 28, close: false });
    if (!lo) for (const q of [-1, 1]) s.ball([0.075, 0.05, 0.05], ["#b8844a", -0.35], { at: [q * 0.082, 0.3, 0.128] });
    put(s, lo ? "torso-lo" : "torso", paint(L, { trim: ["#c8963c", -0.4] }), { size: [0.9, 1, 0.86] });
  } else put(s, lo ? "torso-lo" : "torso", under(L, "torso"));
  if (L.ephod) {
    s.turn([[0.262, -0.27], [0.232, -0.1], [0.212, 0.05], [0.236, 0.29], [0.22, 0.4], [0.15, 0.468]], ["#2f5590", CLOTH], { squash: 0.75, seg: lo ? 16 : 36, smooth: 3, close: false });
    if (!lo) { s.box(0.17, 0.17, 0.02, GOLD, { at: [0, 0.27, 0.176], rot: [-0.06, 0, 0] }); for (let i = 0; i < 12; i++) s.box(0.03, 0.026, 0.014, [["#c03038", "#30a060", "#3060c0", "#d8a030", "#8040a0", "#e0e0e0"][(i * 5) % 6], 0.08], { at: [-0.054 + (i % 3) * 0.054, 0.325 - Math.floor(i / 3) * 0.038, 0.186], rot: [-0.06, 0, 0], soft: 0.006 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; s.ball(0.017, GOLD, { at: [Math.sin(a) * 0.262, -0.285, Math.cos(a) * 0.2], seg: 8 }); } }
  }
  if (!lo && L.cloak) put(s, L.cloak, col); else if (lo && L.cloak) s.turn([[0.30, 0.03], [0.29, 0.18], [0.27, 0.32], [0.2, 0.42], [0.11, 0.49]], L.stuff.shawl, { squash: 0.72, seg: 20, arc: [0.08, 0.92], folds: 7, deep: 0.06 });
  return s;
}

const eyeMaterials = new Map<string, MeshStandardMaterial>();
function eyeMaterial(iris: string) {
  let m = eyeMaterials.get(iris);
  if (m) return m;
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!;
  x.fillStyle = "#f4efe8"; x.fillRect(0, 0, 128, 128);
  // the picture is laid on the front of the eye, seen straight on
  const disc = (r: number, f: string | CanvasGradient) => { x.fillStyle = f; x.beginPath(); x.arc(64, 64, r, 0, 7); x.fill(); };
  const g = x.createRadialGradient(64, 78, 4, 64, 64, 35); g.addColorStop(0, "#c89458"); g.addColorStop(0.45, iris); g.addColorStop(1, "#1c0f08");
  if (iris === "#3c6c94") { g.addColorStop(0.2, "#8cc4e8"); }
  disc(35, "#160c07"); disc(33, g); disc(18, "#070505"); x.globalAlpha = 0.95; x.fillStyle = "#fff"; x.beginPath(); x.arc(76, 50, 6.5, 0, 7); x.fill(); x.globalAlpha = 0.5; x.beginPath(); x.arc(53, 79, 3, 0, 7); x.fill();
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.userData.shared = true;
  m = new MeshStandardMaterial({ map: t, roughness: 0.12 }); m.userData.shared = true;
  eyeMaterials.set(iris, m); return m;
}
let eyeBall: BufferGeometry | null = null;
function eyeGeometry() {
  if (eyeBall) return eyeBall;
  const g = new Shape().ball(1, "#fff", { seg: 28 }).geometry(), p = g.getAttribute("position"), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getZ(i) > 0 ? 0.5 + p.getX(i) / 2 : 0.01; uv[i * 2 + 1] = 0.5 + p.getY(i) / 2; }
  g.setAttribute("uv", new BufferAttribute(uv, 2)); g.userData.shared = true;
  return (eyeBall = g);
}
/** A shell over the eye from angle a to b (0 straight ahead, up positive), with lashes along its edge when `lash`. */
function lid(r: number, a: number, b: number, stuff: Stuff, lash: Stuff | null) {
  const s = new Shape(), [c, k] = stuff as [string, number], v = tint(c), nu = 18, nv = 8, pos: number[] = [], idx: number[] = [], rad = Math.PI / 180;
  for (let i = 0; i <= nv; i++) { const q = (a + ((b - a) * i) / nv) * rad; for (let j = 0; j <= nu; j++) { const x = Math.cos((Math.PI * j) / nu), z = Math.sqrt(Math.max(0, 1 - x * x)); pos.push(r * x, r * z * Math.sin(q), r * z * Math.cos(q)); } }
  for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const q = i * (nu + 1) + j; if (b > a) idx.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); else idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
  s.add(pos, idx, () => [v[0], v[1], v[2], k] as const);
  if (lash) s.tube(Array.from({ length: nu - 1 }, (_, j) => pos.slice((j + 1) * 3, (j + 1) * 3 + 3).map((q) => q * 1.012) as V3), Array.from({ length: nu - 1 }, (_, j) => 0.0006 + 0.0022 * Math.sin((Math.PI * j) / (nu - 2))), lash, { seg: 5 });
  return s;
}

/** What the hands do: turns of the shoulder and bends of the elbow, in degrees. Right and left are as the viewer sees them. */
interface Arm { up: number; out: number; bend: number; in?: number; twist?: number }
interface Stance { lower: "stand" | "kneel" | "sit"; hip: number; lean: number; nod: number; arms: [Arm, Arm]; mood?: Mood }
export type Mood = "calm" | "glad" | "sad" | "firm" | "afraid" | "sleep";
const rest: Arm = { up: 4, out: 9, bend: 14 };
const stance = (lower: Stance["lower"], lean: number, nod: number, l: Arm, r: Arm = l, mood?: Mood): Stance => ({ lower, hip: lower === "stand" ? HIP : lower === "kneel" ? 0.535 : 0.545, lean, nod, arms: [l, r], mood });
const STANCES: Record<Pose, Stance> = {
  stand: stance("stand", 0, 0, rest), look: stance("stand", -2, -8, rest, { up: 34, out: 14, bend: 96, in: 30 }), walk: stance("stand", 4, 0, rest), run: stance("stand", 13, -6, { up: 20, out: 12, bend: 80 }),
  lead: stance("stand", 5, 0, { up: 58, out: 10, bend: 28 }, rest), carry: stance("stand", 2, 3, { up: 34, out: 4, bend: 78, in: 26 }), kneel: stance("kneel", 5, 6, { up: 14, out: 7, bend: 60, in: 30 }), pray: stance("kneel", 8, 14, { up: 42, out: 2, bend: 100, in: 25 }, undefined, "calm"),
  bow: stance("kneel", 74, 18, { up: 152, out: 12, bend: 10 }), sit: stance("sit", 0, 2, { up: 26, out: 8, bend: 48, in: 12 }), eat: stance("sit", 5, 4, { up: 40, out: 8, bend: 108, in: 20 }, { up: 30, out: 8, bend: 48, in: 10 }), lie: stance("stand", 0, 0, { up: 14, out: 4, bend: 62, in: 42 }), sleep: stance("stand", 0, 0, { up: 14, out: 4, bend: 62, in: 42 }, undefined, "sleep"), dead: stance("stand", 0, 0, { up: 4, out: 5, bend: 8 }, undefined, "sleep"),
  point: stance("stand", 2, -2, { up: 92, out: 22, bend: 6 }, rest, "firm"), reach: stance("stand", 6, 0, { up: 66, out: 10, bend: 24 }), hug: stance("stand", 5, 6, { up: 68, out: 26, bend: 50, in: 50 }, undefined, "glad"), teach: stance("stand", 0, -2, { up: 48, out: 26, bend: 62 }, { up: 18, out: 14, bend: 50 }),
  cheer: stance("stand", -3, -12, { up: 158, out: 16, bend: 22 }, undefined, "glad"), dance: stance("stand", 0, -6, { up: 140, out: 34, bend: 34 }, { up: 60, out: 50, bend: 60 }, "glad"), weep: stance("kneel", 18, 26, { up: 48, out: 6, bend: 128, in: 24 }, undefined, "sad"), fight: stance("stand", 8, 0, { up: 120, out: 22, bend: 48 }, { up: 46, out: 14, bend: 82, in: 20 }, "firm"), throw: stance("stand", -4, -4, { up: 150, out: 22, bend: 58 }, { up: 60, out: 12, bend: 20 }, "firm"),
  build: stance("stand", 12, 8, { up: 96, out: 10, bend: 60 }, { up: 44, out: 8, bend: 48 }), plant: stance("stand", 34, 10, { up: 62, out: 8, bend: 12 }, { up: 24, out: 10, bend: 70 }), play: stance("sit", 2, 4, { up: 52, out: 6, bend: 82, in: 30 }, { up: 38, out: 14, bend: 96, in: 34 }, "glad"),
};
const RAD = Math.PI / 180;
const setArm = (up: Object3D, fore: Object3D, a: Arm, s: number) => { up.rotation.set(-a.up * RAD, 0, s * a.out * RAD, "XZY"); fore.rotation.set(-a.bend * RAD, -s * (a.in ?? 0) * RAD, 0, "YXZ"); };

export type Held = "baby" | "scroll" | "jar" | "sack" | "gift" | "lamb" | "bread" | "net" | "basket" | "harp" | "tablets" | "staff" | "sword" | "spear" | "hammer" | "sling" | "cup";
/** What can be held is made elsewhere (props.ts), around the grip. */
export type Maker = (what: Held, seed: number) => Object3D | null;

const FACES: Record<Mood, Partial<Record<string, number>>> = { calm: { smile: 0.18 }, glad: { smile: 0.95, up: 0.7 }, sad: { sad: 0.9, worry: 1 }, firm: { firm: 0.9 }, afraid: { worry: 0.9, open: 0.35, sad: 0.4 }, sleep: { smile: 0.1 } };

export class Actor {
  readonly root = new Group();
  readonly look: Look;
  /** How high the head is, for the camera. */
  readonly headAt = new Vector3();
  private readonly tilt = new Group();
  private readonly hip = new Group();
  private readonly neck = new Group();
  private readonly lower: Mesh;
  private readonly arms: { up: Group; fore: Group }[] = [];
  private readonly feet: Mesh[] = [];
  private readonly legs: Mesh | null = null;
  private readonly eyes: Mesh[] = [];
  private readonly lids: Mesh[] = [];
  private readonly face: Mesh;
  private readonly wings: Object3D[] = [];
  private readonly s: Stance;
  private readonly rnd: number;
  private readonly lying: boolean;
  /** Turns of the head and eyes towards somebody, in radians; the scene sets it. */
  gaze = 0;
  mood: Mood;
  /** Somebody who speaks moves the mouth and the hands. */
  talks = false;

  constructor(readonly role: Role, readonly pose: Pose, seed: number, readonly hold?: Held, make?: Maker) {
    const L = (this.look = lookOf(role, seed)), s = (this.s = STANCES[pose]), col = paint(L); this.rnd = (seed * 0.618) % 1;
    this.lying = pose === "lie" || pose === "sleep" || pose === "dead"; this.mood = s.mood ?? (role === "angel" || role === "jesus" ? "calm" : this.rnd < 0.5 ? "calm" : "glad");
    if (this.mood === "glad" && !s.mood) this.mood = "calm";
    this.root.scale.setScalar(L.size); this.root.add(this.tilt); this.tilt.add(this.hip); this.hip.position.y = s.hip;
    const low = new Shape(); put(low, s.lower === "stand" ? `lower-${L.lower}` : `lower-${s.lower}`, col);
    if (s.lean > 30) low.ball([0.205, 0.19, 0.21], L.stuff.robe, { at: [0, s.hip - 0.02, pose === "plant" ? -0.08 : 0.02], seg: 22 });
    this.lower = build(low); this.tilt.add(this.lower);
    if (s.lower === "stand") {
      const bare = L.lower === "short";
      if (bare) { const q = new Shape(); put(q, "legs", col); this.legs = build(q); this.tilt.add(this.legs); }
      for (const side of [-1, 1]) { const f = new Shape(); put(f, "foot", paint(L, { hair: ["#5c3a22", 0.7] }), {}, side < 0); const m = build(f); m.position.set(side * 0.085, 0, 0.01); m.rotation.y = side * 0.16; this.feet.push(m); this.tilt.add(m); }
    }
    this.hip.add(build(torsoShape(L, false)));
    this.neck.position.y = NECK; this.hip.add(this.neck);
    const [up, k] = skull(L), h = new Group(); h.position.set(0, up, 0.012); h.scale.setScalar(k); this.neck.add(h);
    h.add(build(headShape(L, false)));
    this.face = this.features(L); h.add(this.face);
    const child = L.head === "child", er = 0.0395 + (child ? 0.003 : 0), fem = L.head === "woman";
    for (const side of [-1, 1]) {
      const g = new Group(); g.position.set(side * 0.049, 0.016, 0.0965); g.scale.set(1.03, 1.1, 0.92); h.add(g);
      const e = new Mesh(eyeGeometry(), eyeMaterial(L.iris)); e.scale.setScalar(er); g.add(e); this.eyes.push(e);
      const u = build(lid(er * 1.05, 0, 100, L.stuff.skin, L.stuff.lash), false); u.userData.open = (child || fem ? 31 : L.head === "old" ? 24 : 33) * RAD; g.add(u); this.lids.push(u);
      const w = build(lid(er * 1.022, 0, -100, L.stuff.skin, null), false); w.rotation.x = (child ? 34 : 33) * RAD; g.add(w);
    }
    for (const side of [-1, 1]) {
      const a = new Group(), f = new Group(), sleeve = new Shape(), hand = new Shape(); a.position.set(side * 0.185, 1.345 - HIP, 0); f.position.y = -0.29;
      put(sleeve, "sleeve", under(L, "sleeve", L.lower === "stand" ? { trim: L.stuff.robe } : {}), {}, side < 0); sleeve.ball([0.075, 0.070, 0.077], L.cloak === "shawl" ? L.stuff.shawl : L.stuff.robe, { at: [-side * 0.012, -0.018, 0], seg: 18 }); a.add(build(sleeve)); a.add(f);
      const i = side < 0 ? 0 : 1, grips = (i === 0 && (hold || pose === "fight" || pose === "build" || pose === "lead")) || (hold && ["lamb", "baby", "basket", "net", "sack", "scroll", "tablets", "gift", "harp"].includes(hold));
      put(hand, grips ? "grip" : "hand", col, {}, side > 0);
      if (L.lower === "stand") hand.turn([[0.060, 0.035], [0.070, -0.02], [0.076, -0.12], [0.086, -0.175]], L.stuff.robe, { seg: 18, folds: 5, deepTop: 0, deep: 0.05, smooth: 2, close: false }).turn([[0.0875, -0.158], [0.0895, -0.180], [0.080, -0.182]], L.stuff.trim, { seg: 18, close: false });
      f.add(build(hand)); this.hip.add(a); this.arms.push({ up: a, fore: f });
    }
    if (hold && make) this.give(hold, seed, make);
    if (role === "angel") this.addWings();
    this.update(0, false);
    if (this.lying) { this.tilt.rotation.x = -Math.PI / 2; this.tilt.rotation.order = "YXZ"; this.tilt.position.set(0, 0.17, 0); }
    this.tilt.updateMatrixWorld(true); h.getWorldPosition(this.headAt);
  }

  private features(L: Look) {
    const s = new Shape(), col = paint(L), b = part(`brows-${L.head}`), m = part(`mouth-${L.head}`);
    s.add(b.pos, b.index, col(b)); s.add(m.pos, m.index, col(m));
    const mesh = build(s, false), g = mesh.geometry, n = b.pos.length + m.pos.length, names: string[] = [];
    g.morphAttributes.position = [];
    for (const [q, off] of [[b, 0], [m, b.pos.length]] as const) for (const [k, d] of Object.entries(q.morphs)) { const all = new Float32Array(n); all.set(d, off); g.morphAttributes.position.push(new BufferAttribute(all, 3)); names.push(k); }
    g.morphTargetsRelative = true; mesh.updateMorphTargets(); mesh.morphTargetDictionary = Object.fromEntries(names.map((k, i) => [k, i]));
    return mesh;
  }
  private give(what: Held, seed: number, make: Maker) {
    const o = make(what, seed); if (!o) return;
    const both = ["baby", "lamb", "sack", "tablets", "gift", "basket", "net", "harp", "scroll"].includes(what);
    if (both) { o.position.set(0, what === "harp" ? 0.2 : what === "sack" ? 0.3 : 0.2, what === "sack" ? 0.3 : 0.33); this.hip.add(o); }
    else { o.position.set(0, -0.31, 0.01); o.rotation.x = what === "staff" || what === "spear" ? 0 : -0.2; this.arms[0].fore.add(o); }
    o.userData.held = what;
  }
  private addWings() {
    for (const side of [-1, 1]) {
      const g = new Group(), s = new Shape(), white: Stuff = ["#fffaf0", 0.75];
      for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) {
        const a = 0.15 + i * 0.17, L = (0.95 - row * 0.24) * (1 - Math.abs(i - 2.5) * 0.045), q = 0.10 + i * 0.012;
        s.ball([0.052, L / 2, 0.012], row ? white : ["#ffe9c0", 0.75], { at: [side * (q + Math.sin(a) * L * 0.5), 0.42 - row * 0.02 + 0.16 * Math.sin(i * 0.5) + (i > 5 ? 0.05 : 0) - Math.cos(a) * L * 0.42 * (1 - i * 0.16), -0.17 - row * 0.014], rot: [0, 0, side * a], seg: 8 });
      }
      g.add(build(s)); this.wings.push(g); this.hip.add(g);
    }
  }

  /** One moment: `moving` people walk on the spot, and the scene moves them along. */
  update(t: number, moving: boolean) {
    const s = this.s, q = t + this.rnd * 20, breath = Math.sin(q * 1.6), pose = this.pose, stride = moving ? Math.sin(q * (pose === "run" ? 9 : 5.4)) : 0, run = pose === "run";
    const walk = pose === "walk" || pose === "lead" || run || moving;
    let lean = s.lean * (walk && !moving ? 0.3 : 1), nod = s.nod + breath * 0.8; const turn = Math.sin(q * 0.31) * 0.05;
    const arm = [{ ...s.arms[0] }, { ...s.arms[1] }], w = Math.sin(q * 2.1);
    if (walk && pose !== "lead") for (const i of [0, 1]) { if (i === 0 && this.hold) continue; arm[i].up += (i ? 1 : -1) * stride * (run ? 42 : 24); if (!moving) arm[i] = { ...rest }; }
    if (this.hold === "staff" || this.hold === "spear") { arm[0] = { up: 30, out: 20, bend: 62 }; }
    else if (this.hold && ["baby", "lamb", "sack", "tablets", "gift", "basket", "net", "scroll"].includes(this.hold)) { const c: Arm = { up: 30, out: 6, bend: 76, in: this.hold === "baby" || this.hold === "lamb" ? 38 : 22 }; arm[0] = { ...c }; arm[1] = { ...c }; }
    if (this.talks && pose !== "bow" && !this.lying) { arm[0].up += 14 + 10 * Math.sin(q * 1.9); arm[0].bend += 24 + 14 * Math.sin(q * 2.7 + 1); nod += 2.5 * Math.sin(q * 2.3); }
    switch (pose) {
      case "teach": arm[0].up += 9 * w; arm[0].bend += 13 * Math.sin(q * 1.7); break;
      case "cheer": arm[0].up += 9 * Math.sin(q * 5); arm[1].up += 9 * Math.sin(q * 5 + 0.6); this.tilt.position.y = Math.abs(Math.sin(q * 5)) * 0.035; break;
      case "dance": { const b = Math.sin(q * 3.2); arm[0].up += 26 * b; arm[1].up -= 26 * b; arm[1].up += 50; this.tilt.rotation.y = b * 0.5; this.tilt.position.y = Math.abs(Math.sin(q * 3.2)) * 0.05; lean = b * 4; break; }
      case "fight": { const b = Math.sin(q * 3.1); arm[0].up += 34 * b; arm[0].bend -= 26 * b; lean += 5 * b; break; }
      case "build": { const b = Math.pow(Math.max(0, Math.sin(q * 3.4)), 2); arm[0].up = 60 + 62 * b; arm[0].bend = 44 + 44 * b; break; }
      case "eat": arm[0].bend += 24 * Math.max(0, w); arm[0].up += 8 * Math.max(0, w); break;
      case "weep": lean += 3 * Math.sin(q * 4.2) * 0.6; nod += 2 * Math.sin(q * 4.2); break;
      case "throw": arm[0].up += 20 * Math.sin(q * 5.2); arm[0].out += 14 * Math.cos(q * 5.2); break;
      case "plant": arm[0].out += 16 * w; break;
      case "play": arm[0].bend += 9 * Math.sin(q * 6); arm[1].bend += 7 * Math.sin(q * 7.3); break;
      case "point": arm[0].up += 2 * w; break;
      case "pray": nod += 2 * Math.sin(q * 0.7); break;
      case "bow": lean += 2.5 * Math.sin(q * 0.8); break;
      case "reach": arm[0].up += 5 * w; arm[1].up += 5 * Math.sin(q * 1.8); break;
    }
    this.hip.rotation.set(lean * RAD, turn * 0.4, 0); this.hip.position.y = s.hip + breath * 0.003 + (moving ? Math.abs(stride) * 0.022 : 0); this.hip.position.z = pose === "bow" ? 0.04 : pose === "plant" ? -0.1 : 0;
    this.arms.forEach((a, i) => { arm[i].out += breath * 0.8; setArm(a.up, a.fore, arm[i], i ? 1 : -1); });
    if (this.feet.length && !this.lying) {
      this.feet.forEach((f, i) => { const v = (i ? 1 : -1) * stride, len = run ? 0.3 : 0.2; f.position.z = 0.03 + v * len; f.position.y = moving ? Math.max(0, Math.cos(q * (run ? 9 : 5.4)) * (i ? 1 : -1)) * 0.08 : 0; f.rotation.x = moving ? -v * 0.35 : 0; });
      this.lower.rotation.x = moving ? 0.03 : 0; this.lower.scale.z = 1 + Math.abs(stride) * (run ? 0.3 : 0.16); this.lower.rotation.z = stride * 0.02;
    }
    // the face
    const cycle = (q * 0.29 + this.rnd * 7) % 1.31, shut = this.mood === "sleep" ? 1 : cycle < 0.045 ? Math.sin((cycle / 0.045) * Math.PI) : 0;
    for (const u of this.lids) u.rotation.x = -(u.userData.open as number) * (1 - shut) + 30 * RAD * shut * 1.0;
    const look = Math.sin(q * 0.43 + 1) * 0.12 * (this.gaze ? 0.3 : 1) + this.gaze * 0.45;
    for (const e of this.eyes) { e.rotation.y = Math.max(-0.42, Math.min(0.42, look)); e.rotation.x = (pose === "look" || pose === "cheer" ? -0.12 : pose === "pray" || pose === "weep" ? 0.2 : 0) + Math.sin(q * 0.37) * 0.03; }
    this.neck.rotation.set(nod * RAD - (pose === "bow" ? 0.2 : 0), turn + this.gaze * 0.55, 0);
    const f = FACES[this.mood], inf = this.face.morphTargetInfluences!, d = this.face.morphTargetDictionary!;
    for (const k in d) inf[d[k]] = f[k] ?? 0;
    if (this.talks) { inf[d.open] = 0.15 + 0.7 * Math.pow(Math.abs(Math.sin(q * 6.3) * Math.sin(q * 2.9 + 1)), 0.7); inf[d.smile] *= 0.4; }
    this.wings.forEach((g, i) => { g.rotation.y = (i ? -1 : 1) * (0.12 + 0.16 * Math.sin(t * 1.5)); });
    if (this.role === "angel") this.tilt.position.y = 0.12 + Math.sin(t * 1.1) * 0.05;
  }
}

/** Somebody in a crowd: one still shape with few corners. */
export function extra(s: Shape, role: Role, pose: Pose, seed: number, t: Turn) {
  const L = lookOf(role, seed), st = STANCES[pose], col = paint(L), k = L.size;
  s.put({ ...t, size: k }, () => {
    s.put({}, () => put(s, st.lower === "stand" ? "lower-stand-lo" : "lower-kneel-lo", col));
    if (st.lean > 30) s.ball([0.205, 0.19, 0.21], L.stuff.robe, { at: [0, st.hip - 0.02, 0.02], seg: 14 });
    s.put({ at: [0, st.lower === "sit" ? 0.54 : st.hip, pose === "bow" ? 0.04 : 0], rot: [st.lean * RAD, 0, 0] }, () => {
      merge(s, torsoShape(L, true));
      const [up, q] = skull(L);
      s.put({ at: [0, NECK, 0], rot: [st.nod * RAD, ((seed * 0.37) % 1 - 0.5) * 0.5, 0] }, () => s.put({ at: [0, up, 0.012], size: q }, () => merge(s, headShape(L, true))));
      [-1, 1].forEach((side, i) => { const a = st.arms[i]; s.put({ at: [side * 0.185, 1.345 - HIP, 0], rot: [-a.up * RAD, 0, 0] }, () => s.put({ rot: [0, 0, side * a.out * RAD] }, () => { put(s, "sleeve-lo", under(L, "sleeve"), {}, side < 0); s.put({ at: [0, -0.29, 0], rot: [0, -side * (a.in ?? 0) * RAD, 0] }, () => s.put({ rot: [-a.bend * RAD, 0, 0] }, () => put(s, "hand-lo", col))); })); });
    });
  });
}
function merge(s: Shape, b: Shape) { s.add(b.p, b.i, (i) => [b.c[i * 4], b.c[i * 4 + 1], b.c[i * 4 + 2], b.c[i * 4 + 3]]); }

/** A newborn wrapped in cloth, lying along x. */
export function infant(s: Shape, t: Turn = {}) {
  const L = lookOf("baby", 3);
  s.put(t, () => {
    s.ball([0.21, 0.075, 0.085], ["#f3ead6", CLOTH], { at: [0.1, 0, 0], seg: 18 });
    for (let i = 0; i < 4; i++) s.tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return [0 + i * 0.075 + Math.sin(a) * 0.02, Math.cos(a) * 0.076 * (1 - i * 0.07), Math.sin(a) * 0.087 * (1 - i * 0.07)] as V3; }), 0.008, ["#e0d2b4", CLOTH], { seg: 5 });
    s.put({ at: [-0.15, 0.02, 0.0], rot: [-Math.PI / 2 + 0.5, 0, Math.PI / 2], size: 0.56 }, () => { put(s, "head-child", paint(L)); put(s, "hair-lo", paint(L), { size: 0.99 }); const f = part("brows-child"), m = part("mouth-child"); s.add(f.pos, f.index, paint(L)(f)); s.add(m.pos, m.index, paint(L)(m)); for (const q of [-1, 1]) s.ball([0.036, 0.026, 0.02], L.stuff.skin, { at: [q * 0.049, 0.014, 0.112] }).tube([[q * 0.022, 0.006, 0.128], [q * 0.049, -0.002, 0.134], [q * 0.076, 0.006, 0.122]], 0.0028, L.stuff.lash, { round: 3, seg: 5 }); });
  });
  return s;
}
