import type { ReactNode } from "react";
import type { AnyProp, PropName } from "./vocab";
import { shade } from "./Figure";
import { rng } from "./palette";

/**
 * Storybook props. Each is drawn with its base on the ground at (0, 0),
 * at the same scale as a 175-unit-tall adult.
 */

const WOOD = "#8a5a35", WOOD2 = "#6b4428", STONE = "#b9ad97", STONE2 = "#968a74", GOLD = "#e4b947", CLOTH = "#e9dcc0";

function Flame({ s = 1, x = 0, y = 0 }: { s?: number; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="c-flicker">
        <path d="M0 0 C-22 -10 -18 -40 -2 -62 C0 -44 12 -44 10 -60 C26 -36 22 -8 0 0 Z" fill="#ff8a3d" />
        <path d="M0 0 C-12 -6 -10 -26 0 -40 C4 -28 12 -26 8 -38 C16 -22 12 -4 0 0 Z" fill="#ffd27a" />
      </g>
    </g>
  );
}

function Tree({ seed, kind }: { seed: number; kind: "tree" | "olive" | "fruit" | "fig" }) {
  const r = rng(seed);
  const leaf = kind === "olive" ? "#8a9a6a" : kind === "fig" ? "#5f8a4a" : "#5f8f4e";
  const blobs = Array.from({ length: 6 }, (_, i) => ({ x: (r() - 0.5) * 110, y: -170 - r() * 90, rr: 46 + r() * 26, i }));
  return (
    <g className="c-sway" style={{ animationDelay: `${-r() * 4}s` }}>
      <path d="M-12 0 Q-6 -90 -16 -170 L12 -170 Q6 -90 14 0 Z" fill={WOOD2} />
      <path d="M-4 -120 Q-40 -150 -60 -170 M4 -140 Q40 -160 56 -190" stroke={WOOD2} strokeWidth={9} fill="none" strokeLinecap="round" />
      {blobs.map((b) => <circle key={b.i} cx={b.x} cy={b.y} r={b.rr} fill={b.i % 2 ? leaf : shade(leaf, 0.12)} />)}
      {kind === "fruit" && blobs.map((b) => <circle key={`f${b.i}`} cx={b.x + 14} cy={b.y + 18} r={7} fill="#d6453a" />)}
      {kind === "fig" && blobs.slice(0, 4).map((b) => <circle key={`f${b.i}`} cx={b.x + 10} cy={b.y + 20} r={6} fill="#6d3a5a" />)}
    </g>
  );
}

function Palm({ seed }: { seed: number }) {
  const r = rng(seed);
  return (
    <g className="c-sway" style={{ animationDelay: `${-r() * 4}s` }}>
      <path d="M-6 0 Q10 -120 -4 -250 L8 -250 Q22 -120 8 0 Z" fill="#8a6a45" />
      {[-150, -110, -70, -30, 10, 50].map((a, i) => (
        <path key={i} d="M0 0 Q50 -30 110 10 Q50 -12 0 0 Z" fill={i % 2 ? "#5f8a4a" : "#6f9a52"} transform={`translate(2 -250) rotate(${a + 60})`} />
      ))}
    </g>
  );
}

