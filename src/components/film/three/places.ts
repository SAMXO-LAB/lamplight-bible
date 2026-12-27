import { BackSide, BufferAttribute, CanvasTexture, Color, DirectionalLight, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Quaternion, SRGBColorSpace, Scene, ShaderMaterial, SphereGeometry, Vector3, type Object3D } from "three";
import type { Place } from "@/components/story/cartoon/vocab";
import { blend, glow, random, vertical } from "../painted/brush";
import { inside, watery, type Light } from "../painted/light";
import { bush, cypress, flower, grass, mixHex, palm, rock, tree, wheat } from "./nature";
import { GOLD, Shape, lit, tint, wobble, type Stuff, type V3 } from "./shape";
import { flames, sparks } from "./sparks";
import { build, lightMaterial, solid, time } from "./studio";

/** The lands and rooms of the 3D films. One metre is one unit, the people stand around the origin, and the camera looks along -z. */

const GREEN = new Set<Place>(["garden", "field", "hills", "valley", "river", "vineyard", "mountain", "lake"]);
export const sunSide = (seed: number) => (random(seed + 5)() < 0.5 ? -1 : 1);

// ── sky ──
const skies = new Map<string, CanvasTexture>();
/** The sky all round, painted with the same soft light as the first films: across is the direction, up is the height. */
function skyTexture(l: Light, place: Place, seed: number) {
  const key = `${place === "heaven" || place === "void" ? place : ""}${l.time}${l.sky[0]}${seed % 3}`, had = skies.get(key);
  if (had) return had;
  const c = document.createElement("canvas"); c.width = 2048; c.height = 512;
  const x = c.getContext("2d")!, r = random((seed % 3) * 71 + 11), H = 512, W = 2048;
  x.fillStyle = vertical(x, 0, H * 0.94, ...l.sky); x.fillRect(0, 0, W, H);
  if (l.stars > 0.2) for (let i = 0; i < 100; i++) { const k = r(); glow(x, k * W, H * (0.25 + 0.3 * Math.sin(k * 6.28)) + (r() - 0.5) * 90, 90, 0.07 * l.stars, ["#7882e6", "#a078d2", "#5a8cdc"][i % 3], 1.1); }
  if (l.time !== "night" && place !== "void") {
    const storm = l.time === "storm", light = storm ? "#6c7a86" : l.time === "day" ? "#ffffff" : blend(l.sky[3], "#ffffff", 0.4), dark = storm ? "#141c28" : l.time === "day" ? "#a4c4e0" : l.sky[2];
    for (let i = 0; i < (storm ? 34 : place === "heaven" ? 30 : 17); i++) {
      const a = r() * W, b = H * (storm ? 0.1 + r() * 0.72 : 0.3 + r() * 0.52), q = (storm ? 1.5 : 0.62) * (0.6 + r() * 0.8) * (1.25 - (b / H) * 0.75);
      for (let k = 0; k < 40; k++) { const u = r() * 2 - 1, h = (1 - u * u) * 40, low = k < 13, y = b + (low ? 7 : 0) * q - (low ? 0 : r()) * h * q; for (const w of [0, W, -W]) glow(x, a + u * 120 * q + w, y, (15 + r() * 22) * q, storm ? 0.4 : 0.5, low ? dark : light, 0.6, false); }
    }
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.userData.shared = true;
  if (skies.size > 5) { const [k, q] = skies.entries().next().value!; q.dispose(); skies.delete(k); }
  skies.set(key, t); return t;
}
function sky(scene: Scene, l: Light, place: Place, seed: number) {
  // the texture covers the sky from the horizon to 36 degrees up
  const g = new SphereGeometry(420, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.53), uv = g.getAttribute("uv"), p = g.getAttribute("position");
  for (let i = 0; i < uv.count; i++) { const e = (Math.asin(p.getY(i) / 420) * 180) / Math.PI; uv.setY(i, Math.max(0.055, Math.min(1, 0.06 + e / 36))); uv.setX(i, uv.getX(i) * 1); }
  const m = new Mesh(g, new MeshBasicMaterial({ map: skyTexture(l, place, seed), side: BackSide, fog: false, depthWrite: false, toneMapped: false }));
  m.renderOrder = -10; m.frustumCulled = false; scene.add(m);
  if (l.stars > 0.25) {
    const s = sparks({ n: Math.round(420 * l.stars), size: [330, 230, 1], dot: [2.4, 2.4], speed: 1, colors: ["#e6ecff"], alpha: l.stars, kind: "star", seed: seed + 3 });
    s.position.set(0, 14, -330); s.renderOrder = -9; scene.add(s);
  }
  return m;
}

/** A light in the sky: the sun, the moon or a great star, `r` metres across at the far end of the world. */
export function lamp(kind: "sun" | "moon" | "star", r: number, color = "#fff2c4") {
  const g = new Group(), flat = new PlaneGeometry(1, 1), add = (size: number, c: string, a: number) => { const m = new Mesh(flat, lightMaterial(c, a)); m.scale.setScalar(size); m.renderOrder = -7; g.add(m); return m; };
  if (kind === "star") { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!; x.translate(128, 128); for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); const L = i % 2 ? 60 : 126, q = x.createLinearGradient(0, 0, 0, L); q.addColorStop(0, "rgba(255,246,214,1)"); q.addColorStop(1, "rgba(255,220,150,0)"); x.fillStyle = q; x.beginPath(); x.moveTo(-7, 0); x.lineTo(0, L); x.lineTo(7, 0); x.fill(); } const t = new CanvasTexture(c), m = new Mesh(flat, new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, blending: 2, toneMapped: false })); m.scale.setScalar(r * 7); m.renderOrder = -6; g.add(m); g.userData.spin = m; add(r * 5, "#ffd890", 0.9); add(r * 2, "#fff6dc", 1); return g; }
  add(r * 9, kind === "sun" ? color : "#a9bcff", kind === "sun" ? 0.75 : 0.35); add(r * 3.6, kind === "sun" ? "#ffe2a0" : "#dfe6ff", 0.6);
  const disc = new Mesh(new SphereGeometry(r * 0.62, 24, 16), new MeshBasicMaterial({ color: kind === "sun" ? "#fffbe8" : "#f6f2df", fog: false, toneMapped: false, depthWrite: false })); disc.scale.z = 0.02; disc.renderOrder = -6; g.add(disc);
  if (kind === "moon") for (const [a, b, q] of [[-0.18, 0.12, 0.13], [0.2, -0.15, 0.17], [0.06, 0.3, 0.08]]) { const m = new Mesh(new SphereGeometry(r * q, 14, 10), new MeshBasicMaterial({ color: "#dcd8c8", fog: false, toneMapped: false, depthWrite: false })); m.scale.z = 0.02; m.position.set(a * r, b * r, 0.1); m.renderOrder = -5; g.add(m); }
  return g;
}

