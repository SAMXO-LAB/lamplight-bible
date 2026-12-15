import type { SceneMotif, SceneSpec, SceneTime } from "@/content/chapters";

/**
 * Generative "atmospheric scene" for a chapter.
 *
 * Deterministic: the same chapter always renders the same landscape (seeded
 * ridgelines, light, stars, water) and the chapter's scene motif. It is not a
 * substitute for commissioned illustration; the UI labels it as such whenever
 * approved artwork is not yet available.
 */

type Palette = { skyTop: string; skyMid: string; skyLow: string; sun: string; glow: string; hills: [string, string, string, string]; water: string; ink: string; starOpacity: number };

const PALETTES: Record<SceneTime, Palette> = {
  dawn: { skyTop: "#6f6f9a", skyMid: "#e8a98c", skyLow: "#f8dcae", sun: "#fff1cf", glow: "#ffd9a0", hills: ["#c99f8f", "#9d7a79", "#6e5466", "#3c2c3d"], water: "#e5b79a", ink: "#2b1f2c", starOpacity: 0.25 },
  day: { skyTop: "#8fb2c9", skyMid: "#c7d8df", skyLow: "#f1e8d4", sun: "#fffaf0", glow: "#fff2cf", hills: ["#a9b9a8", "#86a08a", "#5f7b63", "#33473a"], water: "#a9c3cc", ink: "#1f2c24", starOpacity: 0 },
  dusk: { skyTop: "#2f2a4d", skyMid: "#9b5a6e", skyLow: "#f0a868", sun: "#ffd28a", glow: "#ffb070", hills: ["#7c4f63", "#5a3a52", "#3a2840", "#1d1424"], water: "#b9746a", ink: "#140d18", starOpacity: 0.4 },
  night: { skyTop: "#070b1f", skyMid: "#16224a", skyLow: "#33477a", sun: "#f5efd6", glow: "#9fb4e8", hills: ["#2a3660", "#1e2849", "#141b35", "#0a0f22"], water: "#1f2c55", ink: "#05070f", starOpacity: 1 },
  storm: { skyTop: "#2c3138", skyMid: "#535b63", skyLow: "#9aa09d", sun: "#f3efe2", glow: "#e8e4d4", hills: ["#6a716f", "#4f5654", "#373d3c", "#1d2121"], water: "#5d6766", ink: "#121515", starOpacity: 0 },
};

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function ridge(r: () => number, base: number, amp: number, W: number, H: number, roughness: number) {
  const pts: string[] = [];
  const f1 = 1 + r() * 2, f2 = 3 + r() * 4, f3 = 8 + r() * 10;
  const p1 = r() * 6.28, p2 = r() * 6.28, p3 = r() * 6.28;
  for (let x = 0; x <= W; x += W / 80) {
    const t = x / W;
    const y = base - amp * (0.6 * Math.sin(t * f1 * Math.PI + p1) + 0.3 * Math.sin(t * f2 * Math.PI + p2) + roughness * 0.12 * Math.sin(t * f3 * Math.PI + p3));
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M0,${H} L${pts.join(" L")} L${W},${H} Z`;
}

const Figure = ({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <circle cx="0" cy="-30" r="4.2" />
    <path d="M-4 -25 Q0 -27 4 -25 L8 0 L-8 0 Z" />
  </g>
);

const Sheep = ({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <ellipse cx="0" cy="-6" rx="9" ry="6" />
    <ellipse cx="9" cy="-8" rx="3.4" ry="2.8" />
    <rect x="-6" y="-2" width="1.6" height="4" />
    <rect x="4" y="-2" width="1.6" height="4" />
  </g>
);

function Tree({ x, y, s = 1, fill, fruit }: { x: number; y: number; s?: number; fill: string; fruit?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-3 0 L-2 -40 Q0 -44 2 -40 L3 0 Z" fill={fill} />
      <ellipse cx="0" cy="-58" rx="30" ry="24" fill={fill} />
      <ellipse cx="-20" cy="-48" rx="16" ry="13" fill={fill} />
      <ellipse cx="21" cy="-47" rx="17" ry="13" fill={fill} />
      {fruit && [[-12, -55], [8, -62], [18, -48], [-4, -44], [-20, -46], [2, -70]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="2.6" fill={fruit} />)}
    </g>
  );
}

function Motif({ motif, W, H, horizon, p, seed }: { motif: SceneMotif; W: number; H: number; horizon: number; p: Palette; seed: number }) {
  const r = rng((seed ^ 0x9e3779b9) >>> 0);
  const ink = p.ink;
  const g = p.glow;
  const fg = H - 70;
  switch (motif) {
    case "creation":
      return (
        <g>
          {Array.from({ length: 14 }).map((_, i) => {
            const a = (i / 14) * Math.PI - Math.PI;
            return <path key={i} d={`M${W / 2} ${horizon} L${W / 2 + Math.cos(a - 0.04) * W} ${horizon + Math.sin(a - 0.04) * W} L${W / 2 + Math.cos(a + 0.04) * W} ${horizon + Math.sin(a + 0.04) * W} Z`} fill={g} opacity="0.13" />;
          })}
          <circle cx={W / 2} cy={horizon} r="70" fill={p.sun} opacity="0.95" />
          <circle cx={W * 0.2} cy={H * 0.18} r="10" fill={p.sun} opacity="0.7" />
          <circle cx={W * 0.82} cy={H * 0.14} r="6" fill={p.sun} opacity="0.6" />
          <circle cx={W * 0.7} cy={H * 0.28} r="3" fill={p.sun} opacity="0.6" />
        </g>
      );
    case "garden":
      return (
        <g>
          <Tree x={W * 0.14} y={fg + 10} s={1.6} fill={ink} />
          <Tree x={W * 0.28} y={fg + 22} s={1.1} fill={ink} fruit={g} />
          <Tree x={W * 0.8} y={fg + 14} s={1.8} fill={ink} />
          <Tree x={W * 0.66} y={fg + 26} s={0.9} fill={ink} fruit={g} />
          <Figure x={W * 0.5} y={fg + 34} s={0.55} fill={ink} />
          <Figure x={W * 0.52} y={fg + 34} s={0.5} fill={ink} />
        </g>
      );
    case "fall":
      return (
        <g>
          <Tree x={W * 0.5} y={fg + 20} s={2.3} fill={ink} fruit="#c2412d" />
          <path d={`M${W * 0.5 + 10} ${fg - 40} q 18 10 0 20 q -18 10 0 20 q 14 8 4 18`} stroke={g} strokeWidth="3" fill="none" opacity="0.8" />
          <Figure x={W * 0.3} y={fg + 30} s={0.8} fill={ink} />
          <Figure x={W * 0.34} y={fg + 30} s={0.75} fill={ink} />
        </g>
      );
    case "ark":
      return (
        <g>
          <path d={`M${W * 0.28} ${horizon + 10} L${W * 0.72} ${horizon + 10} L${W * 0.68} ${horizon + 48} L${W * 0.32} ${horizon + 48} Z`} fill={ink} />
          <path d={`M${W * 0.4} ${horizon + 10} L${W * 0.4} ${horizon - 16} L${W * 0.6} ${horizon - 16} L${W * 0.6} ${horizon + 10} Z`} fill={ink} />
          <path d={`M${W * 0.37} ${horizon - 16} L${W * 0.5} ${horizon - 36} L${W * 0.63} ${horizon - 16} Z`} fill={ink} />
          {[0.43, 0.48, 0.53].map((x, i) => <rect key={i} x={W * x} y={horizon - 8} width="10" height="7" fill={g} opacity="0.7" />)}
          <path d={`M${W * 0.08} ${horizon} A ${W * 0.45} ${W * 0.45} 0 0 1 ${W * 0.92} ${horizon}`} fill="none" stroke="url(#rainbow)" strokeWidth="18" opacity="0.35" />
        </g>
      );
    case "stars":
      return (
        <g>
          {Array.from({ length: 160 }).map((_, i) => <circle key={i} cx={r() * W} cy={r() * horizon * 0.95} r={r() * 1.4 + 0.3} fill="#fff8e1" opacity={0.4 + r() * 0.6} />)}
          <path d={`M${W * 0.62} ${fg + 40} L${W * 0.7} ${fg} L${W * 0.78} ${fg + 40} Z`} fill={ink} />
          <rect x={W * 0.69} y={fg + 22} width="10" height="18" fill={g} opacity="0.6" />
          <Figure x={W * 0.52} y={fg + 40} s={0.9} fill={ink} />
        </g>
      );
    case "altar":
      return (
        <g>
          <rect x={W * 0.45} y={fg - 4} width={W * 0.1} height="20" rx="3" fill={ink} />
          <rect x={W * 0.44} y={fg + 14} width={W * 0.12} height="22" rx="3" fill={ink} />
          <path d={`M${W * 0.5} ${fg - 40} q 14 18 4 30 q 10 -4 6 -18 q 10 14 -2 26 h -16 q -10 -12 2 -24 q 0 10 6 12 q -8 -14 0 -26`} fill={g} opacity="0.9" />
          <Figure x={W * 0.35} y={fg + 36} s={0.9} fill={ink} />
          <Figure x={W * 0.39} y={fg + 36} s={0.6} fill={ink} />
        </g>
      );
    case "bush":
      return (
        <g>
          <circle cx={W * 0.55} cy={fg} r="80" fill="url(#fireglow)" />
          <ellipse cx={W * 0.55} cy={fg + 14} rx="34" ry="22" fill={ink} />
          {[-22, -8, 6, 20].map((dx, i) => <path key={i} d={`M${W * 0.55 + dx} ${fg + 4} q -8 -20 2 -38 q 2 16 8 20 q 2 -10 -2 -20 q 14 16 2 38 z`} fill={i % 2 ? "#ffb347" : "#ffe08a"} opacity="0.9" />)}
          <Figure x={W * 0.35} y={fg + 38} s={0.85} fill={ink} />
        </g>
      );
    case "sea":
      return (
        <g>
          <path d={`M0 ${horizon} L${W * 0.42} ${horizon} Q ${W * 0.46} ${horizon + 80} ${W * 0.4} ${H} L0 ${H} Z`} fill="url(#wallL)" />
          <path d={`M${W} ${horizon} L${W * 0.58} ${horizon} Q ${W * 0.54} ${horizon + 80} ${W * 0.6} ${H} L${W} ${H} Z`} fill="url(#wallR)" />
          <path d={`M${W * 0.42} ${horizon} L${W * 0.58} ${horizon} L${W * 0.6} ${H} L${W * 0.4} ${H} Z`} fill="#c9a87a" opacity="0.7" />
          {Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={W * 0.46 + r() * W * 0.08} cy={horizon + 30 + r() * (H - horizon - 40)} r={1.2 + r()} fill={ink} />)}
          <path d={`M${W * 0.5} ${horizon - 120} q 18 40 0 120 q -18 -60 0 -120`} fill={g} opacity="0.5" />
        </g>
      );
    case "mountain":
      return (
        <g>
          <path d={`M${W * 0.25} ${horizon + 30} L${W * 0.5} ${horizon - 150} L${W * 0.75} ${horizon + 30} Z`} fill={p.hills[2]} />
          <ellipse cx={W * 0.5} cy={horizon - 140} rx="120" ry="40" fill="#d9d6cf" opacity="0.7" />
          <ellipse cx={W * 0.44} cy={horizon - 120} rx="80" ry="26" fill="#bfbcb3" opacity="0.6" />
          <path d={`M${W * 0.56} ${horizon - 150} l -12 34 h 10 l -14 40`} stroke="#fff6c8" strokeWidth="3" fill="none" />
          {Array.from({ length: 22 }).map((_, i) => <path key={i} d={`M${W * 0.1 + i * W * 0.037} ${fg + 40} l 8 -14 l 8 14 z`} fill={ink} />)}
        </g>
      );
    case "field":
      return (
        <g>
          {Array.from({ length: 90 }).map((_, i) => {
            const x = (i / 90) * W + r() * 8;
            const h = 40 + r() * 40;
            return <path key={i} d={`M${x} ${H} q ${2 + r() * 6} ${-h / 2} ${r() * 10 - 5} ${-h}`} stroke={i % 3 ? "#c9a05a" : "#a77d3a"} strokeWidth="2" fill="none" />;
          })}
          <Figure x={W * 0.6} y={H - 30} s={1} fill={ink} />
        </g>
      );
    case "shepherd":
      return (
        <g>
          <Figure x={W * 0.32} y={fg + 34} s={1.2} fill={ink} />
          <path d={`M${W * 0.32 + 10} ${fg + 34} L${W * 0.32 + 12} ${fg - 14} q 6 -6 10 0`} stroke={ink} strokeWidth="2.4" fill="none" />
          {Array.from({ length: 9 }).map((_, i) => <Sheep key={i} x={W * 0.38 + i * 28 + r() * 12} y={fg + 30 + r() * 14} s={0.9 + r() * 0.3} fill={i % 2 ? "#efe6d6" : "#e2d6c2"} />)}
        </g>
      );
    case "wings":
      return (
        <g opacity="0.9">
          {[-1, 1].map((d) => (
            <g key={d}>
              {Array.from({ length: 9 }).map((_, i) => (
                <path key={i} d={`M${W / 2} ${horizon - 30} Q ${W / 2 + d * (80 + i * 34)} ${horizon - 180 + i * 10} ${W / 2 + d * (130 + i * 38)} ${horizon + 10 + i * 6}`} stroke={g} strokeWidth={6 - i * 0.4} fill="none" opacity={0.85 - i * 0.07} />
              ))}
            </g>
          ))}
          <path d={`M${W / 2 - 20} ${fg + 30} v -20 l 20 -16 l 20 16 v 20 z`} fill={ink} />
          <rect x={W / 2 - 4} y={fg + 18} width="8" height="12" fill={g} />
        </g>
      );
    case "city":
      return (
        <g>
          <circle cx={W / 2} cy={horizon - 60} r="200" fill="url(#cityglow)" />
          {Array.from({ length: 13 }).map((_, i) => {
            const x = W * 0.25 + i * W * 0.04;
            const h = 60 + (i % 4) * 22 + (i === 6 ? 70 : 0);
            return <rect key={i} x={x} y={horizon - h} width={W * 0.035} height={h + 40} fill="#f6d98a" opacity={0.55 + (i % 3) * 0.12} />;
          })}
          <rect x={W * 0.24} y={horizon - 30} width={W * 0.52} height="70" fill="#f2cf78" opacity="0.8" />
          {[0.32, 0.44, 0.56, 0.68].map((x, i) => <path key={i} d={`M${W * x - 10} ${horizon + 40} v -26 a 10 10 0 0 1 20 0 v 26 z`} fill="#fffaf0" />)}
        </g>
      );
    case "hill":
      return (
        <g>
          <path d={`M0 ${H} Q ${W * 0.5} ${fg - 70} ${W} ${H} Z`} fill={p.hills[3]} />
          <Figure x={W * 0.5} y={fg - 18} s={1.1} fill={ink} />
          {Array.from({ length: 70 }).map((_, i) => <circle key={i} cx={W * 0.12 + r() * W * 0.76} cy={fg + 10 + r() * 60} r={1.6 + r()} fill={ink} opacity="0.85" />)}
        </g>
      );
    case "night":
      return (
        <g>
          {Array.from({ length: 70 }).map((_, i) => <circle key={i} cx={r() * W} cy={r() * horizon * 0.8} r={r() * 1.2 + 0.3} fill="#fff8e1" opacity={0.5 + r() * 0.5} />)}
          {Array.from({ length: 9 }).map((_, i) => {
            const x = i * W * 0.11, h = 40 + r() * 60;
            return (
              <g key={i}>
                <rect x={x} y={fg - h + 40} width={W * 0.1} height={h + 40} fill={ink} />
                {r() > 0.4 && <rect x={x + 14} y={fg - h + 56} width="9" height="12" fill="#ffcf7a" opacity="0.85" />}
              </g>
            );
          })}
          <Figure x={W * 0.46} y={fg - 6} s={0.9} fill={ink} />
          <Figure x={W * 0.54} y={fg - 6} s={0.9} fill={ink} />
          <circle cx={W * 0.5} cy={fg - 24} r="18" fill="#ffcf7a" opacity="0.35" />
          <circle cx={W * 0.5} cy={fg - 24} r="4" fill="#ffe2a8" />
        </g>
      );
    case "tomb":
      return (
        <g>
          <path d={`M${W * 0.3} ${H} Q ${W * 0.32} ${fg - 80} ${W * 0.55} ${fg - 90} Q ${W * 0.78} ${fg - 70} ${W * 0.82} ${H} Z`} fill={ink} />
          <path d={`M${W * 0.5} ${fg + 40} v -40 a 22 22 0 0 1 44 0 v 40 z`} fill={p.sun} opacity="0.95" />
          <path d={`M${W * 0.52} ${fg + 40} L${W * 0.1} ${H} L${W * 0.9} ${H} L${W * 0.56} ${fg + 40} Z`} fill={p.sun} opacity="0.18" />
          <circle cx={W * 0.68} cy={fg + 18} r="30" fill={p.hills[2]} />
          <Figure x={W * 0.22} y={H - 20} s={1} fill={ink} />
        </g>
      );
    case "nativity":
      return (
        <g>
          {Array.from({ length: 90 }).map((_, i) => <circle key={i} cx={r() * W} cy={r() * horizon * 0.85} r={r() * 1.1 + 0.3} fill="#fff8e1" opacity={0.4 + r() * 0.6} />)}
          <path d={`M${W * 0.6} ${H * 0.12} l 4 -14 l 4 14 l 14 4 l -14 4 l -4 14 l -4 -14 l -14 -4 z`} fill="#fffbe8" />
          <path d={`M${W * 0.6 + 4} ${H * 0.16} L${W * 0.55} ${fg} L${W * 0.58} ${fg} Z`} fill="#fffbe8" opacity="0.2" />
          <path d={`M${W * 0.5} ${fg + 30} v -26 l 30 -22 l 30 22 v 26 z`} fill={ink} />
          <rect x={W * 0.5 + 20} y={fg + 10} width="20" height="20" fill="#ffcf7a" opacity="0.9" />
          <Sheep x={W * 0.3} y={fg + 36} fill="#d9cdb8" />
          <Figure x={W * 0.25} y={fg + 36} s={0.8} fill={ink} />
        </g>
      );
    case "cross":
      return (
        <g>
          <path d={`M0 ${H} Q ${W * 0.5} ${fg - 50} ${W} ${H} Z`} fill={p.hills[3]} />
          {[[0.5, 1], [0.38, 0.75], [0.62, 0.75]].map(([x, s], i) => (
            <g key={i} transform={`translate(${W * x} ${fg - 10}) scale(${s})`} fill={ink}>
              <rect x="-3" y="-110" width="6" height="120" />
              <rect x="-26" y="-88" width="52" height="5" />
            </g>
          ))}
        </g>
      );
    case "fire":
      return (
        <g>
          <rect x={W * 0.2} y={fg - 30} width={W * 0.6} height="100" fill={ink} />
          {Array.from({ length: 12 }).map((_, i) => {
            const x = W * 0.24 + i * W * 0.047;
            return (
              <g key={i}>
                <Figure x={x} y={fg + 60} s={0.7} fill={p.hills[2]} />
                <path d={`M${x} ${fg - 48} q -6 -10 0 -22 q 6 12 0 22`} fill="#ffcf6a" />
              </g>
            );
          })}
          <path d={`M0 ${horizon - 40} Q ${W * 0.3} ${horizon - 90} ${W * 0.6} ${horizon - 50} T ${W} ${horizon - 70}`} stroke={g} strokeWidth="2" fill="none" opacity="0.5" />
        </g>
      );
    case "boat":
      return (
        <g>
          <path d={`M${W * 0.36} ${horizon + 40} Q ${W * 0.5} ${horizon + 70} ${W * 0.64} ${horizon + 40} L${W * 0.6} ${horizon + 30} L${W * 0.4} ${horizon + 30} Z`} fill={ink} transform={`rotate(-6 ${W / 2} ${horizon + 40})`} />
          <rect x={W * 0.5 - 2} y={horizon - 50} width="4" height="82" fill={ink} transform={`rotate(-6 ${W / 2} ${horizon + 40})`} />
          <path d={`M${W * 0.5} ${horizon - 46} L${W * 0.58} ${horizon + 20} L${W * 0.5} ${horizon + 20} Z`} fill={p.hills[0]} transform={`rotate(-6 ${W / 2} ${horizon + 40})`} />
          {Array.from({ length: 7 }).map((_, i) => <path key={i} d={`M0 ${horizon + 60 + i * 22} Q ${W * 0.25} ${horizon + 40 + i * 22} ${W * 0.5} ${horizon + 60 + i * 22} T ${W} ${horizon + 60 + i * 22}`} stroke={p.glow} strokeWidth="1.4" fill="none" opacity={0.35 - i * 0.03} />)}
        </g>
      );
    case "furnace":
      return (
        <g>
          <path d={`M${W * 0.3} ${H} V ${fg - 40} a ${W * 0.2} ${W * 0.2} 0 0 1 ${W * 0.4} 0 V ${H} Z`} fill={ink} />
          <path d={`M${W * 0.38} ${H} V ${fg - 10} a ${W * 0.12} ${W * 0.12} 0 0 1 ${W * 0.24} 0 V ${H} Z`} fill="url(#fireglow2)" />
          {[0.43, 0.48, 0.53, 0.58].map((x, i) => <Figure key={i} x={W * x} y={H - 18} s={0.8} fill={i === 3 ? "#fffbe8" : "#7a2a10"} />)}
        </g>
      );
    case "lion":
      return (
        <g>
          <rect x="0" y={fg - 40} width={W} height="200" fill={p.hills[3]} />
          <circle cx={W / 2} cy={fg - 120} r="60" fill={p.sun} opacity="0.25" />
          <Figure x={W * 0.5} y={fg + 50} s={1.1} fill={ink} />
          {[[0.3, 1], [0.7, -1]].map(([x, d], i) => (
            <g key={i} transform={`translate(${W * x} ${fg + 46}) scale(${d} 1)`} fill={ink}>
              <ellipse cx="0" cy="-10" rx="30" ry="11" />
              <circle cx="28" cy="-20" r="13" />
              <ellipse cx="33" cy="-16" rx="8" ry="6" />
              <path d="M-30 -10 q -16 4 -18 -10" stroke={ink} strokeWidth="2" fill="none" />
            </g>
          ))}
        </g>
      );
    case "vine":
      return (
        <g>
          <path d={`M0 ${fg} C ${W * 0.2} ${fg - 40} ${W * 0.4} ${fg + 30} ${W * 0.6} ${fg - 20} S ${W * 0.9} ${fg + 10} ${W} ${fg - 30}`} stroke={ink} strokeWidth="6" fill="none" />
          {Array.from({ length: 8 }).map((_, i) => {
            const x = W * (0.08 + i * 0.12), y = fg - 10 + (i % 2) * 20;
            return (
              <g key={i}>
                <path d={`M${x} ${y} q 16 -16 32 0 q -16 10 -32 0`} fill={p.hills[2]} />
                {Array.from({ length: 7 }).map((_, j) => <circle key={j} cx={x + 6 + (j % 3) * 6} cy={y + 12 + Math.floor(j / 3) * 6} r="4" fill="#5b2a4a" />)}
              </g>
            );
          })}
        </g>
      );
    case "road":
      return (
        <g>
          <path d={`M${W * 0.32} ${H} C ${W * 0.45} ${fg} ${W * 0.62} ${horizon + 40} ${W * 0.52} ${horizon + 4} L ${W * 0.53} ${horizon + 4} C ${W * 0.66} ${horizon + 40} ${W * 0.58} ${fg} ${W * 0.62} ${H} Z`} fill={p.glow} opacity="0.55" />
          <Figure x={W * 0.48} y={fg + 44} s={1} fill={ink} />
          <Figure x={W * 0.51} y={fg + 44} s={0.95} fill={ink} />
        </g>
      );
    case "harp":
      return (
        <g transform={`translate(${W * 0.5} ${fg + 30})`} fill="none" stroke={ink} strokeWidth="5">
          <path d="M-40 0 Q -60 -100 -20 -130 M40 0 Q 60 -100 20 -130 M-44 0 H 44 M-24 -122 Q 0 -138 24 -122" />
          {[-24, -12, 0, 12, 24].map((x) => <path key={x} d={`M${x} -2 V -118`} strokeWidth="1.4" stroke={g} />)}
        </g>
      );
    case "tree":
      return <Tree x={W * 0.5} y={fg + 30} s={2.6} fill={ink} fruit={g} />;
    case "well":
      return (
        <g>
          <ellipse cx={W * 0.5} cy={fg + 10} rx="40" ry="10" fill={ink} />
          <rect x={W * 0.5 - 40} y={fg + 10} width="80" height="30" fill={ink} />
          <Figure x={W * 0.38} y={fg + 40} s={1} fill={ink} />
          <Figure x={W * 0.63} y={fg + 40} s={0.95} fill={ink} />
        </g>
      );
    case "walls":
      return (
        <g fill={ink}>
          <rect x={W * 0.15} y={horizon - 30} width={W * 0.7} height="80" />
          {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={W * 0.15 + i * W * 0.13} y={horizon - 64} width={W * 0.06} height="40" />)}
        </g>
      );
    case "crown":
      return (
        <g transform={`translate(${W / 2} ${horizon - 80})`}>
          <circle r="120" fill="url(#cityglow)" />
          <path d="M-60 30 L-70 -30 L-30 0 L0 -50 L30 0 L70 -30 L60 30 Z" fill={g} />
          {[-40, 0, 40].map((x) => <circle key={x} cx={x} cy={18} r="6" fill="#fffaf0" />)}
        </g>
      );
    case "dove":
      return (
        <g transform={`translate(${W / 2} ${horizon - 90})`} fill="#fffaf0">
          <path d="M0 0 C -30 -30 -80 -30 -110 -10 C -70 -10 -40 0 -10 14 Z" />
          <path d="M0 0 C 30 -30 80 -30 110 -10 C 70 -10 40 0 10 14 Z" />
          <ellipse cx="0" cy="10" rx="12" ry="20" />
          <path d="M-60 120 L0 20 L60 120" fill={g} opacity="0.18" />
        </g>
      );
    case "river":
      return <path d={`M${W * 0.5} ${horizon} C ${W * 0.4} ${horizon + 40} ${W * 0.7} ${horizon + 80} ${W * 0.45} ${H} L ${W * 0.75} ${H} C ${W * 0.9} ${horizon + 80} ${W * 0.5} ${horizon + 40} ${W * 0.52} ${horizon} Z`} fill={p.water} opacity="0.9" />;
    case "light":
      return (
        <g>
          {Array.from({ length: 9 }).map((_, i) => (
            <path key={i} d={`M${W * 0.5 + (i - 4) * 14} 0 L${W * 0.5 + (i - 4) * 70 - 30} ${H} L${W * 0.5 + (i - 4) * 70 + 30} ${H} Z`} fill={p.sun} opacity={0.06 + (i % 2) * 0.04} />
          ))}
        </g>
      );
    case "temple":
      return (
        <g fill={ink}>
          <path d={`M${W * 0.28} ${horizon - 40} L${W * 0.5} ${horizon - 90} L${W * 0.72} ${horizon - 40} Z`} />
          {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={W * 0.3 + i * W * 0.055} y={horizon - 38} width="10" height="80" />)}
          <rect x={W * 0.27} y={horizon + 40} width={W * 0.46} height="10" />
          <rect x={W * 0.27} y={horizon - 44} width={W * 0.46} height="8" />
        </g>
      );
    case "scroll":
      return (
        <g transform={`translate(${W / 2} ${fg})`}>
          <rect x="-90" y="-30" width="180" height="60" fill="#f5e8c8" />
          <rect x="-100" y="-38" width="14" height="76" rx="7" fill={ink} />
          <rect x="86" y="-38" width="14" height="76" rx="7" fill={ink} />
          {[-16, -6, 4, 14].map((y) => <rect key={y} x="-70" y={y} width="140" height="2" fill={ink} opacity="0.35" />)}
        </g>
      );
    default:
      return null;
  }
}

export interface SceneArtProps {
  scene: SceneSpec;
  seed: number;
  className?: string;
  title?: string;
  /** Render slow ambient motion (homepage / chapter hero). */
  animated?: boolean;
  /** Keep the foreground visible when cropped into wide banners. */
  anchor?: "center" | "bottom";
  /** Explicit pixel size, for share-image rendering (Satori needs it). */
  size?: { width: number; height: number };
}

export function SceneArt({ scene, seed, className, title, animated, anchor = "center", size }: SceneArtProps) {
  const W = 1200;
  const H = 675;
  const p = PALETTES[scene.time];
  const r = rng(seed);
  const horizon = H * (0.52 + r() * 0.08);
  const id = `s${seed.toString(36)}`;
  const sunX = W * (0.25 + r() * 0.5);
  const sunY = scene.time === "day" ? H * 0.2 : scene.time === "night" ? H * 0.18 : horizon - 30;
  const layers = [0, 1, 2, 3].map((i) => ridge(r, horizon + i * 38, 60 - i * 8 + r() * 40, W, H, 1 + i * 0.5));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={size?.width} height={size?.height} className={className} role="img" aria-label={title ?? "Atmospheric chapter scene"} preserveAspectRatio={anchor === "bottom" ? "xMidYMax slice" : "xMidYMid slice"}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.skyTop} />
          <stop offset="0.55" stopColor={p.skyMid} />
          <stop offset="1" stopColor={p.skyLow} />
        </linearGradient>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0" stopColor={p.glow} stopOpacity="0.9" />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.water} stopOpacity="0.9" />
          <stop offset="1" stopColor={p.hills[3]} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="rainbow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e57373" /><stop offset=".25" stopColor="#ffd54f" /><stop offset=".5" stopColor="#81c784" /><stop offset=".75" stopColor="#64b5f6" /><stop offset="1" stopColor="#9575cd" />
        </linearGradient>
        <radialGradient id="fireglow"><stop offset="0" stopColor="#ffd27a" stopOpacity=".8" /><stop offset="1" stopColor="#ff8a3d" stopOpacity="0" /></radialGradient>
        <radialGradient id="fireglow2" cy=".9"><stop offset="0" stopColor="#fff3c4" /><stop offset=".5" stopColor="#ffb347" /><stop offset="1" stopColor="#c2410c" /></radialGradient>
        <radialGradient id="cityglow"><stop offset="0" stopColor="#fff4cf" stopOpacity=".9" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
        <linearGradient id="wallL" x1="0" x2="1"><stop offset="0" stopColor="#163a5c" /><stop offset="1" stopColor="#5f9fc4" stopOpacity=".85" /></linearGradient>
        <linearGradient id="wallR" x1="1" x2="0"><stop offset="0" stopColor="#163a5c" /><stop offset="1" stopColor="#5f9fc4" stopOpacity=".85" /></linearGradient>
        <filter id={`${id}-grain`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.07 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id={`${id}-vig`} cx=".5" cy=".45" r=".75">
          <stop offset=".6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".35" />
        </radialGradient>
        <filter id={`${id}-blur`}><feGaussianBlur stdDeviation="18" /></filter>
      </defs>

      <rect width={W} height={H} fill={`url(#${id}-sky)`} />

      {p.starOpacity > 0 &&
        Array.from({ length: 120 }).map((_, i) => (
          <circle key={i} cx={r() * W} cy={r() * horizon * 0.9} r={r() * 1.1 + 0.2} fill="#fffbe9" opacity={p.starOpacity * (0.3 + r() * 0.7)}
            style={animated ? { animation: `twinkle ${3 + (i % 5)}s ease-in-out ${(i % 7) * 0.6}s infinite` } : undefined} />
        ))}

      <circle cx={sunX} cy={sunY} r="220" fill={`url(#${id}-sun)`} />
      {scene.motif !== "creation" && <circle cx={sunX} cy={sunY} r={scene.time === "night" ? 26 : 38} fill={p.sun} opacity={scene.time === "storm" ? 0.25 : 0.95} />}

      {scene.time === "storm" && (
        <g filter={`url(#${id}-blur)`} opacity="0.75">
          {Array.from({ length: 7 }).map((_, i) => <ellipse key={i} cx={r() * W} cy={40 + r() * 160} rx={160 + r() * 200} ry={40 + r() * 40} fill={i % 2 ? "#3a4047" : "#6b7279"} />)}
        </g>
      )}
      {(scene.time === "dawn" || scene.time === "day") && (
        <g filter={`url(#${id}-blur)`} opacity="0.5" style={animated ? { animation: "slow-pan 120s linear infinite" } : undefined}>
          {Array.from({ length: 6 }).map((_, i) => <ellipse key={i} cx={r() * W * 2} cy={60 + r() * 140} rx={120 + r() * 160} ry={14 + r() * 18} fill="#fff" />)}
        </g>
      )}

      {layers.map((d, i) => (
        <path key={i} d={d} fill={p.hills[i]} opacity={i === 0 ? 0.75 : 1} />
      ))}

      {scene.water && (
        <g>
          <rect x="0" y={horizon + 70} width={W} height={H - horizon - 70} fill={`url(#${id}-water)`} />
          <ellipse cx={sunX} cy={horizon + 90} rx="140" ry="6" fill={p.sun} opacity="0.35" />
          {Array.from({ length: 14 }).map((_, i) => (
            <rect key={i} x={sunX - 60 + r() * 120} y={horizon + 96 + i * 12} width={20 + r() * 60} height="1.4" fill={p.sun} opacity={0.35 - i * 0.02} />
          ))}
        </g>
      )}

      <Motif motif={scene.motif} W={W} H={H} horizon={horizon} p={p} seed={seed} />

      <rect width={W} height={H} fill={`url(#${id}-vig)`} />
      <rect width={W} height={H} filter={`url(#${id}-grain)`} />
    </svg>
  );
}