function Animal({ kind, seed }: { kind: string; seed: number }) {
  const r = rng(seed);
  const d = { animationDelay: `${-r() * 3}s` };
  switch (kind) {
    case "sheep": case "lamb": case "ram": {
      const s = kind === "lamb" ? 0.7 : 1;
      return (
        <g transform={`scale(${s})`}><g className="c-graze" style={d}>
          <rect x={-18} y={-16} width={6} height={16} rx={3} fill="#4a3a30" /><rect x={12} y={-16} width={6} height={16} rx={3} fill="#4a3a30" />
          <ellipse cx={0} cy={-30} rx={34} ry={22} fill="#f4efe4" />
          <circle cx={-18} cy={-40} r={14} fill="#fbf8f1" /><circle cx={4} cy={-46} r={15} fill="#fbf8f1" /><circle cx={20} cy={-38} r={12} fill="#fbf8f1" />
          <ellipse cx={36} cy={-38} rx={11} ry={13} fill="#4a3a30" />
          <circle cx={40} cy={-42} r={2} fill="#fff" />
          {kind === "ram" && <path d="M30 -48 q-14 -10 -6 -22 q14 -4 14 12" stroke="#c9b48a" strokeWidth={6} fill="none" />}
        </g></g>
      );
    }
    case "goat":
      return (
        <g className="c-graze" style={d}>
          <rect x={-18} y={-16} width={5} height={16} fill="#3a2a22" /><rect x={12} y={-16} width={5} height={16} fill="#3a2a22" />
          <ellipse cx={0} cy={-30} rx={30} ry={16} fill="#5a4436" />
          <path d="M24 -36 l18 -16 l8 14 l-10 10 Z" fill="#5a4436" /><path d="M40 -52 l-6 -14 M44 -50 l2 -14" stroke="#c9b48a" strokeWidth={3} />
        </g>
      );
    case "cow": case "ox": case "calf": {
      const s = kind === "calf" ? 0.7 : 1, col = kind === "calf" ? GOLD : kind === "ox" ? "#7a5236" : "#a8774f";
      return (
        <g transform={`scale(${s})`}><g className="c-breathe" style={d}>
          {[-30, -14, 16, 30].map((x) => <rect key={x} x={x} y={-24} width={8} height={24} rx={3} fill={shade(col, -0.25)} />)}
          <rect x={-42} y={-66} width={86} height={46} rx={22} fill={col} />
          <rect x={36} y={-80} width={30} height={30} rx={12} fill={col} />
          <path d="M40 -80 l-8 -10 M62 -80 l8 -10" stroke="#efe3c6" strokeWidth={5} strokeLinecap="round" />
          <circle cx={56} cy={-68} r={2.4} fill="#222" />
        </g></g>
      );
    }
    case "donkey": case "horse": {
      const col = kind === "horse" ? "#7a4a2e" : "#8d8478";
      return (
        <g className="c-breathe" style={d}>
          {[-30, -16, 16, 30].map((x) => <rect key={x} x={x} y={-40} width={7} height={40} rx={3} fill={shade(col, -0.2)} />)}
          <rect x={-40} y={-76} width={82} height={40} rx={20} fill={col} />
          <path d="M30 -70 L54 -112 L74 -100 L52 -62 Z" fill={col} />
          <path d={kind === "donkey" ? "M56 -110 l-6 -26 l8 2 Z M62 -108 l2 -26 l6 6 Z" : "M56 -112 l-2 -14 l8 6 Z"} fill={shade(col, -0.2)} />
          <circle cx={64} cy={-102} r={2.2} fill="#222" />
          {kind === "horse" && <path d="M34 -76 Q44 -100 54 -112" stroke="#2a1a12" strokeWidth={6} fill="none" />}
        </g>
      );
    }
    case "camel":
      return (
        <g className="c-walk" style={d}>
          {[-30, -14, 18, 32].map((x) => <rect key={x} x={x} y={-70} width={8} height={70} rx={4} fill="#b0844e" />)}
          <path d="M-46 -70 Q-40 -110 -14 -104 Q-4 -140 14 -104 Q34 -100 46 -74 Q0 -60 -46 -70 Z" fill="#c8995c" />
          <path d="M40 -84 Q60 -100 58 -130 L76 -134 Q82 -120 70 -116 Q64 -96 50 -72 Z" fill="#c8995c" />
          <rect x={-20} y={-112} width={36} height={14} rx={4} fill="#a8543b" />
          <circle cx={72} cy={-128} r={2.2} fill="#222" />
        </g>
      );
    case "lion": case "bear":
      return (
        <g className="c-breathe" style={d}>
          {[-30, -14, 18, 32].map((x) => <rect key={x} x={x} y={-30} width={10} height={30} rx={4} fill={kind === "lion" ? "#c48a3e" : "#5a3d2b"} />)}
          <rect x={-44} y={-70} width={90} height={46} rx={23} fill={kind === "lion" ? "#d9a050" : "#6b4a33"} />
          {kind === "lion" && <circle cx={50} cy={-70} r={34} fill="#9a5a2a" />}
          <circle cx={52} cy={-68} r={22} fill={kind === "lion" ? "#e0aa5a" : "#7a5a40"} />
          <circle cx={60} cy={-72} r={2.6} fill="#222" />
          <path d="M-44 -56 q-24 -6 -20 -30" stroke={kind === "lion" ? "#c48a3e" : "#5a3d2b"} strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      );
    case "pig":
      return <g className="c-graze" style={d}><ellipse cx={0} cy={-26} rx={30} ry={20} fill="#e0a8a0" /><ellipse cx={32} cy={-28} rx={10} ry={8} fill="#d6968c" /><rect x={-16} y={-10} width={6} height={10} fill="#c7857b" /><rect x={10} y={-10} width={6} height={10} fill="#c7857b" /></g>;
    case "snake":
      return (
        <g className="c-sway" style={d}>
          <path d="M-60 0 C-40 -20 -20 20 0 0 C20 -20 30 -60 10 -80 C0 -90 18 -100 26 -92" stroke="#4f7a3a" strokeWidth={10} fill="none" strokeLinecap="round" />
          <circle cx={28} cy={-92} r={8} fill="#4f7a3a" /><circle cx={31} cy={-94} r={2} fill="#fff" />
          <path d="M36 -90 l10 2 l-4 -4 M46 -88 l-2 4" stroke="#c0392b" strokeWidth={2} />
        </g>
      );
    case "fish":
      return <g className="c-float" style={d}><path d="M0 0 Q20 -14 40 0 Q20 14 0 0 Z M0 0 l-12 -10 v20 Z" fill="#c8d6dd" /><circle cx={30} cy={-2} r={2} fill="#223" /></g>;
    case "bigfish":
      return (
        <g className="c-float" style={d}>
          <path d="M-160 0 Q-40 -110 140 -20 Q150 0 140 20 Q-40 90 -160 0 Z" fill="#4a6f86" />
          <path d="M-160 0 l-60 -50 l10 50 l-10 50 Z" fill="#3c5d72" />
          <path d="M60 10 Q100 30 140 10" stroke="#2a4456" strokeWidth={4} fill="none" />
          <circle cx={90} cy={-26} r={7} fill="#fff" /><circle cx={92} cy={-26} r={4} fill="#123" />
        </g>
      );
    case "eagle":
    case "dove": case "raven": case "birds": {
      const col = kind === "raven" ? "#1f1f26" : kind === "eagle" ? "#6b4a2b" : "#fbf8f1";
      const n = kind === "birds" ? 5 : 1;
      return (
        <g>
          {Array.from({ length: n }, (_, i) => (
            <g key={i} transform={`translate(${i * 46 - (n - 1) * 23} ${-(i % 2) * 24})`}><g className="c-fly" style={{ animationDelay: `${-i * 0.6 - r() * 2}s` }}>
              <g className="c-flapbird"><path d="M0 0 Q-18 -20 -36 -6 Q-18 -10 0 0 Q18 -10 36 -6 Q18 -20 0 0 Z" fill={kind === "birds" ? "#3a3340" : col} /></g>
              <ellipse cx={0} cy={2} rx={10} ry={6} fill={kind === "birds" ? "#3a3340" : col} />
            </g></g>
          ))}
        </g>
      );
    }
    case "locusts": case "frogs":
      return (
        <g>
          {Array.from({ length: 14 }, (_, i) => (
            <g key={i} transform={`translate(${(r() - 0.5) * 300} ${-r() * (kind === "locusts" ? 260 : 20)})`}><g className={kind === "locusts" ? "c-fly" : "c-bounce"} style={{ animationDelay: `${-r() * 3}s` }}>
              {kind === "locusts" ? <ellipse rx={9} ry={3} fill="#6b6a2a" /> : <ellipse rx={11} ry={8} fill="#5f8a3a" />}
            </g></g>
          ))}
        </g>
      );
  }
  return null;
}

