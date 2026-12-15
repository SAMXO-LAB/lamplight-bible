/**
 * Cinematic lighting for cartoon scenes: atmospheric haze, light shafts from the sun or a window,
 * floating dust in the light, directional colour grading and a ground shadow.
 * Everything is deterministic from the scene seed, so server and client render the same SVG.
 */
import type { Place, Time } from "./vocab";
import { SKIES, rng } from "./palette";
import { W, H, HORIZON, isInterior } from "./Backdrop";

/** Same position SkyLayer gives the sun (its first random draw). */
export function sunPos(seed: number, time: Time) {
  const r = rng(seed + 1);
  const x = 200 + r() * 800;
  const y = time === "day" ? 120 : time === "night" ? 110 : HORIZON - 40;
  return { x, y };
}

const WINDOW_PLACES = new Set<Place>(["house", "palace"]);

/** Haze over the far distance; drawn right after the backdrop. */
export function Haze({ place, time, uid }: { place: Place; time: Time; uid: string }) {
  if (isInterior(place) || place === "void") return null;
  const sky = SKIES[time];
  const strength = time === "night" ? 0.35 : time === "storm" ? 0.6 : 0.5;
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-haze`} gradientUnits="userSpaceOnUse" x1="0" y1={HORIZON - 200} x2="0" y2={HORIZON + 110}>
          <stop offset="0" stopColor={sky.low} stopOpacity="0" />
          <stop offset="0.62" stopColor={sky.low} stopOpacity={strength} />
          <stop offset="1" stopColor={sky.low} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${uid}-haze)`} />
    </>
  );
}

/** Light and grade over the finished scene; drawn after the characters and effects. */
export function Cinema({ place, time, seed, uid, sunVisible }: { place: Place; time: Time; seed: number; uid: string; sunVisible: boolean }) {
  const r = rng(seed + 211);
  const interior = isInterior(place);
  const sky = SKIES[time];
  const lit = time === "dawn" || time === "day" || time === "dusk";
  const warm = time === "dusk" ? "#ffb072" : time === "dawn" ? "#ffcf9a" : "#fff1cf";

  // where the key light comes from
  let src = { x: 600, y: -60 };
  let shafts: "sun" | "window" | "skylight" | null = null;
  if (!interior && lit && place !== "void" && sunVisible) {
    src = sunPos(seed, time);
    shafts = "sun";
  } else if (interior && time !== "night" && WINDOW_PLACES.has(place)) {
    src = { x: 885, y: 240 };
    shafts = "window";
  } else if (place === "temple" && time !== "night") {
    src = { x: 600, y: -60 };
    shafts = "skylight";
  } else if (interior && time === "night") {
    src = { x: 900, y: 240 };
  }
  const fromRight = src.x > 600;

  const beams =
    shafts === "sun"
      ? Array.from({ length: 7 }, (_, i) => {
          // a high sun throws beams down through the air; a low sun fans crepuscular rays up across the sky
          const high = time === "day";
          const a = high ? ((i - 3) / 3) * 26 + (fromRight ? 5 : -5) + (r() - 0.5) * 6 : 180 + ((i - 3) / 3) * 78 + (r() - 0.5) * 8;
          const w = high ? 2.5 + r() * 3 : 1.2 + r() * 2.6;
          const len = 900;
          const t1 = ((a - w) * Math.PI) / 180, t2 = ((a + w) * Math.PI) / 180;
          // beams fall downward and away from the sun
          // rounded so the server and the browser print the same numbers (no hydration mismatch)
          const f = (v: number) => v.toFixed(1);
          return `M${src.x} ${src.y} L${f(src.x + Math.sin(t1) * len)} ${f(src.y + Math.cos(t1) * len)} L${f(src.x + Math.sin(t2) * len)} ${f(src.y + Math.cos(t2) * len)} Z`;
        })
      : shafts === "window"
        ? ["M800 150 L860 150 L560 675 L330 675 Z", "M880 150 L970 150 L740 675 L590 675 Z", "M800 260 L970 330 L700 675 L420 675 Z"]
        : shafts === "skylight"
          ? Array.from({ length: 5 }, (_, i) => `M${560 + i * 20} -40 L${600 + i * 20} -40 L${380 + i * 120} 675 L${300 + i * 120} 675 Z`)
          : [];

  // dust motes drift in the light
  const motes = shafts
    ? Array.from({ length: 22 }, (_, i) => {
        const along = 0.25 + r() * 0.7;
        const cx = shafts === "window" ? 860 - along * 380 + (r() - 0.5) * 160 : src.x + (fromRight ? -1 : 1) * along * 260 + (r() - 0.5) * 260;
        const cy = shafts === "window" ? 220 + along * 380 : Math.max(60, src.y + along * 420 + (r() - 0.5) * 120);
        return { cx, cy, rr: 1 + r() * 1.8, d: -r() * 9, k: i };
      })
    : [];

  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={`${uid}-beam`} gradientUnits="userSpaceOnUse" cx={src.x} cy={src.y} r={shafts === "window" ? 560 : 820}>
          <stop offset="0" stopColor={warm} stopOpacity={time === "day" || shafts !== "sun" ? 0.55 : 0.32} />
          <stop offset="0.55" stopColor={warm} stopOpacity={time === "day" || shafts !== "sun" ? 0.16 : 0.08} />
          <stop offset="1" stopColor={warm} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-grade`} x1={fromRight ? "1" : "0"} y1="0" x2={fromRight ? "0" : "1"} y2="0.35">
          <stop offset="0" stopColor={time === "night" ? "#8fa6e8" : warm} stopOpacity={time === "night" ? 0.18 : 0.32} />
          <stop offset="0.55" stopColor="#808080" stopOpacity="0" />
          <stop offset="1" stopColor={time === "night" ? "#050a1e" : "#1f2c4a"} stopOpacity={time === "night" ? 0.4 : 0.3} />
        </linearGradient>
        <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#120a06" stopOpacity={interior ? 0.32 : 0.22} />
        </linearGradient>
      </defs>

      {beams.length > 0 && (
        <g style={{ mixBlendMode: "screen" }}>
          <g className="c-shafts">
            {beams.map((d, i) => (
              <path key={i} d={d} fill={`url(#${uid}-beam)`} className="c-beam" style={{ animationDelay: `${-i * 1.7}s` }} />
            ))}
          </g>
        </g>
      )}

      {motes.map((m) => (
        <g key={m.k} transform={`translate(${m.cx.toFixed(1)} ${m.cy.toFixed(1)})`}>
          <circle r={m.rr} fill="#fff6dc" className="c-mote" style={{ animationDelay: `${m.d}s` }} />
        </g>
      ))}

      {/* key-light / shadow-side grade, like a colourist's pass */}
      <rect width={W} height={H} fill={`url(#${uid}-grade)`} style={{ mixBlendMode: "soft-light" }} />
      {/* foreground falls into shadow, which pushes the eye to the middle of the frame */}
      <rect width={W} height={H} fill={`url(#${uid}-floor)`} />
      {lit && !interior && <rect width={W} height={H} fill={sky.glow} opacity={0.06} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
}
