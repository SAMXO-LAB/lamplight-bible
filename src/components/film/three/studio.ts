import { DoubleSide, Mesh, MeshStandardMaterial, MeshBasicMaterial, AdditiveBlending, CanvasTexture, NeutralToneMapping, PCFShadowMap, SRGBColorSpace, WebGLRenderer, type Camera, type Object3D, type Scene, type Texture } from "three";
import type { Shape } from "./shape";

/**
 * One 3D renderer serves the film and every still on the page: phones allow only a few of them.
 * It draws out of sight, and the picture is then copied to the canvas that is shown.
 */
let gl: WebGLRenderer | null = null, broken = false;

/** Without a graphics chip the browser would draw 3D far too slowly, unless a tester asks for it (localStorage "bc-film-3d" = "on"). */
export const insisted = () => { try { return localStorage.getItem("bc-film-3d") === "on"; } catch { return false; } };

function renderer() {
  if (gl || broken) return gl;
  try {
    gl = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !insisted() });
    gl.toneMapping = NeutralToneMapping; gl.toneMappingExposure = 1.1; gl.outputColorSpace = SRGBColorSpace;
    gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap;
    gl.setPixelRatio(1);
    gl.domElement.addEventListener("webglcontextlost", (e) => e.preventDefault());
  } catch { broken = true; }
  return gl;
}
/** Whether this device can draw the films in 3D. */
export const has3D = () => typeof document !== "undefined" && !!renderer();

/** Draws a scene and gives the canvas it is on, good until the next one is drawn. */
export function shoot(scene: Scene, camera: Camera, w: number, h: number): HTMLCanvasElement | null {
  const r = renderer();
  if (!r || r.getContext().isContextLost()) return null;
  const c = r.domElement;
  if (c.width !== w || c.height !== h) r.setSize(w, h, false);
  r.render(scene, camera);
  return c;
}
/** Has the graphics chip get everything in a scene ready, so that its first picture is not late. */
export function warm(scene: Scene, camera: Camera) { renderer()?.compile(scene, camera); }
export const studioCanvas = () => renderer()?.domElement ?? null;

/** Seconds, for whatever moves in the wind. */
export const time = { value: 0 };
/** The colour that catches the edges of people and things. */
export const rim = { value: [1, 0.8, 0.6] as [number, number, number] };

/** Cloth, skin, wood, stone and metal in one material: the fourth part of the colour says which (shape.ts). */
export const solid = (() => {
  let m: MeshStandardMaterial | null = null;
  return () => {
    if (m) return m;
    m = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: DoubleSide, shadowSide: DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time; s.uniforms.uRim = rim;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float sway; uniform float uTime; varying vec3 vAt;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position; if (sway > 0.0) { vec4 o = vec4(position, 1.0);\n#ifdef USE_INSTANCING\no = instanceMatrix * o;\n#endif\no = modelMatrix * o; transformed.x += sin(uTime * 1.3 + o.x * 0.6 + o.z * 0.9) * sway; transformed.z += cos(uTime * 1.05 + o.x * 0.8) * sway * 0.6; }");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vAt; uniform vec3 uRim;
          float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
          float grain(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace("#include <color_fragment>", "float stuff = vColor.a; diffuseColor.rgb *= vColor.rgb;\nif (stuff >= 0.0) { float g = grain(vAt * 7.0) * 0.6 + grain(vAt * 31.0) * 0.4; diffuseColor.rgb *= 1.0 + (g - 0.5) * 0.22 * smoothstep(0.45, 0.9, stuff) * smoothstep(60.0, 8.0, length(vViewPosition)); }")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = min(abs(stuff), 1.0);")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = stuff < 0.0 ? 1.0 : 0.0;")
        // the light of the scene along every edge, and what glows by itself
        .replace("#include <emissivemap_fragment>", "float edge = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);\ntotalEmissiveRadiance += uRim * edge * 0.22 * (0.35 + diffuseColor.rgb) + vColor.rgb * max(0.0, stuff - 1.0);\n// light goes a little way into skin (its roughness is SKIN)\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.17, 0.09, 0.07) * (1.0 - smoothstep(0.003, 0.012, abs(stuff - 0.55)));");
    };
    return m;
  };
})();

export function build(s: Shape, shadow = true) {
  const m = new Mesh(s.geometry(), solid());
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}

let soft: Texture | null = null;
/** A round, soft light. */
export function glowMap() {
  if (soft) return soft;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.45)"); g.addColorStop(0.6, "rgba(255,255,255,.1)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  soft = new CanvasTexture(c); return soft;
}
export const lightMaterial = (color: string, opacity = 1) => new MeshBasicMaterial({ color, map: glowMap(), transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false });

/** Gives back what a scene holds on the graphics chip. */
export function discard(o: Object3D) {
  o.traverse((q) => {
    const m = q as Mesh;
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
    for (const k of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) if (k !== solid() && !k.userData.shared) { const map = (k as MeshBasicMaterial).map; if (map && map !== soft && !map.userData.shared) map.dispose(); k.dispose(); }
  });
}