/** Large background buildings. */
function City({ seed, color = "#d8c4a0" }: { seed: number; color?: string }) {
  const r = rng(seed);
  const blocks = Array.from({ length: 9 }, (_, i) => ({ x: -260 + i * 58 + r() * 12, w: 50 + r() * 26, h: 60 + r() * 110, i }));
  return (
    <g>
      {blocks.map((b) => (
        <g key={b.i}>
          <rect x={b.x} y={-b.h} width={b.w} height={b.h} fill={b.i % 2 ? color : shade(color, -0.08)} />
          <rect x={b.x + b.w * 0.3} y={-b.h + 18} width={10} height={14} rx={5} fill={shade(color, -0.45)} />
          {b.h > 120 && <rect x={b.x + b.w * 0.6} y={-b.h + 50} width={10} height={14} rx={5} fill={shade(color, -0.45)} />}
        </g>
      ))}
      <rect x={-270} y={-50} width={540} height={50} fill={shade(color, -0.12)} />
    </g>
  );
}

function Walls({ color = "#c9b48a", gate = true }: { color?: string; gate?: boolean }) {
  return (
    <g>
      <rect x={-320} y={-130} width={640} height={130} fill={color} />
      {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-320 + i * 40} y={-148} width={24} height={20} fill={color} />)}
      {[-260, 260].map((x) => <g key={x}><rect x={x - 40} y={-190} width={80} height={190} fill={shade(color, -0.06)} />{Array.from({ length: 3 }, (_, i) => <rect key={i} x={x - 40 + i * 30} y={-206} width={20} height={18} fill={shade(color, -0.06)} />)}</g>)}
      {Array.from({ length: 4 }, (_, row) => Array.from({ length: 16 }, (_, i) => <rect key={`${row}-${i}`} x={-320 + i * 40 + (row % 2) * 20} y={-120 + row * 30} width={38} height={2} fill={shade(color, -0.15)} />))}
      {gate && <path d="M-46 0 L-46 -80 Q0 -126 46 -80 L46 0 Z" fill="#4a3426" />}
    </g>
  );
}

function Temple({ gold = false }: { gold?: boolean }) {
  const c = gold ? "#e9d39a" : "#e2d6bd";
  return (
    <g>
      <rect x={-220} y={-30} width={440} height={30} fill={shade(c, -0.1)} />
      <rect x={-140} y={-250} width={280} height={220} fill={c} />
      <path d="M-160 -250 L0 -320 L160 -250 Z" fill={shade(c, -0.05)} />
      {[-110, -55, 0, 55, 110].map((x) => <rect key={x} x={x - 10} y={-240} width={20} height={210} fill={shade(c, 0.25)} />)}
      <rect x={-30} y={-130} width={60} height={100} fill="#6a4a30" />
      <rect x={-140} y={-256} width={280} height={10} fill={GOLD} />
    </g>
  );
}

function Tent({ seed }: { seed: number }) {
  const r = rng(seed);
  const c = ["#5a4436", "#6b5242", "#4a3a30", "#7a5a3f"][Math.floor(r() * 4)];
  return (
    <g>
      <path d="M-120 0 L-90 -110 L0 -140 L90 -110 L120 0 Z" fill={c} />
      <path d="M-120 0 L-90 -110 L-60 0 Z" fill={shade(c, -0.15)} />
      {[-70, -30, 10, 50].map((x) => <path key={x} d={`M${x} -128 L${x + 10} 0`} stroke={shade(c, 0.12)} strokeWidth={4} />)}
      <path d="M-20 0 L0 -90 L20 0 Z" fill="#2a1d16" />
      <path d="M90 -110 L140 0 M-90 -110 L-140 0" stroke="#3a2a20" strokeWidth={2} />
    </g>
  );
}

function House({ seed }: { seed: number }) {
  const r = rng(seed);
  const c = ["#d9c49c", "#cdb48a", "#e2cfa8"][Math.floor(r() * 3)];
  return (
    <g>
      <rect x={-90} y={-130} width={180} height={130} fill={c} />
      <rect x={-96} y={-140} width={192} height={14} fill={shade(c, -0.18)} />
      <rect x={-20} y={-80} width={40} height={80} rx={4} fill="#5a3d2b" />
      <rect x={40} y={-104} width={26} height={22} rx={3} fill="#3a2a20" />
      <path d="M-90 -140 L-90 -180 L-40 -180 L-40 -140" fill="none" stroke={shade(c, -0.2)} strokeWidth={4} />
    </g>
  );
}

function Ark({ big = true }: { big?: boolean }) {
  return (
    <g transform={`scale(${big ? 1 : 0.6})`}><g className="c-bob">
      <path d="M-260 -40 L260 -40 L210 40 L-210 40 Z" fill={WOOD2} />
      <rect x={-200} y={-140} width={400} height={100} fill={WOOD} />
      {Array.from({ length: 5 }, (_, i) => <rect key={i} x={-200} y={-130 + i * 20} width={400} height={2} fill={WOOD2} />)}
      <path d="M-220 -140 L0 -200 L220 -140 Z" fill="#7a4a2a" />
      <rect x={-30} y={-112} width={60} height={50} fill="#3a2418" />
      {[-140, -80, 80, 140].map((x) => <rect key={x} x={x} y={-128} width={24} height={16} fill="#3a2418" />)}
    </g></g>
  );
}

function Boat({ big = false }: { big?: boolean }) {
  return (
    <g transform={`scale(${big ? 1.5 : 1})`}><g className="c-bob">
      <path d="M-150 -40 L150 -40 Q130 20 90 30 L-90 30 Q-130 20 -150 -40 Z" fill={WOOD} />
      <path d="M-150 -40 L150 -40" stroke={WOOD2} strokeWidth={8} />
      <rect x={-4} y={-250} width={8} height={212} fill={WOOD2} />
      <path d="M4 -240 Q100 -160 4 -70 Z" fill={CLOTH} />
      {big && <path d="M-4 -240 Q-80 -170 -4 -90 Z" fill={shade(CLOTH, -0.08)} />}
    </g></g>
  );
}