// ── water ──
export function water(l: Light, w: number, d: number, calm = 1) {
  const g = new PlaneGeometry(w, d, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new ShaderMaterial({
    uniforms: { uTime: time, uDeep: { value: new Color(l.waterDeep) }, uTop: { value: new Color(l.water) }, uSky: { value: new Color(l.sky[3]) }, uFar: { value: new Color(l.sky[4]) }, uSun: { value: new Color(l.rim) }, uCalm: { value: calm } }, transparent: true,
    vertexShader: "varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uTime, uCalm; uniform vec3 uDeep, uTop, uSky, uFar, uSun; varying vec3 vP;
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.7, 31.1)), dot(i + vec2(1, 0), vec2(12.7, 31.1)), dot(i + vec2(0, 1), vec2(12.7, 31.1)), dot(i + 1.0, vec2(12.7, 31.1)))) * 4375.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
      float waves(vec2 p) { return n2(p * 0.55 + vec2(uTime * 0.35, uTime * 0.2)) * 0.6 + n2(p * 1.5 - vec2(uTime * 0.5, uTime * 0.12)) * 0.28 + n2(p * 4.0 + vec2(uTime * 0.7, -uTime * 0.6)) * 0.12; }
      void main() {
        float far = length(vP - cameraPosition), k = uCalm / (1.0 + far * 0.03); vec2 q = vP.xz; float h = waves(q);
        vec3 n = normalize(vec3((h - waves(q + vec2(0.09, 0.0))) * 7.0 * k, 1.0, (h - waves(q + vec2(0.0, 0.09))) * 7.0 * k)), v = normalize(cameraPosition - vP);
        float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
        vec3 c = mix(mix(uDeep, uTop, 0.35 + 0.65 * h), mix(uSky, uFar, 0.4), clamp(f * 0.85 + 0.06, 0.0, 1.0));
        c += uSun * pow(clamp(h * 1.25 - 0.18 + n.x * 0.12, 0.0, 1.0), 9.0) * 0.55;
        c += vec3(0.9, 0.95, 1.0) * smoothstep(0.78, 0.92, h) * 0.32 * max(0.0, uCalm - 1.0);
        c = mix(c, uFar, smoothstep(40.0, 240.0, far) * 0.55);
        gl_FragColor = vec4(c, 0.96);
        #include <colorspace_fragment>
      }`,
  });
  return new Mesh(g, m);
}

// ── land ──
/** How high the ground is. It is flat where the people are. */
function heightOf(place: Place, seed: number, road: boolean) {
  const rough = place === "desert" ? 0.7 : place === "field" || place === "road" || place === "vineyard" ? 0.55 : place === "city" || place === "camp" ? 0.3 : 1.1, side = sunSide(seed);
  return (x: number, z: number) => {
    const d = road ? Math.max(Math.abs(z) * 1.05, Math.hypot(x, z) - 40) : Math.hypot(x, z * 1.05), k = Math.min(1, Math.max(0, (d - 10) / 60)), e = k * k * (3 - 2 * k);
    let h = e * rough * (4 + 6 * wobble(x * 0.024, z * 0.026, seed % 17)) + Math.min(1, d / 8) * 0.05 * wobble(x * 0.9, z * 0.8, seed % 7);
    if (d > 70) h += Math.min(1, (d - 70) / 90) * rough * (12 + 12 * wobble(x * 0.013, z * 0.012, seed % 23));
    if (place === "valley") { const u = Math.max(0, road ? Math.abs(z) - 13 : Math.abs(x + z * 0.04) - 9 - Math.max(0, -z) * 0.05) / 26, w = Math.min(1, u); h += w * w * (3 - 2 * w) * (13 + 3 * wobble(x * 0.09, z * 0.07, seed)); }
    if (place === "mountain" || place === "wilderness") { const u = Math.max(0, 1 - Math.hypot((x - side * -16) / 74, (z + 118) / 72)); h += (place === "mountain" ? 84 : 24) * Math.pow(u, 1.25) * (1 + 0.28 * wobble(x * 0.08, z * 0.07, 3) + 0.1 * wobble(x * 0.31, z * 0.27, 5)); }
    if (place === "river" || place === "garden") { const u = Math.abs(z + (place === "river" ? 6.6 : 8) + Math.sin(x * 0.16) * 1.1) / (place === "river" ? 3.4 : 1.7); if (u < 1) h -= (1 - u * u) * 0.9; }
    if (watery(place)) h = place === "shore" ? (z < -2.2 ? -Math.min(2, (-2.2 - z) * 0.16) + Math.max(0, (d - 120) / 60) * 6 * (0.8 + 0.5 * wobble(x * 0.03, 1, seed % 9)) : Math.max(0, d - 26) * 0.1) : -2 + Math.max(0, (d - 120) / 60) * 11 * (0.7 + 0.5 * wobble(x * 0.025, z * 0.02, seed % 9));
    return h;
  };
}
function land(place: Place, l: Light, seed: number, height: (x: number, z: number) => number) {
  const s = new Shape(), rings = 62, seg = 108, pos: number[] = [], idx: number[] = [], shade: number[][] = [];
  const near = tint(l.ground), mid = tint(l.near), hill = tint(l.mid), far = tint(l.far), white = tint("#f4f6fa"), sand = tint(blend(l.ground, l.key, 0.3)), wet = tint(blend(l.ground, l.deep, 0.35)), stone = tint(blend(l.mid, "#8a8078", 0.5));
  for (let i = 0; i <= rings; i++) {
    const r = i === 0 ? 0 : 0.5 * Math.pow(420, i / rings);
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r, h = height(x, z); pos.push(x, h, z);
      const e = 1.5, steep = Math.min(1, Math.hypot(height(x + e, z) - h, height(x, z + e) - h) / e), k = Math.min(1, r / 34), f = Math.min(1, Math.max(0, (r - 45) / 110)), n = wobble(x * 0.35, z * 0.4, seed % 5) * 0.5 + 0.5;
      const at = (c: number) => { let v = near[c] * (0.86 + 0.28 * n) * (1 - k) + mid[c] * (0.9 + 0.2 * n) * k; v = v * (1 - f) + (hill[c] * 0.5 + far[c] * 0.5) * f; if (steep > 0.5 && (place === "mountain" || place === "valley" || place === "wilderness")) v += (stone[c] - v) * Math.min(1, (steep - 0.5) * 1.6); if (place === "mountain" && h > 52) v += (white[c] - v) * Math.min(1, (h - 52) / 7); if (place === "road") v += (sand[c] - v) * 0.75 * Math.max(0, 1 - Math.abs(z + 0.2 + Math.sin(x * 0.12) * 0.8) / 2.1); if ((place === "shore" || place === "river" || place === "garden") && h < 0) v += (wet[c] - v) * Math.min(1, -h * 4); return v; };
      shade.push([at(0), at(1), at(2)]);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = a + seg, d = b + seg; if (i) idx.push(a, c, b); idx.push(b, c, d); }

  s.add(pos, idx, (i) => [shade[i][0], shade[i][1], shade[i][2], 0.96]);
  const m = build(s, false); m.receiveShadow = true; m.frustumCulled = false; return m;
}
/** Many of the same, scattered. */
function scatter(scene: Object3D, shape: Shape, n: number, place: (i: number) => { at: V3; size: number; turn?: number } | null, shadow = false) {
  const g = shape.geometry(), m = new InstancedMesh(g, solid(), n), q = new Quaternion(), up = new Vector3(0, 1, 0), M = new Matrix4(); let k = 0;
  for (let i = 0; i < n; i++) { const p = place(i); if (!p) continue; q.setFromAxisAngle(up, p.turn ?? 0); m.setMatrixAt(k++, M.compose(new Vector3(...p.at), q, new Vector3(p.size, p.size, p.size))); }
  m.count = k; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}

// ── buildings ──
const WALLS = ["#e2c398", "#d8b080", "#ecd6b0", "#cfa070", "#dcc0a0"];
export function house(s: Shape, w: number, h: number, d: number, seed: number, lamps: number, o: { wall?: string; dome?: boolean; door?: boolean; rich?: boolean } = {}) {
  const r = random(seed * 3 + 1), wall = o.wall ?? WALLS[seed % WALLS.length], c: Stuff = [wall, 0.95], dark: Stuff = lamps > 0.5 ? lit("#ffb04c", 1.1) : ["#3a2a24", 0.95], trim: Stuff = [mixHex(wall, "#fff4d8", 0.4), 0.95], wood: Stuff = ["#7a4c2c", 0.85];
  s.box(w, h, d, c, { at: [0, h / 2, 0], soft: 0.06, taper: 0.97 });
  if (o.dome) s.ball([w * 0.36, w * 0.32, w * 0.36], c, { at: [0, h - 0.03, 0], to: 0.5, seg: o.rich ? 28 : 14 }).turn([[w * 0.38, 0], [w * 0.39, 0.04], [w * 0.39, 0.14], [w * 0.37, 0.18]], trim, { at: [0, h - 0.02, 0], seg: o.rich ? 28 : 14, close: false });
  for (const [a, b, u, v] of [[0, d / 2 - 0.08, w, 0.16], [0, -d / 2 + 0.08, w, 0.16], [w / 2 - 0.08, 0, 0.16, d], [-w / 2 + 0.08, 0, 0.16, d]]) s.box(u * 0.98, 0.3, v * 0.98, trim, { at: [a * 0.97, h + 0.12, b * 0.97], soft: 0.04 });
  const arch = (x: number, y: number, q: number, H: number, f: Stuff) => { const p: [number, number][] = [[-q, 0], [q, 0]]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; p.push([Math.cos(a) * q, H + Math.sin(a) * q]); } s.slab(p.map(([m, n]) => [m * 1.18, n * 1.06] as [number, number]), 0.05, trim, { at: [x, y, d / 2 + 0.005] }).slab(p, 0.06, f, { at: [x, y, d / 2 + 0.012] }); };
  const dx = o.door === false ? null : (r() - 0.5) * w * 0.4;
  if (dx !== null) { arch(dx, 0, Math.min(0.5, w * 0.16), Math.min(1.5, h * 0.5), o.rich ? dark : wood); }
  for (let f = 0; f < Math.max(1, Math.floor(h / 2.4)); f++) for (const q of [-1, 0, 1]) { const x = q * w * 0.3; if (f === 0 && dx !== null && Math.abs(x - dx) < w * 0.24) continue; if (r() < 0.25) continue; arch(x, f * 2.3 + Math.min(1.35, h * 0.42), 0.19, 0.34, dark); }
  if (o.rich || r() > 0.6) for (let i = 0; i < 5; i++) s.tube([[(-0.4 + i * 0.2) * w, h - 0.28, d / 2 - 0.1], [(-0.4 + i * 0.2) * w, h - 0.28, d / 2 + 0.24]], 0.055, wood, { seg: 6 });
  if (r() > 0.55 && dx !== null) s.box(w * 0.42, 0.04, 0.9, [["#b0483c", "#4a7a9c", "#c8963c", "#6a8a50"][seed % 4], 0.92], { at: [dx, Math.min(2.25, h * 0.8), d / 2 + 0.42], rot: [0.3, 0, 0] });
}
export function tent(s: Shape, w: number, h: number, seed: number, lamps: number, c = ["#8a5a44", "#74503e", "#9a6c4c", "#a88058"][seed % 4]) {
  const d = w * 0.9, dark: Stuff = lamps > 0.5 ? lit("#c8702c", 0.55) : ["#2c1c18", 0.95], cloth: Stuff = [c, 0.96], stripe: Stuff = [mixHex(c, "#f0dcb4", 0.45), 0.96], y = (u: number, v: number) => { const a = Math.abs(u), ridge = h * (1 - 0.13 * (1 - Math.cos(v * Math.PI * 2)) * 0.5); return a < 0.62 ? ridge - (ridge - h * 0.66) * Math.pow(a / 0.62, 1.2) - 0.05 * h * Math.sin((a / 0.62) * Math.PI) : h * 0.66 * (1 - (a - 0.62) / 0.38); };
  const N = 24, M = 12, pos: number[] = [], idx: number[] = [], own: Stuff[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, v = j / M; pos.push(u * w * 0.5 * (Math.abs(u) > 0.62 ? 1.04 : 1), Math.max(0, y(u, v)), (v - 0.5) * d); own.push(Math.floor(i / 3) % 3 === 1 ? stripe : cloth); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  s.add(pos, idx, (i) => { const [q, k] = own[i] as [string, number], t = tint(q); return [t[0], t[1], t[2], k]; });
  // the open front, with the flap drawn aside
  const front: [number, number][] = []; for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1; front.push([u * w * 0.5, Math.max(0, y(u, 1) - 0.01)]); }
  s.slab([...front], 0.03, cloth, { at: [0, 0, -d / 2 + 0.05] });
  s.slab(front.filter(([a]) => a < -w * 0.12), 0.03, [mixHex(c, "#20120c", 0.12), 0.96], { at: [0, 0, d / 2 - 0.04] }).slab(front.filter(([a]) => a > w * 0.2), 0.03, [mixHex(c, "#20120c", 0.12), 0.96], { at: [0, 0, d / 2 - 0.04] });
  s.box(w * 0.7, h * 0.6, 0.04, dark, { at: [0, h * 0.3, -d * 0.2] });
  for (const a of [-1, 1]) { s.post(0.035, h * 0.68, ["#6a4428", 0.9], { at: [a * w * 0.31, 0, d / 2 + 0.02], seg: 6 }); s.tube([[a * w * 0.31, h * 0.66, d / 2], [a * w * 0.44, 0.02, d / 2 + w * 0.26]], 0.012, ["#cbb48c", 0.9], { seg: 4 }).tube([[a * w * 0.52, 0.1, d * 0.2], [a * w * 0.66, 0, d * 0.24]], 0.012, ["#cbb48c", 0.9], { seg: 4 }); }
  s.post(0.04, h * 0.99, ["#6a4428", 0.9], { at: [0, 0, d / 2 - 0.02], seg: 6 });
}
export function column(s: Shape, r: number, h: number, c: string, seg = 20, gold = true) {
  const g: Stuff = gold ? GOLD : [mixHex(c, "#ffffff", 0.3), 0.9];
  s.turn([[r, 0], [r * 0.98, h * 0.3], [r * 0.84, h]], [c, 0.75], { seg, folds: Math.max(6, seg / 2), deep: 0.035, deepTop: 0.035 });
  s.turn([[r * 1.5, 0], [r * 1.5, r * 0.4], [r * 1.25, r * 0.55], [r * 1.3, r * 0.8], [r * 1.02, r * 1.0]], g, { seg }).turn([[r * 0.86, 0], [r * 1.02, r * 0.25], [r * 0.95, r * 0.5], [r * 1.35, r * 1.3], [r * 1.5, r * 1.4], [r * 1.5, r * 1.75]], g, { at: [0, h - r * 1.75, 0], seg });
}

export interface Set3 { scene: Scene; light: Light; key: DirectionalLight; sky: Object3D | null; height: (x: number, z: number) => number; lamps: PointLight[]; tick: (t: number, scroll: number) => void }
export interface Wish { ownLight?: boolean; /** Travellers pass the land. */ road?: number; /** Keep the middle of the back free for a building. */ clear?: boolean; low?: boolean }

export function buildPlace(place: Place, l: Light, seed: number, wish: Wish = {}): Set3 {
  const scene = new Scene(), r = random(seed + 77), side = sunSide(seed), room = inside(place), day = l.time === "day", night = l.time === "night", storm = l.time === "storm", ticks: ((t: number, scroll: number) => void)[] = [], lamps: PointLight[] = [];
  scene.background = new Color(room ? "#170d1e" : l.sky[4]);
  // the great light: from the front and one side, so that faces are never dark
  const power = room ? 1.7 : day ? 3.1 : night ? 1.25 : storm ? 1.3 : 2.5, warm = night ? "#b8c4ff" : storm ? "#c4d4e4" : day ? "#ffeccc" : l.time === "dawn" ? "#ffd6ac" : "#ffb478";
  const key = new DirectionalLight(room ? "#ffd6a0" : place === "heaven" ? "#fff2d4" : warm, power);
  key.position.set(side * 5, l.time === "dawn" || l.time === "dusk" ? 5 : 9, 7); key.castShadow = true; key.shadow.mapSize.setScalar(wish.low ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, near: 0.5, far: 40 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.022; key.shadow.radius = 2.5;
  scene.add(key, key.target);
  scene.add(new HemisphereLight(room ? "#ffdcae" : night ? "#8a96e0" : storm ? "#9ab0c4" : day ? "#d4e6ff" : blend(l.sky[3], "#fff2e8", 0.5), room ? "#7a4a38" : night ? "#4a3c70" : blend(l.ground, "#ffe0b0", 0.35), room ? 1.25 : night ? 1.25 : storm ? 1.3 : day ? 1.55 : 2.2));
  // a light from behind that draws the edges
  const back = new DirectionalLight(night ? "#8ea0ff" : l.rim, room ? 0.7 : 0.95); back.position.set(-side * 5, 5, -8); scene.add(back);
  // and a little from the camera, for the faces
  const fill = new DirectionalLight(room ? "#ffe6c8" : "#fff4e6", night || storm ? 0.45 : 0.6); fill.position.set(0, 1.5, 9); scene.add(fill);
  let height = (_x: number, _z: number) => { void _x; void _z; return 0; }, dome: Object3D | null = null;
  if (!room || place === "cave") { dome = sky(scene, l, place, seed); scene.fog = new Fog(new Color(blend(l.sky[4], l.far, 0.35)), storm || night ? 22 : 32, storm ? 150 : 250); }
  if (dome) ticks.push((t) => { dome!.rotation.y = t * 0.0011; });
  if (!room && !wish.ownLight && place !== "void" && place !== "heaven" && !storm) {
    const q = night ? lamp("moon", 17) : lamp("sun", day ? 17 : 22, l.rim), a = -side * (0.13 + r() * 0.12), e = day ? 0.36 : night ? 0.33 : 0.13;
    q.position.set(Math.sin(a) * 380, Math.sin(e) * 380, -Math.cos(a) * 380); scene.add(q);
  }

  if (room) rooms(scene, place, l, seed, side, lamps, ticks);
  else if (place === "heaven") {
    const s = new Shape(), t = new Shape();
    for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = i < 34 ? 1.5 + r() * 9 : 9 + r() * 90, q = i < 34 ? 0.9 + r() * 1.2 : 3 + r() * 7; (i < 34 ? s : t).ball([q * 1.5, q * 0.62, q * 1.2], [["#fff6e6", "#ffe6d4", "#f4dcf0"][i % 3], 0.98], { at: [Math.cos(a) * d * 1.3, -q * 0.5 - (i < 34 ? 0.10 : 0) + (d > 30 ? d * 0.05 : 0), i < 34 ? Math.sin(a) * d : -13 - Math.abs(Math.sin(a)) * d], seg: 16, lumpy: 0.12, seed: i }); }
    s.turn([[120, -0.5], [120, -0.45]], ["#f6e2dc", 0.98], { seg: 30 });
    const m = build(s, false), n = build(t, false); scene.add(m, n);
    const q = new Mesh(new PlaneGeometry(220, 220), lightMaterial("#fff0c0", 0.95)); q.position.set(0, 62, -240); q.renderOrder = -6; scene.add(q);
    ticks.push((c) => { q.scale.setScalar(1 + 0.04 * Math.sin(c * 0.8)); });
  } else {
    height = heightOf(place, seed, !!wish.road);
    if (place !== "void") scene.add(land(place, l, seed, height));
    if (watery(place)) { const w = water(l, 700, place === "shore" ? 380 : 700, storm ? 2.4 : 1); w.position.set(0, place === "shore" ? -0.22 : -0.1, place === "shore" ? -192.6 : 0); scene.add(w); if (place === "shore") ticks.push((t) => { w.position.z = -192.6 + Math.sin(t * 0.6) * 0.35; }); }
    if (place === "river" || place === "garden") { const w = water(l, 300, place === "river" ? 9 : 6, 0.7); w.position.set(0, -0.26, place === "river" ? -6.6 : -8); scene.add(w); }
    const stretch = wish.road ? 36 : 0, lot = wish.road ? 2 : 1, leaf = blend(l.leaf, l.key, 0.12), spot = (near: number, far: number, wide: number): V3 => { for (let k = 0; k < 9; k++) { const z = -(near + (far - near) * Math.pow(r(), 1.5)), x = (r() * 2 - 1) * (wide + stretch + -z * 0.75), h = height(x, z); if (h < -0.05 || (wish.clear && Math.abs(x) < 7 && z > -20) || (place === "road" && Math.abs(z) < 4)) continue; return [x, h - 0.05, z]; } return [40, height(40, -30), -30]; };
    if (GREEN.has(place) || place === "road") {
      const lots = place === "garden" ? 1.9 : place === "mountain" || place === "road" ? 0.5 : 1;
      const T = [0, 1, 2].map((k) => { const s = new Shape(); if (k === 2) cypress(s, 1, seed, leaf); else tree(s, 1, seed + k, blend(leaf, k ? "#8aa040" : "#2c6a38", 0.25)); return s; });
      T.forEach((s, k) => { scatter(scene, s, Math.round((k === 2 ? 16 : 26) * lots * lot), () => ({ at: spot(9, 95, 9), size: (k === 2 ? 4.6 : 3.6) * (0.75 + r() * 0.6), turn: r() * 6 }), true); });
      const b = new Shape(); bush(b, 1, seed, leaf); scatter(scene, b, Math.round(22 * lots), () => ({ at: spot(4.5, 26, 6), size: 0.5 + r() * 0.6, turn: r() * 6 }), true);
    }
    if (GREEN.has(place)) {
      const s = new Shape(); grass(s, 0.2, blend(l.leaf, l.ground, 0.3)); const n = (wish.low ? 620 : 1100) * lot;
      scatter(scene, s, n, () => { const z = 4.6 - 17 * Math.pow(r(), 0.8), x = (r() * 2 - 1) * (4 + stretch + (5 - z) * 0.55), h = height(x, z); return h < -0.08 ? null : { at: [x, h - 0.01, z], size: 0.6 + r() * 0.8, turn: r() * 6 }; });
      if (["garden", "field", "hills", "valley"].includes(place)) ["#f4f0e4", "#e8788a", "#f0c850"].forEach((c, k) => { const f = new Shape(); flower(f, 0.24, c); scatter(scene, f, place === "garden" ? 34 : 12, () => { const z = 3 - 11 * r(), x = (r() * 2 - 1) * (4 + stretch + (5 - z) * 0.5), h = height(x, z); return h < -0.05 ? null : { at: [x, h, z], size: 0.7 + r() * 0.6, turn: r() * 6 + k }; }); });
    } else if (place !== "sea" && place !== "lake" && place !== "void") {
      const s = new Shape(); rock(s, 0.12, seed, blend(l.ground, "#6a5a50", 0.4)); scatter(scene, s, 90 * lot, () => { const z = 4 - 18 * Math.pow(r(), 0.8), x = (r() * 2 - 1) * (4 + stretch + (5 - z) * 0.55), h = height(x, z); return h < -0.08 ? null : { at: [x, h - 0.02, z], size: 0.25 + r() * r() * 2, turn: r() * 6 }; }, true);
      const g = new Shape(); grass(g, 0.2, blend("#a89a58", l.shade, l.dim)); scatter(scene, g, 60, () => { const z = 3 - 14 * r(), x = (r() * 2 - 1) * (4 + stretch + (5 - z) * 0.55), h = height(x, z); return h < 0 ? null : { at: [x, h - 0.01, z], size: 0.6 + r() * 0.7, turn: r() * 6 }; });
    }
    if (["wilderness", "mountain", "valley", "desert", "river", "hills"].includes(place)) { const s = new Shape(); rock(s, 1, seed + 2, blend(l.mid, "#94887c", 0.5)); scatter(scene, s, place === "wilderness" ? 34 : place === "mountain" ? 24 : 9, () => ({ at: spot(6, 60, 7), size: 0.4 + r() * 1.5, turn: r() * 6 }), true); }
    if (["shore", "desert", "city", "river", "road", "lake"].includes(place) || (place === "camp" && r() > 0.4)) { const s = new Shape(); palm(s, 1, seed); scatter(scene, s, place === "desert" ? 5 : 9, () => { const p = spot(place === "shore" ? 200 : 9, place === "shore" ? 201 : 40, 8); if (place === "shore") return { at: [(r() < 0.5 ? -1 : 1) * (7 + r() * 9), 0, 1 - r() * 3], size: 5 + r() * 2, turn: r() * 6 }; return { at: p, size: 4.6 + r() * 2.4, turn: r() * 6 }; }, true); }
    if (place === "vineyard") { const s = new Shape(); vineRow(s, seed); scatter(scene, s, 40, (i) => { const row = Math.floor(i / 8), x = ((i % 8) - 3.5) * 2.5 + (row % 2) * 0.9; return { at: [x, height(x, -4.5 - row * 2.6), -4.5 - row * 2.6], size: 1 }; }, true); }
    if (place === "field") { const s = new Shape(); wheat(s, 0.8, seed); scatter(scene, s, wish.low ? 500 : 900, () => { const z = -4.6 - 13 * r(), x = (r() * 2 - 1) * (7 - z * 0.7); return { at: [x, height(x, z) - 0.03, z], size: 0.9 + r() * 0.4, turn: r() * 6 }; }); }
    if (place === "city") {
      const s = new Shape(); let k = 0;
      for (const [z, n, big] of [[-11, 7, 1], [-17, 9, 1.15], [-25, 11, 1.4], [-36, 13, 1.8]] as const) for (let i = 0; i < n; i++) { const w = (2.6 + r() * 1.6) * big, x = (i - (n - 1) / 2) * 4.1 * big + (r() - 0.5) * 1.4; if (wish.clear && z > -20 && Math.abs(x) < 6.4) { k++; continue; } s.put({ at: [x, height(x, z) - 0.1, z + r() * 1.6], rot: [0, (r() - 0.5) * 0.35, 0] }, () => house(s, w, (2.5 + r() * 2.6) * big, 3 * big, seed + k++, l.lamps, { dome: r() > 0.7 })); }
      if (!wish.clear) for (const q of [-1, 1]) s.put({ at: [q * 6.8, 0, -3.4], rot: [0, -q * 0.9, 0] }, () => house(s, 3.6, 3.1, 3, seed + 40 + q, l.lamps, {}));
      scene.add(build(s));
    }
    if (place === "camp") { const s = new Shape(); for (let i = 0; i < 17; i++) { const row = Math.floor(i / 5), z = -8 - row * 6 - r() * 2, x = ((i % 5) - 2) * (5.2 + row * 1.3) + (r() - 0.5) * 2 + (row % 2) * 2; if (wish.clear && Math.abs(x) < 4 && row < 1) continue; s.put({ at: [x, height(x, z) - 0.03, z], rot: [0, (r() - 0.5) * 0.7, 0] }, () => tent(s, 3.4 + r(), 2.1 + r() * 0.5, seed + i, l.lamps)); } scene.add(build(s)); }
  }

  if (!room && place !== "void") { const d = sparks({ n: 26, size: [5, 3.4, 3], dot: [0.035, 0.035], speed: 0.09, colors: [l.rim], alpha: 0.6, kind: "spark", seed }); scene.add(d); }
  scene.traverse((o) => { o.matrixAutoUpdate = true; });
  return { scene, light: l, key, sky: dome, height, lamps, tick: (t, scroll) => { for (const f of ticks) f(t, scroll); } };
}

function vineRow(s: Shape, seed: number) {
  const r = random(seed + 4), wood: Stuff = ["#6a4630", 0.95];
  for (const a of [-1, 1]) s.post(0.035, 1.15, wood, { at: [a * 1.1, 0, 0], seg: 6 });
  s.tube([[-1.2, 0.95, 0], [1.2, 0.95, 0]], 0.012, wood, { seg: 4 }).tube([[0, 0, 0], [0.05, 0.5, 0], [-0.3, 0.92, 0], [-1, 0.96, 0]], [0.05, 0.04, 0.025, 0.012], wood, { round: 3, seg: 6 }).tube([[0.05, 0.5, 0], [0.4, 0.9, 0], [1, 0.97, 0]], [0.035, 0.022, 0.01], wood, { round: 3, seg: 6 });
  s.sway(0.02, () => { for (let i = 0; i < 16; i++) s.ball([0.17, 0.13, 0.15], [mixHex("#4c8a3a", "#b8cc60", r() * 0.5), 0.95], { at: [-1.1 + i * 0.147, 0.92 + (r() - 0.5) * 0.24, (r() - 0.5) * 0.2], seg: 8, lumpy: 0.3, seed: i }); });
  for (let i = 0; i < 6; i++) grapes(s, [-0.95 + i * 0.38, 0.78, 0.14], 0.9);
}
export function grapes(s: Shape, at: V3, k = 1, c = "#6a2f88") { for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) s.ball(0.036 * k, [c, 0.3], { at: [at[0] + (i - (3 - row) / 2) * 0.055 * k, at[1] - row * 0.052 * k, at[2] + (i % 2) * 0.03 * k], seg: 8 }); }

function rooms(scene: Scene, place: Place, l: Light, seed: number, side: number, lamps: PointLight[], ticks: ((t: number, s: number) => void)[]) {
  const s = new Shape(), r = random(seed + 31), holy = place === "temple", royal = place === "palace", jail = place === "prison", cave = place === "cave", dayish = l.time !== "night" && l.time !== "storm";
  const glowAt = (at: V3, power: number, size = 1.6, color = "#ffb45e") => { const p = new PointLight(color, power, 14, 1.6); p.position.set(...at); scene.add(p); lamps.push(p); const m = new Mesh(new PlaneGeometry(1, 1), lightMaterial(color, 0.75)); m.scale.setScalar(size); m.position.set(at[0], at[1], at[2] + 0.12); m.renderOrder = 4; scene.add(m); const f = flames(0.035, 0.16, seed + at[0] * 10, 16); f.position.set(at[0], at[1] - 0.03, at[2]); scene.add(f); const n = lamps.length; ticks.push((t) => { const q = 1 + 0.08 * Math.sin(t * 9 + n) + 0.05 * Math.sin(t * 15.7 + n * 2); p.intensity = power * q; m.scale.setScalar(size * q); }); };
  if (cave) {
    // a round mouth of rock, looking out
    const c = "#6a5566"; for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283 * 3, ring = Math.floor(i / 20), R = 4.6 + ring * 0.7, x = Math.cos(a) * R * 1.05, y = 1.9 + Math.sin(a) * R * 0.78, q = 1.15 + r() * 0.6; if (y < -0.5) continue; s.ball([q, q * 0.95, q * 1.3], [mixHex(c, "#2c2030", ring * 0.2 + r() * 0.3), 0.98], { at: [x, y, -4.4 + ring * 2.9], seg: 14, lumpy: 0.24, seed: i }); }
    s.box(60, 0.2, 30, ["#74605e", 0.98], { at: [0, -0.1, -4] });
    for (let i = 0; i < 16; i++) rock2(s, [(r() * 2 - 1) * 5, 0, -3.6 + r() * 3], 0.12 + r() * 0.24, i);
    scene.add(build(s)); glowAt([side * -2.9, 1.2, -2.6], 9, 2); return;
  }
  const W = holy || royal ? 17 : jail ? 9 : 10.5, D = holy ? 9 : royal ? 7.5 : 4.4, H = holy || royal ? 7.6 : jail ? 4 : 3.9;
  const wall = holy ? "#b08050" : royal ? "#a05a50" : jail ? "#6c6474" : "#b88058", wood: Stuff = ["#5a3524", 0.88];
  // behind the stones, so that no gap shows the night
  s.box(W + 2, H + 1, 0.1, [mixHex(wall, "#20101c", 0.6), 0.98], { at: [0, H / 2, -D - 0.45] });
  // the floor
  const tile = holy || royal ? 1.15 : 0; s.box(W + 6, 0.2, 24, [mixHex(l.ground, holy || royal ? "#d8a878" : "#a87850", 0.35), holy || royal ? 0.5 : 0.95], { at: [0, -0.1, 4] });
  if (tile) for (let i = -8; i <= 8; i++) for (let k = 0; k < 13; k++) if ((i + k) % 2 === 0) s.box(tile * 0.98, 0.02, tile * 0.98, [mixHex(l.ground, royal ? "#5a2028" : "#4a2c2c", 0.4), 0.42], { at: [i * tile, 0.001, -D + 0.6 + k * tile], soft: 0.005 });
  if (!tile) for (let i = 0; i < 70; i++) s.box(0.16 + r() * 0.2, 0.012, 0.012, ["#d0a860", 0.95], { at: [(r() * 2 - 1) * 4.5, 0.006, -D + 0.3 + r() * 7], rot: [0, r() * 3, 0], soft: 0.003 });
  if (royal) { s.box(2.5, 0.02, 14, ["#a02a40", 0.96], { at: [0, 0.012, 2] }); for (const q of [-1, 1]) s.box(0.12, 0.022, 14, ["#e0a840", 0.6], { at: [q * 1.13, 0.014, 2] }); }
  // walls of stones, with a window
  const win = holy ? null : { x: side * (jail ? 2.2 : royal ? 5.6 : 2.7), y: jail ? 2.7 : royal ? 2.6 : 1.55, w: jail ? 0.8 : royal ? 1.5 : 1.1, h: jail ? 0.75 : royal ? 2.4 : 1.45 };
  const sh = holy || royal ? 0.62 : 0.42, sw = sh * 2.1, rows = Math.ceil(H / sh);
  const course = (len: number, at: (u: number, y: number, c: Stuff, w: number) => void) => { for (let k = 0; k < rows; k++) for (let u = -len / 2 + (k % 2) * sw * 0.5; u < len / 2; u += sw) at(u + sw / 2, k * sh + sh / 2, [mixHex(wall, r() > 0.5 ? "#f0cc94" : "#4a2c34", r() * 0.22), 0.96], sw); };
  course(W, (u, y, c, w) => { if (win && Math.abs(u - win.x) < win.w / 2 + w * 0.32 && y > win.y - 0.1 && y < win.y + win.h) return; s.box(w - 0.02, sh - 0.02, 0.4, c, { at: [u, y, -D - 0.2], soft: 0.03 }); });
  for (const q of [-1, 1]) course(12, (u, y, c, w) => { s.box(0.4, sh - 0.02, w - 0.02, c, { at: [q * (W / 2 + 0.2), y, -D + 6 + u], soft: 0.03 }); });
  if (win) {
    const pane = new Mesh(new PlaneGeometry(win.w + 0.7, win.h + 0.5), new MeshBasicMaterial({ map: skyTexture(l, place, seed), toneMapped: false })); const uv = pane.geometry.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.3 + uv.getX(i) * 0.05, 0.12 + uv.getY(i) * 0.3); pane.position.set(win.x, win.y + win.h / 2, -D - 0.36); scene.add(pane);
    const f = jail ? (["#3a3440", 0.95] as Stuff) : wood; s.box(win.w + 0.34, 0.14, 0.5, f, { at: [win.x, win.y - 0.06, -D - 0.14] }).box(win.w + 0.34, 0.14, 0.5, f, { at: [win.x, win.y + win.h + 0.05, -D - 0.14] }); for (const q of [-1, 1]) s.box(0.14, win.h + 0.2, 0.5, f, { at: [win.x + q * (win.w / 2 + 0.1), win.y + win.h / 2, -D - 0.14] });
    if (jail) for (let i = 0; i < 4; i++) s.post(0.03, win.h, ["#38343e", -0.5], { at: [win.x + (i - 1.5) * win.w * 0.26, win.y, -D - 0.1], seg: 8 }); else s.box(0.06, win.h, 0.08, f, { at: [win.x, win.y + win.h / 2, -D - 0.16] }).box(win.w, 0.06, 0.08, f, { at: [win.x, win.y + win.h * 0.5, -D - 0.16] });
    if (dayish) { const q = new Mesh(new PlaneGeometry(1, 1), lightMaterial(l.rim, 0.34)); q.scale.set(win.w * 5, win.h * 5, 1); q.position.set(win.x, win.y + win.h / 2, -D + 0.2); scene.add(q); const p = new PointLight(l.rim, royal ? 26 : 9, 12, 1.5); p.position.set(win.x * 0.9, win.y + 0.5, -D + 1); scene.add(p); shaft(scene, [win.x, win.y + win.h * 0.7, -D + 0.05], [-win.x * 0.25, 0, -0.4], win.w * 0.8, l.rim, 0.13); }
  }
  if (holy || royal) {
    const c = holy ? "#c89058" : "#b06c5c"; for (const q of [-1, 1]) for (const [a, z] of [[3.4, -D + 1.1], [6.6, -D + 1.1], [6.6, -D + 4.6]] as const) s.put({ at: [q * a, 0, z] }, () => column(s, 0.34, H, c, 22)); s.box(W, 0.5, 0.8, [mixHex(wall, "#3a1c1c", 0.3), 0.9], { at: [0, H - 0.2, -D + 1.1] }).box(W, 0.09, 0.84, GOLD, { at: [0, H - 0.46, -D + 1.12] });
    for (const q of [-1, 1]) { curtain(s, q * 5, 1.3, H - 0.5, -D + 0.35, royal ? "#8a2036" : "#5a3a8a"); s.post(0.05, 1.5, GOLD, { at: [q * 3.0, 0, -D + 2.0] }).turn([[0.22, 0], [0.2, 0.04], [0.06, 0.1], [0.05, 0.2]], GOLD, { at: [q * 3.0, 0, -D + 2.0], seg: 16 }).turn([[0.04, 0], [0.16, 0.08], [0.19, 0.14], [0.17, 0.14]], GOLD, { at: [q * 3.0, 1.46, -D + 2.0], seg: 16 }); }
    if (holy) { veil(s, 3.9, 5.4, -D + 0.25); s.box(6.4, 0.18, 2.2, ["#d8b080", 0.7], { at: [0, 0.09, -D + 0.9] }).box(5.4, 0.18, 1.6, ["#e0bc8c", 0.7], { at: [0, 0.27, -D + 0.7] }); }
  } else {
    for (let i = -3; i <= 3; i++) s.box(0.2, 0.24, 9, wood, { at: [i * 1.55, H - 0.05, -D + 4.2], soft: 0.03 }); s.box(W, 0.2, 0.26, wood, { at: [0, H - 0.28, -D + 0.15] });
    if (!jail) { const b = -side * 2.6; s.box(1.5, 0.08, 0.32, wood, { at: [b, 1.62, -D + 0.2] }); [["#a8583a", 0.10, 0.26], ["#c98a4a", 0.12, 0.2], ["#8a4a38", 0.09, 0.3], ["#5a7a8a", 0.1, 0.18]].forEach(([c, w, h], i) => jar(s, [b - 0.55 + i * 0.36, 1.66, -D + 0.2], w as number, h as number, c as string)); jar(s, [-side * 4.2, 0, -D + 0.7], 0.32, 0.85, "#b06a42"); jar(s, [-side * 3.55, 0, -D + 0.55], 0.24, 0.6, "#c48a58"); s.box(1.9, 0.03, 1.2, ["#9a4038", 0.97], { at: [side * 2.4, 0.015, -D + 1.6], rot: [0, 0.1, 0] }); for (const q of [-0.7, 0, 0.7]) s.box(0.12, 0.034, 1.2, ["#e0b870", 0.97], { at: [side * 2.4 + q, 0.016, -D + 1.6], rot: [0, 0.1, 0] }); }
    else for (const q of [-1, 1]) s.tube([[q * 2.9, 2.2, -D + 0.05], [q * 2.95, 1.8, -D + 0.15], [q * 2.8, 1.3, -D + 0.12]], 0.03, ["#4a4650", -0.5], { round: 3, seg: 6 });
  }
  const m = build(s); m.castShadow = false; scene.add(m);
  const k = 0.45 + 0.55 * l.lamps; if (holy || royal) for (const q of [-1, 1]) glowAt([q * 3.0, 1.68, -D + 2.0], 15 * k, 1.9); else glowAt([-side * (jail ? 3.2 : 1.6), jail ? 2.1 : 1.78, -D + 0.32], 8 * k, 1.5);
}
const rock2 = (s: Shape, at: V3, size: number, seed: number) => s.put({ at }, () => rock(s, size, seed, "#6a5a62"));
export function jar(s: Shape, at: V3, w: number, h: number, c: string, handles = true) { s.turn([[w * 0.5, 0], [w * 0.95, h * 0.3], [w, h * 0.52], [w * 0.75, h * 0.76], [w * 0.42, h * 0.88], [w * 0.5, h], [w * 0.4, h * 0.985]], [c, 0.6], { at, seg: 20, smooth: 3, close: true }).turn([[w * 1.0, 0], [w * 1.015, h * 0.05]], [mixHex(c, "#f0d8a8", 0.5), 0.6], { at: [at[0], at[1] + h * 0.5, at[2]], seg: 20, close: false }); if (handles) for (const q of [-1, 1]) s.tube([[at[0] + q * w * 0.45, at[1] + h * 0.93, at[2]], [at[0] + q * w * 0.95, at[1] + h * 0.88, at[2]], [at[0] + q * w * 0.86, at[1] + h * 0.68, at[2]]], w * 0.09, [c, 0.6], { round: 4, seg: 6 }); }
function curtain(s: Shape, x: number, w: number, h: number, z: number, c: string) { const n = 40, pos: number[] = [], idx: number[] = []; for (let j = 0; j <= 10; j++) for (let i = 0; i <= n; i++) { const u = i / n - 0.5, v = j / 10, pinch = 1 - 0.45 * Math.exp(-Math.pow((v - 0.35) / 0.2, 2)); pos.push(x + u * w * pinch, v * h, z + 0.08 * Math.sin(u * 40)); } for (let j = 0; j < 10; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } const t = tint(c); s.add(pos, idx, () => [t[0], t[1], t[2], 0.95]); }
function veil(s: Shape, w: number, h: number, z: number) { const n = 60, m = 20, pos: number[] = [], idx: number[] = [], cs = ["#6a3aa0", "#9a2e4c", "#3a4aa8"].map((c) => tint(c)), g = tint("#e8b450"); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) pos.push((i / n - 0.5) * w, (j / m) * h + 0.3, z + 0.07 * Math.sin(i * 0.9)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } s.add(pos, idx, (i) => { const j = Math.floor(i / (n + 1)), c = j % 5 === 0 ? g : cs[Math.floor(j / 5) % 3]; return [c[0], c[1], c[2], j % 5 === 0 ? 0.4 : 0.92]; }); s.tube([[-w / 2 - 0.3, h + 0.34, z], [w / 2 + 0.3, h + 0.34, z]], 0.06, GOLD); }

/** A shaft of light through the air. */
export function shaft(scene: Object3D, from: V3, to: V3, w: number, color: string, a: number) {
  const g = new PlaneGeometry(1, 1, 1, 8), p = g.getAttribute("position"), c = new Float32Array(p.count * 4), k = new Color(color), A = new Vector3(...from), B = new Vector3(...to), d = new Vector3().subVectors(B, A), n = new Vector3(d.y, -d.x, 0).normalize();
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = 0.5 - p.getY(i), q = A.clone().addScaledVector(d, v).addScaledVector(n, u * w * (1 + v * 1.4)); p.setXYZ(i, q.x, q.y, q.z); c.set([k.r, k.g, k.b, 1 - v * v], i * 4); }
  g.setAttribute("color", new BufferAttribute(c, 4));
  const t = beamMap(); const m = new Mesh(g, new MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, opacity: a, blending: 2, depthWrite: false, side: 2, fog: false, toneMapped: false })); m.renderOrder = 6; scene.add(m); return m;
}
let beamTexture: CanvasTexture | null = null;
function beamMap() { if (beamTexture) return beamTexture; const c = document.createElement("canvas"); c.width = 64; c.height = 4; const x = c.getContext("2d")!, g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, "#000"); g.addColorStop(0.5, "#fff"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, 64, 4); beamTexture = new CanvasTexture(c); beamTexture.userData.shared = true; return beamTexture; }

