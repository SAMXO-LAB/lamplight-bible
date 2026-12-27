import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial, Vector2, type ColorRepresentation } from "three";
import { random } from "../painted/brush";
import { time } from "./studio";

/** Everything made of many small lights: flames, smoke, sparks and stars. The graphics chip moves them by itself. */
export const view = { value: new Vector2(1280, 720) };

export interface Cloud {
  n: number;
  /** Half the width, the height and half the depth they fill, in metres. */
  size: [number, number, number];
  /** How large one is, in metres, at birth and at the end. */
  dot: [number, number];
  /** Lives a second. */
  speed: number;
  colors: ColorRepresentation[];
  alpha: number;
  /** flame: rises and narrows; smoke: rises and spreads; spark: drifts; star: stays and twinkles. */
  kind: "flame" | "smoke" | "spark" | "star";
  seed?: number;
}

export function sparks(c: Cloud) {
  const g = new BufferGeometry(), r = random((c.seed ?? 1) * 31 + 5), p = new Float32Array(c.n * 3), q = new Float32Array(c.n * 4);
  for (let i = 0; i < c.n; i++) {
    if (c.kind === "flame" || c.kind === "smoke") { const a = r() * Math.PI * 2, d = Math.sqrt(r()); p.set([Math.cos(a) * d * c.size[0], 0, Math.sin(a) * d * c.size[2]], i * 3); }
    else p.set([(r() * 2 - 1) * c.size[0], r() * c.size[1], (r() * 2 - 1) * c.size[2]], i * 3);
    q.set([r(), 0.6 + r() * 0.8, r(), r()], i * 4);
  }
  g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("own", new BufferAttribute(q, 4));
  const cols = [0, 1, 2].map((i) => new Color(c.colors[Math.min(i, c.colors.length - 1)]));
  const m = new ShaderMaterial({
    uniforms: { uTime: time, uView: view, uSize: { value: c.size }, uDot: { value: c.dot }, uSpeed: { value: c.speed }, uAlpha: { value: c.alpha }, c0: { value: cols[0] }, c1: { value: cols[1] }, c2: { value: cols[2] } },
    transparent: true, depthWrite: false, blending: c.kind === "smoke" ? NormalBlending : AdditiveBlending,
    vertexShader: `attribute vec4 own; uniform float uTime, uSpeed; uniform vec3 uSize; uniform vec2 uDot, uView; varying float vLife; varying float vOwn;
      void main() {
        float k = fract(own.x + uTime * uSpeed * own.y); vec3 p = position; float size = mix(uDot.x, uDot.y, k); vLife = k; vOwn = own.z;
        ${c.kind === "flame" ? "p.xz *= 1.0 - 0.75 * k; p.y += k * uSize.y * (0.55 + 0.45 * own.z) * (1.0 - 0.45 * length(position.xz) / max(uSize.x, 0.001)); p.x += sin(uTime * 4.0 + own.w * 20.0) * 0.12 * uSize.x * k; size *= 0.7 + 0.6 * own.w;"
        : c.kind === "smoke" ? "p.xz *= 1.0 + 1.4 * k; p.y += k * uSize.y; p.x += sin(uTime * 0.7 + own.w * 9.0) * 0.4 * uSize.x * k;"
        : c.kind === "spark" ? "p.y = mod(p.y + uTime * uSpeed * own.y, uSize.y); p.x += sin(uTime * 0.5 + own.w * 20.0) * 0.5; p.z += cos(uTime * 0.4 + own.w * 14.0) * 0.4; vLife = p.y / uSize.y; size = uDot.x * (0.5 + own.w);"
        : "vLife = 0.5; size = uDot.x * (0.4 + own.w * own.w * 1.8); vOwn = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (0.7 + own.z * 1.8) + own.x * 40.0), 2.0);"}
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = max(1.5, size * length(modelMatrix[1].xyz) * projectionMatrix[1][1] * uView.y * 0.5 / max(0.1, -mv.z));
      }`,
    fragmentShader: `uniform vec3 c0, c1, c2; uniform float uAlpha; varying float vLife; varying float vOwn;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
        vec3 c = vLife < 0.5 ? mix(c0, c1, vLife * 2.0) : mix(c1, c2, vLife * 2.0 - 1.0);
        float a = ${c.kind === "star" ? "exp(-d * d * 5.0) * vOwn" : c.kind === "flame" ? "(1.0 - d * d) * smoothstep(0.0, 0.12, vLife) * (1.0 - vLife) " : c.kind === "smoke" ? "(1.0 - d) * sin(vLife * 3.14159)" : "exp(-d * d * 4.0) * sin(vLife * 3.14159)"};
        gl_FragColor = vec4(c, a * uAlpha);
        #include <colorspace_fragment>
      }`,
  });
  const o = new Points(g, m); o.frustumCulled = false; o.renderOrder = c.kind === "star" ? 0 : 5;
  return o;
}

/** A fire of this height in metres. */
export const flames = (w: number, h: number, seed = 1, n = 90) => sparks({ n, size: [w, h, w * 0.7], dot: [Math.max(w, h * 0.3) * 0.75, h * 0.10], speed: 0.95, colors: ["#ffb040", "#ff5c0c", "#a01804"], alpha: 0.34, kind: "flame", seed });
export const smoke = (w: number, h: number, seed = 1, color = "#5a5058", n = 26) => sparks({ n, size: [w, h, w], dot: [w * 0.9, w * 2.6], speed: 0.13, colors: [color], alpha: 0.5, kind: "smoke", seed });