const DRAW: Record<PropName, (seed: number, face?: "l" | "r") => ReactNode> = {
  tree: (s) => <Tree seed={s} kind="tree" />,
  olive: (s) => <Tree seed={s} kind="olive" />,
  "tree-fruit": (s) => <Tree seed={s} kind="fruit" />,
  fig: (s) => <Tree seed={s} kind="fig" />,
  palm: (s) => <Palm seed={s} />,
  vine: () => (
    <g>
      {[-60, 0, 60].map((x) => <rect key={x} x={x - 3} y={-110} width={6} height={110} fill={WOOD2} />)}
      <path d="M-70 -100 L70 -100" stroke={WOOD2} strokeWidth={5} />
      {[-50, -10, 30, 60].map((x) => <g key={x} className="c-sway"><circle cx={x} cy={-90} r={22} fill="#5f8f4e" /><g fill="#6d3a7a">{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={x - 6 + (k % 2) * 10} cy={-70 + k * 6} r={5} />)}</g></g>)}
    </g>
  ),
  bush: () => <g className="c-sway"><circle cx={-24} cy={-26} r={30} fill="#6a8a4a" /><circle cx={18} cy={-34} r={36} fill="#7a9a56" /><circle cx={42} cy={-18} r={22} fill="#6a8a4a" /></g>,
  burningbush: () => (
    <g>
      <circle cx={0} cy={-70} r={110} fill="url(#c-glow)" />
      <circle cx={-24} cy={-26} r={30} fill="#6a8a4a" /><circle cx={18} cy={-34} r={36} fill="#7a9a56" />
      <Flame s={1.6} x={-10} y={-20} /><Flame s={1.1} x={26} y={-30} /><Flame s={0.9} x={-38} y={-14} />
    </g>
  ),
  reeds: (s) => { const r = rng(s); return <g className="c-sway">{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 10 - 60} 0 Q${i * 10 - 56 + r() * 10} -60 ${i * 10 - 50} ${-90 - r() * 40}`} stroke="#8a9a5a" strokeWidth={4} fill="none" />)}</g>; },
  flowers: (s) => { const r = rng(s); return <g>{Array.from({ length: 14 }, (_, i) => <circle key={i} cx={(r() - 0.5) * 220} cy={-r() * 20} r={5} fill={["#e07a8a", "#f2d06a", "#fbf6ea", "#b28ad6"][i % 4]} />)}</g>; },
  rock: () => <path d="M-60 0 Q-70 -50 -20 -70 Q30 -84 60 -40 Q72 -10 60 0 Z" fill={STONE2} />,
  rocks: () => <g><path d="M-120 0 Q-130 -40 -90 -50 Q-50 -56 -40 0 Z" fill={STONE2} /><path d="M20 0 Q10 -70 60 -76 Q110 -70 104 0 Z" fill={STONE} /></g>,
  stone: () => <g><ellipse cx={0} cy={-26} rx={44} ry={28} fill={STONE} /><path d="M-30 -30 Q0 -44 30 -30" stroke={STONE2} strokeWidth={3} fill="none" /></g>,
  sheaves: () => <g>{[-50, 0, 50].map((x) => <g key={x} transform={`translate(${x} 0)`}><path d="M-16 0 L-6 -80 L6 -80 L16 0 Z" fill="#d9b25a" /><rect x={-12} y={-50} width={24} height={6} fill="#a8803a" /></g>)}</g>,
  grain: (s) => { const r = rng(s); return <g className="c-sway">{Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${i * 14 - 126} 0 L${i * 14 - 124 + r() * 6} ${-60 - r() * 20}`} stroke="#d9b25a" strokeWidth={5} strokeLinecap="round" />)}</g>; },
  thorns: () => <path d="M-60 0 L-40 -40 L-20 -10 L0 -56 L20 -12 L40 -44 L60 0 Z" fill="#6a5a3a" />,
  sheep: (s) => <Animal kind="sheep" seed={s} />,
  goat: (s) => <Animal kind="goat" seed={s} />,
  ram: (s) => <Animal kind="ram" seed={s} />,
  lamb: (s) => <Animal kind="lamb" seed={s} />,
  cow: (s) => <Animal kind="cow" seed={s} />,
  ox: (s) => <Animal kind="ox" seed={s} />,
  calf: (s) => <g><rect x={-50} y={-30} width={100} height={30} fill={STONE} /><g transform="translate(0 -30)"><Animal kind="calf" seed={s} /></g></g>,
  donkey: (s) => <Animal kind="donkey" seed={s} />,
  horse: (s) => <Animal kind="horse" seed={s} />,
  camel: (s) => <Animal kind="camel" seed={s} />,
  lion: (s) => <Animal kind="lion" seed={s} />,
  bear: (s) => <Animal kind="bear" seed={s} />,
  snake: (s) => <Animal kind="snake" seed={s} />,
  pig: (s) => <Animal kind="pig" seed={s} />,
  fish: (s) => <Animal kind="fish" seed={s} />,
  bigfish: (s) => <Animal kind="bigfish" seed={s} />,
  dove: (s) => <g transform="translate(0 -260)"><Animal kind="dove" seed={s} /></g>,
  raven: (s) => <g transform="translate(0 -260)"><Animal kind="raven" seed={s} /></g>,
  eagle: (s) => <g transform="translate(0 -280) scale(1.6)"><Animal kind="eagle" seed={s} /></g>,
  birds: (s) => <g transform="translate(0 -300)"><Animal kind="birds" seed={s} /></g>,
  locusts: (s) => <Animal kind="locusts" seed={s} />,
  frogs: (s) => <Animal kind="frogs" seed={s} />,
  tent: (s) => <Tent seed={s} />,
  altar: () => (
    <g>
      {[0, 1, 2].map((row) => [0, 1, 2].map((c) => <rect key={`${row}${c}`} x={-54 + c * 36 + (row % 2) * 6} y={-30 - row * 26} width={34} height={24} rx={5} fill={(row + c) % 2 ? STONE : STONE2} />))}
      <Flame s={1.3} y={-82} />
      <g className="c-rise"><circle cx={0} cy={-170} r={18} fill="#fff" opacity={0.25} /><circle cx={12} cy={-210} r={24} fill="#fff" opacity={0.16} /></g>
    </g>
  ),
  fire: () => <g><Flame s={1.4} /><Flame s={0.9} x={-24} y={2} /><Flame s={1} x={22} y={2} /></g>,
  well: () => (
    <g>
      <ellipse cx={0} cy={-56} rx={60} ry={14} fill="#3a2a20" />
      <path d="M-60 -56 L-60 0 L60 0 L60 -56" fill={STONE} />
      {[0, 1].map((r) => <rect key={r} x={-60} y={-40 + r * 20} width={120} height={2} fill={STONE2} />)}
      <path d="M-50 -56 L-50 -130 L50 -130 L50 -56" stroke={WOOD2} strokeWidth={7} fill="none" />
      <path d="M0 -130 L0 -80" stroke="#6b5a40" strokeWidth={2} /><rect x={-10} y={-84} width={20} height={16} rx={3} fill={WOOD} />
    </g>
  ),
  ark: () => <Ark />,
  boat: () => <Boat />,
  ship: () => <Boat big />,
  tower: () => (
    <g>
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={-130 + i * 22} y={-70 - i * 66} width={260 - i * 44} height={68} fill={i % 2 ? "#c8a16a" : "#d6b27a"} />)}
      <path d="M-130 -70 L130 -70" stroke="#a8804a" strokeWidth={4} />
      <rect x={-20} y={-60} width={40} height={60} fill="#5a3d2b" />
      <path d="M-20 -400 l10 -40 M14 -396 l8 -30" stroke="#8a6a45" strokeWidth={4} />
    </g>
  ),
  city: (s) => <City seed={s} />,
  walls: () => <Walls />,
  gate: () => <Walls gate />,
  fortress: () => <Walls color="#a89a80" gate={false} />,
  ruins: () => <g>{[-120, -40, 60, 130].map((x, i) => <rect key={x} x={x} y={-40 - i * 20} width={50} height={40 + i * 20} fill={STONE2} transform={`rotate(${i * 3 - 4} ${x} 0)`} />)}<g className="c-rise"><circle cx={0} cy={-160} r={40} fill="#555" opacity={0.25} /></g></g>,
  market: () => <g>{[-140, 0, 140].map((x, i) => <g key={x} transform={`translate(${x} 0)`}><rect x={-50} y={-60} width={100} height={60} fill={WOOD} /><path d="M-62 -60 L62 -60 L50 -100 L-50 -100 Z" fill={["#a8543b", "#3f6c8f", "#c7a15a"][i]} /><circle cx={-20} cy={-66} r={10} fill="#e0a040" /><circle cx={8} cy={-66} r={10} fill="#7a9a56" /></g>)}</g>,
  synagogue: () => <g><rect x={-150} y={-190} width={300} height={190} fill="#e2d3b5" /><path d="M-170 -190 L170 -190 L150 -220 L-150 -220 Z" fill="#c9b48a" />{[-100, -40, 40, 100].map((x) => <rect key={x} x={x - 10} y={-180} width={20} height={180} fill="#f2e8d4" />)}<rect x={-24} y={-90} width={48} height={90} rx={20} fill="#5a3d2b" /></g>,
  throne: () => (
    <g>
      <rect x={-70} y={-24} width={140} height={24} fill={GOLD} />
      <rect x={-50} y={-220} width={100} height={200} rx={20} fill="#7a2433" />
      <path d="M-50 -220 Q0 -270 50 -220" fill={GOLD} />
      <rect x={-60} y={-110} width={120} height={20} rx={6} fill={GOLD} />
      <circle cx={0} cy={-244} r={7} fill="#3fa0a0" />
    </g>
  ),
  temple: () => <Temple />,
  tabernacle: () => <g><rect x={-200} y={-90} width={400} height={90} fill="#f2ead6" />{Array.from({ length: 11 }, (_, i) => <rect key={i} x={-200 + i * 40} y={-98} width={4} height={98} fill={WOOD2} />)}<rect x={-60} y={-190} width={180} height={110} fill="#6b4a5a" /><path d="M-60 -190 L120 -190 L120 -200 L-60 -200 Z" fill="#3f6c8f" /><g className="c-float"><rect x={20} y={-360} width={50} height={160} rx={25} fill="#fff" opacity={0.55} /></g></g>,
  house: (s) => <House seed={s} />,
  palace: () => <Temple gold />,
  pillar: () => <g><rect x={-18} y={-150} width={36} height={150} rx={6} fill={STONE} /><rect x={-26} y={-160} width={52} height={14} rx={4} fill={STONE2} /></g>,
  tomb: () => (
    <g>
      <path d="M-160 0 Q-170 -200 0 -220 Q170 -200 160 0 Z" fill="#a89a80" />
      <path d="M-44 0 L-44 -70 Q0 -110 44 -70 L44 0 Z" fill="#2a1d16" />
      <circle cx={92} cy={-56} r={56} fill={STONE} /><circle cx={92} cy={-56} r={40} fill="none" stroke={STONE2} strokeWidth={4} />
    </g>
  ),
  cross: () => <g><rect x={-9} y={-300} width={18} height={300} fill={WOOD2} /><rect x={-80} y={-250} width={160} height={16} fill={WOOD2} /></g>,
  crosses: () => <g>{[-160, 0, 160].map((x, i) => <g key={x} transform={`translate(${x} ${i === 1 ? 0 : 20}) scale(${i === 1 ? 1 : 0.8})`}><rect x={-9} y={-300} width={18} height={300} fill={WOOD2} /><rect x={-80} y={-250} width={160} height={16} fill={WOOD2} /></g>)}</g>,
  manger: () => (
    <g>
      <path d="M-60 0 L-40 -60 M60 0 L40 -60 M-60 -60 L60 0 M60 -60 L-60 0" stroke={WOOD2} strokeWidth={7} />
      <path d="M-56 -76 L56 -76 L40 -40 L-40 -40 Z" fill={WOOD} />
      <path d="M-50 -76 Q0 -100 50 -76" fill="#e8c766" />
    </g>
  ),
  stable: () => <g><path d="M-200 0 L-200 -180 L0 -240 L200 -180 L200 0 Z" fill={WOOD} /><path d="M-160 0 L-160 -150 L160 -150 L160 0 Z" fill="#3a2418" /><path d="M-210 -180 L0 -248 L210 -180" stroke={WOOD2} strokeWidth={12} fill="none" /><circle cx={0} cy={-90} r={120} fill="url(#c-glow)" opacity={0.7} /></g>,
  table: () => (
    <g>
      <rect x={-140} y={-62} width={280} height={14} rx={4} fill={WOOD} />
      <rect x={-130} y={-48} width={10} height={48} fill={WOOD2} /><rect x={120} y={-48} width={10} height={48} fill={WOOD2} />
      <ellipse cx={-60} cy={-68} rx={26} ry={8} fill="#e6d2a8" /><circle cx={10} cy={-74} r={10} fill="#8a4a3a" /><rect x={60} y={-90} width={14} height={26} rx={3} fill="#a8543b" />
    </g>
  ),
  wagon: () => <g className="c-walk"><rect x={-90} y={-80} width={180} height={50} fill={WOOD} /><circle cx={-56} cy={-26} r={26} fill="none" stroke={WOOD2} strokeWidth={8} /><circle cx={56} cy={-26} r={26} fill="none" stroke={WOOD2} strokeWidth={8} /><ellipse cx={0} cy={-86} rx={70} ry={16} fill="#d9b25a" /></g>,
  chariot: () => (
    <g className="c-walk">
      <path d="M-60 -40 L40 -40 L50 -110 L-50 -100 Z" fill="#b08a4a" />
      <circle cx={-10} cy={-30} r={30} fill="none" stroke="#6b4428" strokeWidth={7} /><path d="M-40 -30 L20 -30 M-10 -60 L-10 0" stroke="#6b4428" strokeWidth={4} />
      <g transform="translate(110 0)"><Animal kind="horse" seed={3} /></g>
    </g>
  ),
  stairs: () => (
    <g>
      <path d="M-60 0 L60 -560 L110 -560 L-10 0 Z" fill="#f6e6b8" opacity={0.55} />
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${-50 + i * 8.6} ${-i * 40} L${0 + i * 8.6} ${-i * 40}`} stroke="#fff" strokeWidth={4} opacity={0.8} />)}
    </g>
  ),
  pit: () => <g><ellipse cx={0} cy={-6} rx={90} ry={22} fill="#2a1d16" /><path d="M-90 -6 Q0 -30 90 -6" stroke={STONE2} strokeWidth={10} fill="none" /></g>,
  furnace: () => (
    <g>
      <path d="M-160 0 L-120 -260 L120 -260 L160 0 Z" fill="#7a5a44" />
      <path d="M-80 0 L-80 -120 Q0 -180 80 -120 L80 0 Z" fill="#ff8a3d" />
      <Flame s={2.4} x={-30} y={-6} /><Flame s={2} x={40} y={-6} /><circle cx={0} cy={-90} r={120} fill="url(#c-glow)" />
    </g>
  ),
  idol: () => <g><rect x={-40} y={-30} width={80} height={30} fill={STONE2} /><path d="M-24 -30 L-20 -150 Q0 -170 20 -150 L24 -30 Z" fill={GOLD} /><circle cx={0} cy={-160} r={20} fill={GOLD} /></g>,
  statue: () => <g><rect x={-50} y={-40} width={100} height={40} fill={STONE2} /><path d="M-30 -40 L-26 -320 L26 -320 L30 -40 Z" fill={GOLD} /><circle cx={0} cy={-340} r={28} fill={GOLD} /></g>,
  "ark-covenant": () => (
    <g>
      <rect x={-70} y={-70} width={140} height={60} rx={4} fill={GOLD} />
      <rect x={-90} y={-30} width={180} height={7} fill="#b88a2a" />
      <path d="M-60 -70 Q-40 -120 -10 -90 M60 -70 Q40 -120 10 -90" stroke="#f2d070" strokeWidth={8} fill="none" />
      <circle cx={0} cy={-100} r={80} fill="url(#c-glow)" />
    </g>
  ),
  lampstand: () => <g><rect x={-6} y={-150} width={12} height={150} fill={GOLD} /><path d="M-60 -150 Q-60 -80 0 -80 Q60 -80 60 -150 M-36 -150 Q-36 -100 0 -100 Q36 -100 36 -150" stroke={GOLD} strokeWidth={8} fill="none" />{[-60, -36, -12, 12, 36, 60, 0].map((x) => <Flame key={x} s={0.32} x={x} y={-152} />)}</g>,
  bed: () => <g><rect x={-90} y={-40} width={180} height={30} rx={8} fill={WOOD} /><rect x={-90} y={-56} width={180} height={18} rx={8} fill={CLOTH} /></g>,
  window: () => <g><rect x={-50} y={-300} width={100} height={130} rx={50} fill="#9fc4e0" /><rect x={-56} y={-306} width={112} height={142} rx={56} fill="none" stroke="#8a6a4a" strokeWidth={8} /></g>,
  prisonbars: () => <g><rect x={-70} y={-320} width={140} height={110} fill="#1a1a22" />{[-50, -25, 0, 25, 50].map((x) => <rect key={x} x={x - 3} y={-320} width={6} height={110} fill="#6a6a72" />)}</g>,
  pyramid: () => <g><path d="M-260 0 L0 -260 L260 0 Z" fill="#d9b77a" /><path d="M0 -260 L260 0 L80 0 Z" fill="#c39d5e" /></g>,
  scroll: () => <g transform="translate(0 -60)"><rect x={-40} y={-24} width={80} height={48} fill="#f1e4c4" /><rect x={-48} y={-30} width={12} height={60} rx={6} fill={WOOD} /><rect x={36} y={-30} width={12} height={60} rx={6} fill={WOOD} />{[0, 1, 2, 3].map((i) => <rect key={i} x={-30} y={-14 + i * 9} width={60} height={2} fill="#9a8a6a" />)}</g>,
  book: () => <g transform="translate(0 -60)"><path d="M0 -20 Q-30 -30 -56 -20 L-56 20 Q-30 10 0 20 Q30 10 56 20 L56 -20 Q30 -30 0 -20 Z" fill="#f1e4c4" stroke="#8a6a4a" strokeWidth={3} /></g>,
  tablets: () => <g><path d="M-62 0 L-62 -110 Q-62 -140 -32 -140 Q-2 -140 -2 -110 L-2 0 Z" fill={STONE} /><path d="M2 0 L2 -110 Q2 -140 32 -140 Q62 -140 62 -110 L62 0 Z" fill={STONE} />{[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={-52} y={-110 + i * 20} width={40} height={3} fill={STONE2} /><rect x={12} y={-110 + i * 20} width={40} height={3} fill={STONE2} /></g>)}</g>,
  sword: () => <g transform="translate(0 -40) rotate(-30)"><rect x={-3} y={-80} width={6} height={80} fill="#d6dade" /><rect x={-14} y={0} width={28} height={6} fill="#b08a4a" /></g>,
  spear: () => <g transform="rotate(-12)"><rect x={-2} y={-200} width={4} height={200} fill={WOOD2} /><path d="M-7 -196 L0 -226 L7 -196 Z" fill="#c9ccd1" /></g>,
  shield: () => <g transform="translate(0 -44)"><circle r={40} fill="#b08a4a" /><circle r={28} fill="#8a3a2e" /><circle r={8} fill="#e4b947" /></g>,
  sling: () => <g transform="translate(0 -30)"><path d="M0 0 Q20 30 40 0" stroke="#6b4a2b" strokeWidth={3} fill="none" /><circle cx={20} cy={16} r={7} fill={STONE2} /></g>,
  harp: () => <g transform="translate(0 -20)"><path d="M-30 0 L-30 -110 Q30 -100 30 -40 L30 0 Z" fill="none" stroke={GOLD} strokeWidth={8} />{[-18, -6, 6, 18].map((x) => <path key={x} d={`M${x} -2 L${x} ${-100 + (x + 30) * 1.2}`} stroke="#f6e9c4" strokeWidth={2} />)}</g>,
  trumpet: () => <g transform="translate(0 -40) rotate(-20)"><path d="M0 0 L80 -6 L100 -24 L100 24 L80 6 Z" fill={GOLD} /></g>,
  cup: () => <g transform="translate(0 -10)"><path d="M-18 -50 L18 -50 Q16 -20 0 -16 Q-16 -20 -18 -50 Z" fill="#d6dade" /><rect x={-3} y={-18} width={6} height={14} fill="#d6dade" /><rect x={-12} y={-6} width={24} height={5} rx={2} fill="#d6dade" /></g>,
  bread: () => <g>{[-30, 0, 30].map((x) => <ellipse key={x} cx={x} cy={-14} rx={22} ry={13} fill="#d8a45a" />)}</g>,
  basket: () => <g><path d="M-50 -60 L50 -60 L40 0 L-40 0 Z" fill="#b8884a" />{[0, 1, 2].map((i) => <rect key={i} x={-46} y={-50 + i * 16} width={92} height={3} fill="#8a6a35" />)}<ellipse cx={-14} cy={-64} rx={16} ry={9} fill="#d8a45a" /><ellipse cx={16} cy={-64} rx={16} ry={9} fill="#d8a45a" /><path d="M-10 -72 q20 -12 36 0" fill="#c8d6dd" /></g>,
  jar: () => <path d="M-24 0 Q-34 -50 -16 -80 L-14 -96 L14 -96 L16 -80 Q34 -50 24 0 Z" fill="#b8704a" />,
  jars: () => <g>{[-60, 0, 60].map((x) => <path key={x} transform={`translate(${x} 0)`} d="M-24 0 Q-34 -50 -16 -80 L-14 -96 L14 -96 L16 -80 Q34 -50 24 0 Z" fill="#b8704a" />)}</g>,
  bowl: () => <path d="M-30 -24 L30 -24 Q26 0 0 0 Q-26 0 -30 -24 Z" fill="#a8543b" />,
  sacks: () => <g>{[-40, 10, 50].map((x, i) => <path key={x} d={`M${x - 26} 0 Q${x - 34} -40 ${x - 10} -60 L${x + 10} -60 Q${x + 34} -40 ${x + 26} 0 Z`} fill={i % 2 ? "#c9ad78" : "#b8995e"} />)}</g>,
  coat: () => <g transform="translate(0 -10)"><path d="M-40 0 L-30 -90 L30 -90 L40 0 Z" fill="#c9433a" /><path d="M-36 -20 L36 -20 M-33 -45 L33 -45 M-31 -70 L31 -70" stroke="#3f6c8f" strokeWidth={8} /><path d="M-34 -32 L34 -32" stroke={GOLD} strokeWidth={6} /></g>,
  crown: () => <g transform="translate(0 -20)"><path d="M-30 0 L-30 -30 L-15 -14 L0 -36 L15 -14 L30 -30 L30 0 Z" fill={GOLD} /></g>,
  staff: () => <path d="M0 0 L0 -180 q0 -24 18 -24 q16 0 16 16" stroke={WOOD2} strokeWidth={7} fill="none" strokeLinecap="round" />,
  net: () => <g><path d="M-80 0 Q0 -60 80 0" fill="none" stroke="#9a8a6a" strokeWidth={3} />{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${-70 + i * 20} -8 L${-60 + i * 20} -40`} stroke="#9a8a6a" strokeWidth={2} />)}{[-40, 0, 40].map((x) => <Animal key={x} kind="fish" seed={x + 9} />)}</g>,
  lamp: () => <g transform="translate(0 -10)"><path d="M-26 0 Q0 -24 26 0 Z M20 -6 L34 -14" fill="#b8704a" stroke="#b8704a" strokeWidth={4} /><Flame s={0.4} x={34} y={-14} /></g>,
  gifts: () => <g><rect x={-60} y={-34} width={34} height={34} rx={4} fill={GOLD} /><path d="M-6 0 Q-14 -40 6 -50 Q26 -40 18 0 Z" fill="#8c5a9a" /><rect x={36} y={-28} width={28} height={28} rx={14} fill="#b0303a" /></g>,
  coins: () => <g>{Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={-30 + i * 9} cy={-4 - (i % 3) * 6} rx={9} ry={4} fill={GOLD} stroke="#b88a2a" />)}</g>,
  money: () => <g><path d="M-30 0 Q-40 -40 -14 -54 L14 -54 Q40 -40 30 0 Z" fill="#9c6b3f" />{[0, 1, 2].map((i) => <ellipse key={i} cx={-20 + i * 20} cy={-60} rx={9} ry={4} fill={GOLD} />)}</g>,
  chains: () => <g>{Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx={-50 + i * 20} cy={-10} rx={10} ry={6} fill="none" stroke="#7a7a82" strokeWidth={4} />)}</g>,
  seal: () => <g transform="translate(0 -14)"><circle r={14} fill="#b0303a" /><path d="M-6 0 L6 0 M0 -6 L0 6" stroke="#7a1a22" strokeWidth={3} /></g>,
  anchor: () => <g><path d="M0 -120 L0 0 M-40 -30 Q0 10 40 -30 M-20 -100 L20 -100" stroke="#5a5a62" strokeWidth={8} fill="none" /><circle cx={0} cy={-130} r={10} fill="none" stroke="#5a5a62" strokeWidth={6} /></g>,
  rope: () => <path d="M-80 -10 Q0 10 80 -10" stroke="#a8884a" strokeWidth={6} fill="none" />,
  rainbow: () => (
    <g opacity={0.75}>
      {["#e57373", "#f0a35a", "#ffd54f", "#81c784", "#64b5f6", "#7e6fd0"].map((c, i) => <path key={c} d={`M${-560 + i * 14} 0 A${560 - i * 14} ${420 - i * 14} 0 0 1 ${560 - i * 14} 0`} stroke={c} strokeWidth={14} fill="none" />)}
    </g>
  ),
  bigstar: () => (
    <g className="c-pulse">
      <circle r={70} fill="url(#c-glow)" />
      <path d="M0 -60 L8 -8 L60 0 L8 8 L0 90 L-8 8 L-60 0 L-8 -8 Z" fill="#fffbe6" />
      <path d="M0 0 L-200 380" stroke="#fffbe6" strokeWidth={3} opacity={0.4} />
    </g>
  ),
  moon: () => <g><circle r={44} fill="#f6f0d8" /><circle cx={-12} cy={-6} r={8} fill="#e6dfc2" /><circle cx={14} cy={12} r={6} fill="#e6dfc2" /></g>,
  sun: () => <g className="c-pulse"><circle r={120} fill="url(#c-glow)" /><circle r={54} fill="#fff3c4" /></g>,
  cloud: () => <g className="c-drift" opacity={0.9}><ellipse cx={0} cy={0} rx={120} ry={40} fill="#fbf8f1" /><circle cx={-40} cy={-24} r={40} fill="#fbf8f1" /><circle cx={30} cy={-34} r={50} fill="#fbf8f1" /></g>,
  cloudpillar: () => <g className="c-float" opacity={0.85}><path d="M-50 400 Q-70 200 -40 0 Q0 -60 40 0 Q70 200 50 400 Z" fill="#fbf8f1" /><circle cx={0} cy={0} r={60} fill="#fbf8f1" /></g>,
  firepillar: () => <g><circle cx={0} cy={180} r={220} fill="url(#c-glow)" /><g className="c-flicker"><path d="M-46 440 Q-70 200 -20 0 Q0 -50 20 0 Q70 200 46 440 Z" fill="#ff8a3d" /><path d="M-22 440 Q-34 220 0 60 Q34 220 22 440 Z" fill="#ffd27a" /></g></g>,
  seawall: () => (
    <g>
      <path d="M-600 0 L-600 -520 Q-420 -560 -260 -500 Q-170 -280 -120 0 Z" fill="#2f6a8f" />
      <path d="M600 0 L600 -520 Q420 -560 260 -500 Q170 -280 120 0 Z" fill="#2f6a8f" />
      <path d="M-260 -500 Q-170 -280 -120 0 L-150 0 Q-200 -280 -280 -490 Z M260 -500 Q170 -280 120 0 L150 0 Q200 -280 280 -490 Z" fill="#9fd0e8" opacity={0.7} className="c-pulse" />
      <path d="M-600 -520 Q-420 -560 -260 -500 M600 -520 Q420 -560 260 -500" stroke="#e8f6ff" strokeWidth={10} fill="none" className="c-wavecrest" />
    </g>
  ),
  dovelight: () => <g className="c-float"><circle r={120} fill="url(#c-glow)" /><path d="M0 0 Q-30 -30 -64 -10 Q-30 -16 0 0 Q30 -16 64 -10 Q30 -30 0 0 Z" fill="#fff" /><ellipse cx={0} cy={4} rx={14} ry={8} fill="#fff" /></g>,
};

/** Props drawn behind the cast, near the horizon. */
export const BACK_PROPS: ReadonlySet<AnyProp> = new Set<PropName>(["city", "walls", "gate", "fortress", "temple", "palace", "tower", "pyramid", "ruins", "house", "tent", "ark", "tabernacle", "synagogue", "market", "stable", "tomb", "furnace", "statue", "crosses", "cross"]);
/** Props in the sky. */
export const SKY_PROPS: ReadonlySet<AnyProp> = new Set<PropName>(["rainbow", "bigstar", "moon", "sun", "cloud", "cloudpillar", "firepillar", "dovelight", "stairs", "dove", "raven", "eagle", "birds"]);
/** Props a figure holds or that sit in front of everyone. */
export const SMALL_PROPS: ReadonlySet<AnyProp> = new Set<PropName>(["scroll", "book", "tablets", "sword", "spear", "shield", "sling", "harp", "trumpet", "cup", "bread", "basket", "jar", "jars", "bowl", "sacks", "coat", "crown", "staff", "lamp", "gifts", "coins", "money", "chains", "seal", "anchor", "rope", "flowers", "stone", "net"]);
/** Animals graze in a loose herd when repeated. */
export const ANIMALS: ReadonlySet<AnyProp> = new Set<PropName>(["sheep", "goat", "ram", "lamb", "cow", "ox", "donkey", "camel", "horse", "lion", "bear", "pig", "fish"]);

/** Things that only the films paint are left out of these still pictures. */
export function Prop({ name, seed, face }: { name: AnyProp; seed: number; face?: "l" | "r" }) {
  return name in DRAW ? <>{DRAW[name as PropName](seed, face)}</> : null;
}
