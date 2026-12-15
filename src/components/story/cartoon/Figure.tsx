import type { Pose, Role } from "./vocab";
import { HAIR, ROBES, SKIN, VEILS, rng } from "./palette";

/**
 * A storybook character, drawn facing right; the caller mirrors it to face left.
 * Feet sit at (0, 0). An adult is about 175 units tall.
 */

type PoseSpec = {
  drop: number; // how far the upper body sinks (kneeling, sitting)
  lean: number; // forward lean of the upper body, degrees
  f: number; // front arm angle: 0 hangs down, 90 points forward, 180 straight up
  b: number; // back arm angle
  fl?: number; // arm length factor
  bl?: number;
  head?: number; // head tilt, degrees (negative looks up)
  lie?: boolean;
  anim?: "walk" | "run" | "wave" | "bounce" | "sway" | "breathe" | "work";
  lap?: boolean;
};

const POSE: Record<Pose, PoseSpec> = {
  stand: { drop: 0, lean: 0, f: 12, b: -10, anim: "breathe" },
  walk: { drop: 0, lean: 3, f: 22, b: -18, anim: "walk" },
  run: { drop: 0, lean: 12, f: 70, b: -55, anim: "run" },
  kneel: { drop: 42, lean: 4, f: 28, b: 8, anim: "breathe" },
  pray: { drop: 42, lean: -4, f: 150, b: 140, head: -14, anim: "wave" },
  bow: { drop: 48, lean: 58, f: 70, b: 62, head: 10, anim: "breathe" },
  sit: { drop: 52, lean: 0, f: 30, b: 12, lap: true, anim: "breathe" },
  lie: { drop: 0, lean: 0, f: 8, b: -4, lie: true },
  sleep: { drop: 0, lean: 0, f: 8, b: -4, lie: true, anim: "breathe" },
  dead: { drop: 0, lean: 0, f: 20, b: -14, lie: true },
  point: { drop: 0, lean: 2, f: 96, b: -8, anim: "breathe" },
  carry: { drop: 0, lean: 4, f: 72, b: 70, fl: 0.8, bl: 0.8, anim: "walk" },
  fight: { drop: 0, lean: 6, f: 158, b: 40, anim: "work" },
  weep: { drop: 0, lean: 8, f: 165, b: 160, fl: 0.62, bl: 0.62, head: 14, anim: "breathe" },
  hug: { drop: 0, lean: 8, f: 84, b: 76, anim: "breathe" },
  lead: { drop: 0, lean: 3, f: 64, b: -16, anim: "walk" },
  teach: { drop: 0, lean: 0, f: 112, b: 24, anim: "sway" },
  cheer: { drop: 0, lean: 0, f: 160, b: 152, anim: "wave" },
  reach: { drop: 0, lean: 10, f: 104, b: 30, anim: "breathe" },
  look: { drop: 0, lean: -3, f: 14, b: -6, head: -18, anim: "breathe" },
  throw: { drop: 0, lean: -6, f: 172, b: 46, anim: "work" },
  eat: { drop: 52, lean: 0, f: 122, b: 20, fl: 0.7, lap: true, anim: "breathe" },
  plant: { drop: 20, lean: 42, f: 52, b: 34, anim: "work" },
  build: { drop: 0, lean: 2, f: 128, b: 112, anim: "work" },
  dance: { drop: 0, lean: 0, f: 150, b: 118, anim: "bounce" },
  play: { drop: 52, lean: 0, f: 84, b: 60, lap: true, anim: "sway" },
};

type Look = {
  robe: string;
  robe2: string;
  skin: string;
  hair: string;
  head: "cloth" | "veil" | "hair" | "crown" | "nemes" | "turban" | "helmet" | "angel" | "long" | "crownveil" | "wise" | "child";
  beard?: string;
  short?: boolean; // tunic, legs visible
  scale: number;
  sash?: string;
  extra?: "staff" | "spear" | "breastplate" | "wings" | "mantle" | "gift" | "collar" | "bandage" | "armor";
};

function lookFor(role: Role, r: () => number): Look {
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const skin = pick(SKIN), hair = pick(HAIR), robe = pick(ROBES), robe2 = pick(ROBES);
  switch (role) {
    case "woman": return { robe, robe2, skin, hair, head: "veil", scale: 0.94, sash: robe2 };
    case "oldwoman": return { robe: "#7d6b5c", robe2: "#cfc3ae", skin, hair: "#cfc7bb", head: "veil", scale: 0.9 };
    case "girl": return { robe, robe2, skin, hair, head: "veil", scale: 0.66 };
    case "boy": return { robe, robe2, skin, hair, head: "child", scale: 0.64, short: true };
    case "child": return r() > 0.5 ? { robe, robe2, skin, hair, head: "child", scale: 0.6, short: true } : { robe, robe2, skin, hair, head: "veil", scale: 0.6 };
    case "youth": return { robe, robe2, skin, hair, head: "hair", scale: 0.92, short: true, sash: robe2 };
    case "elder": return { robe, robe2, skin, hair: "#e6e0d6", head: "cloth", beard: "#ece7de", scale: 0.97, sash: robe2, extra: "staff" };
    case "king": return { robe: pick(["#5a2c6e", "#7a2433", "#2f4b7a"]), robe2: "#d8b04c", skin, hair, head: "crown", beard: hair, scale: 1, sash: "#d8b04c", extra: "mantle" };
    case "queen": return { robe: pick(["#5a2c6e", "#7a2433", "#2f6b6a"]), robe2: "#d8b04c", skin, hair, head: "crownveil", scale: 0.95, sash: "#d8b04c" };
    case "pharaoh": return { robe: "#efe6cf", robe2: "#2f5fa3", skin: "#b07a4f", hair, head: "nemes", scale: 1, sash: "#d8b04c", extra: "collar", short: true };
    case "prophet": return { robe: "#7a5a3a", robe2: "#5a4430", skin, hair: "#5a5048", head: "long", beard: "#6e655c", scale: 1, extra: "staff" };
    case "priest": return { robe: "#f1ecdf", robe2: "#3b5f9a", skin, hair, head: "turban", beard: hair, scale: 1, sash: "#c9a74a", extra: "breastplate" };
    case "soldier": return { robe: pick(["#8a3a2e", "#5b4a3a", "#6a3b2a"]), robe2: "#b08a4a", skin, hair, head: "helmet", scale: 0.98, short: true, extra: "spear" };
    case "giant": return { robe: "#5b4a3a", robe2: "#9b8a5a", skin, hair, head: "helmet", beard: hair, scale: 1.55, short: true, extra: "armor" };
    case "angel": return { robe: "#fbf6e8", robe2: "#e8c766", skin: pick(["#e6b98f", "#d9a47a"]), hair: "#e0b45a", head: "angel", scale: 1.05, sash: "#e8c766", extra: "wings" };
    case "jesus": return { robe: "#f2ead8", robe2: "#a83a32", skin: "#c48a5e", hair: "#4a3121", head: "long", beard: "#4a3121", scale: 1, extra: "mantle" };
    case "shepherd": return { robe: pick(["#9c6b3f", "#7a4a3a", "#6b7f4c"]), robe2: "#d8c7a4", skin, hair, head: "cloth", beard: r() > 0.4 ? hair : undefined, scale: 0.97, extra: "staff" };
    case "wiseman": return { robe: pick(["#2f6b6a", "#5a2c6e", "#7a2433"]), robe2: "#d8b04c", skin, hair, head: "wise", beard: hair, scale: 1, sash: "#d8b04c", extra: "gift" };
    case "servant": return { robe: "#d8c7a4", robe2: "#9c6b3f", skin, hair, head: "hair", scale: 0.92, short: true };
    case "farmer": return { robe: pick(["#b5763c", "#6b7f4c"]), robe2: "#d8c7a4", skin, hair, head: "cloth", beard: hair, scale: 0.97, short: true };
    case "fisherman": return { robe: pick(["#3f6c8f", "#5b7c7a", "#9c6b3f"]), robe2: "#d8c7a4", skin, hair, head: "cloth", beard: hair, scale: 0.97, short: true };
    case "leper": return { robe: "#9a958a", robe2: "#cfc7b4", skin: "#b9977a", hair, head: "cloth", scale: 0.95, extra: "bandage" };
    case "baby": return { robe: "#f4efe2", robe2: "#e2d3b5", skin, hair, head: "child", scale: 0.4 };
    default: return { robe, robe2, skin, hair, head: "cloth", beard: r() > 0.25 ? hair : undefined, scale: 1, sash: robe2 };
  }
}

const SHOULDER = -118;
const ARM = 54;

function Arm({ angle, len = 1, look, back, holding }: { angle: number; len?: number; look: Look; back?: boolean; holding?: React.ReactNode }) {
  const L = ARM * len;
  return (
    <g transform={`rotate(${-angle})`}>
      <rect x={-6.5} y={-4} width={13} height={L} rx={6.5} fill={back ? shade(look.robe, -0.12) : look.robe} />
      <circle cx={0} cy={L} r={6.6} fill={look.skin} />
      {holding && <g transform={`translate(0 ${L})`}>{holding}</g>}
    </g>
  );
}

/** Lighten (amt > 0) or darken (amt < 0) a hex colour. */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function Head({ look, tilt }: { look: Look; tilt: number }) {
  const hy = -142;
  const { skin, hair } = look;
  return (
    <g transform={`rotate(${tilt} 0 ${hy + 16})`}>
      {/* back hair / drapes behind the head */}
      {look.head === "veil" && <path d={`M-20 ${hy - 6} Q-2 ${hy - 34} 20 ${hy - 8} L22 ${hy + 34} Q-6 ${hy + 44} -26 ${hy + 40} Z`} fill={look.robe2 === look.robe ? VEILS[0] : look.robe2} />}
      {look.head === "crownveil" && <path d={`M-20 ${hy - 6} Q-2 ${hy - 34} 20 ${hy - 8} L22 ${hy + 34} Q-6 ${hy + 44} -26 ${hy + 40} Z`} fill="#f0e6cf" />}
      {look.head === "cloth" && <path d={`M-21 ${hy - 4} Q0 ${hy - 32} 21 ${hy - 4} L18 ${hy + 26} L-26 ${hy + 30} Z`} fill={look.robe2} />}
      {look.head === "nemes" && <path d={`M-22 ${hy - 6} Q0 ${hy - 34} 22 ${hy - 6} L26 ${hy + 30} L-28 ${hy + 34} Z`} fill="#2f5fa3" />}
      {(look.head === "long" || look.head === "angel") && <path d={`M-19 ${hy - 2} Q0 ${hy - 30} 19 ${hy - 2} L16 ${hy + 26} L-22 ${hy + 28} Z`} fill={hair} />}
      {/* face */}
      <circle cx={0} cy={hy} r={18} fill={skin} />
      <ellipse cx={14} cy={hy + 4} rx={4} ry={5} fill={shade(skin, -0.08)} />
      {/* beard */}
      {look.beard && (
        <>
          <path d={`M-8 ${hy - 2} Q-10 ${hy + 26} 4 ${hy + (look.beard === "#ece7de" ? 44 : 34)} Q18 ${hy + 30} 18 ${hy + 4} Q16 ${hy + 13} 10 ${hy + 13} Q2 ${hy + 13} -8 ${hy - 2} Z`} fill={look.beard} />
          <path d={`M7 ${hy + 9} Q11 ${hy + 11} 15 ${hy + 8.5}`} stroke={shade(look.beard, -0.45)} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        </>
      )}
      {/* eyes and cheek */}
      <circle cx={6} cy={hy - 2} r={2.2} fill="#2a1d16" />
      <circle cx={14} cy={hy - 2} r={2.1} fill="#2a1d16" />
      <circle cx={6.6} cy={hy - 2.7} r={0.7} fill="#fff" />
      <circle cx={14.6} cy={hy - 2.7} r={0.7} fill="#fff" />
      <circle cx={3} cy={hy + 6} r={3.6} fill="#e5806b" opacity={0.28} />
      {!look.beard && <path d={`M8 ${hy + 9} Q11 ${hy + 11.5} 14 ${hy + 9}`} stroke="#6d3b2c" strokeWidth={1.4} fill="none" strokeLinecap="round" />}
      {/* headwear on top */}
      {look.head === "veil" && <path d={`M-20 ${hy + 2} Q-2 ${hy - 34} 21 ${hy - 4} Q4 ${hy - 20} -20 ${hy + 2} Z`} fill={shade(look.robe2 === look.robe ? VEILS[0] : look.robe2, 0.1)} />}
      {look.head === "crownveil" && (
        <>
          <path d={`M-20 ${hy + 2} Q-2 ${hy - 34} 21 ${hy - 4} Q4 ${hy - 20} -20 ${hy + 2} Z`} fill="#f7efdc" />
          <path d={`M-12 ${hy - 18} l4 -12 l5 8 l4 -12 l4 12 l5 -8 l3 13 Z`} fill="#e4b947" />
        </>
      )}
      {look.head === "cloth" && (
        <>
          <path d={`M-21 ${hy + 2} Q-2 ${hy - 36} 22 ${hy - 2} Q6 ${hy - 18} -21 ${hy + 2} Z`} fill={shade(look.robe2, 0.12)} />
          <path d={`M-18 ${hy - 10} Q2 ${hy - 22} 20 ${hy - 10}`} stroke={shade(look.robe2, -0.35)} strokeWidth={3} fill="none" />
        </>
      )}
      {look.head === "hair" && <path d={`M-18 ${hy - 2} Q-4 ${hy - 30} 19 ${hy - 8} Q8 ${hy - 14} 2 ${hy - 10} Q-8 ${hy - 4} -18 ${hy - 2} Z`} fill={look.hair} />}
      {look.head === "child" && <path d={`M-18 ${hy} Q-4 ${hy - 30} 19 ${hy - 8} Q6 ${hy - 12} -2 ${hy - 8} Q-10 ${hy - 2} -18 ${hy} Z`} fill={look.hair} />}
      {(look.head === "long" || look.head === "angel") && <path d={`M-19 ${hy} Q-4 ${hy - 30} 19 ${hy - 6} Q6 ${hy - 14} -4 ${hy - 10} Z`} fill={shade(hair, 0.08)} />}
      {look.head === "crown" && (
        <>
          <path d={`M-18 ${hy - 2} Q-4 ${hy - 28} 19 ${hy - 8} Q6 ${hy - 12} -18 ${hy - 2} Z`} fill={look.hair} />
          <path d={`M-14 ${hy - 14} l3 -15 l6 9 l5 -14 l5 14 l6 -9 l3 15 Z`} fill="#e4b947" stroke="#b88a2a" strokeWidth={1} />
          <circle cx={1} cy={hy - 18} r={2.2} fill="#b0303a" />
        </>
      )}
      {look.head === "nemes" && (
        <>
          <path d={`M-21 ${hy + 2} Q0 ${hy - 36} 22 ${hy - 2} Q6 ${hy - 16} -21 ${hy + 2} Z`} fill="#e4b947" />
          {[0, 1, 2].map((i) => <path key={i} d={`M${-16 + i * 12} ${hy - 22 + i * 2} l2 12`} stroke="#2f5fa3" strokeWidth={4} />)}
        </>
      )}
      {look.head === "turban" && <path d={`M-19 ${hy - 2} Q0 ${hy - 40} 20 ${hy - 4} Q2 ${hy - 12} -19 ${hy - 2} Z`} fill="#fbf7ec" stroke="#d7cdb8" strokeWidth={1.5} />}
      {look.head === "wise" && (
        <>
          <path d={`M-20 ${hy - 2} Q0 ${hy - 44} 21 ${hy - 4} Q2 ${hy - 12} -20 ${hy - 2} Z`} fill={look.robe2} />
          <circle cx={2} cy={hy - 20} r={3.4} fill="#3fa0a0" />
        </>
      )}
      {look.head === "helmet" && (
        <>
          <path d={`M-19 ${hy - 2} Q0 ${hy - 36} 20 ${hy - 2} L20 ${hy + 2} L-19 ${hy + 2} Z`} fill="#b08a4a" />
          <path d={`M-14 ${hy - 20} Q0 ${hy - 46} 16 ${hy - 22} Q2 ${hy - 30} -14 ${hy - 20} Z`} fill="#a83a32" />
        </>
      )}
    </g>
  );
}

function Wings({ color }: { color: string }) {
  return (
    <g className="c-flap" style={{ transformOrigin: "0px -110px" }}>
      <path d="M-6 -118 C-70 -170 -110 -120 -96 -60 C-80 -84 -60 -78 -46 -92 C-40 -70 -24 -72 -10 -84 Z" fill={color} opacity={0.95} />
      <path d="M-10 -112 C-58 -150 -88 -118 -84 -80 C-66 -98 -48 -92 -36 -100 Z" fill="#fff" opacity={0.55} />
    </g>
  );
}

const Staff = () => <path d="M0 -70 L0 70 M0 -70 q0 -16 12 -16 q10 0 10 10" stroke="#6b4a2b" strokeWidth={5} fill="none" strokeLinecap="round" transform="rotate(10)" />;
const Spear = () => <g transform="rotate(4)"><path d="M0 -110 L0 70" stroke="#6b4a2b" strokeWidth={4.5} strokeLinecap="round" /><path d="M-6 -104 L0 -130 L6 -104 Z" fill="#c9ccd1" /></g>;
const Sword = () => <g transform="rotate(180)"><rect x={-3} y={-6} width={6} height={58} rx={2} fill="#d6dade" /><rect x={-10} y={-8} width={20} height={5} rx={2} fill="#b08a4a" /></g>;
const Gift = () => <g transform="translate(-10 -4)"><rect width={20} height={16} rx={3} fill="#e4b947" /><rect x={8} width={4} height={16} fill="#b0303a" /></g>;

export interface FigureProps { role: Role; pose: Pose; seed: number; delay?: number; holding?: "sword" | "staff" | "spear" | "gift" | "none" }

export function Figure({ role, pose, seed, delay = 0 }: FigureProps) {
  const r = rng(seed * 7 + 3);
  const look = lookFor(role, r);
  const p = POSE[pose];
  const top = SHOULDER + p.drop;
  const hemW = look.short ? 22 : 28;
  const hemY = look.short ? -34 + p.drop * 0.2 : -3;
  const robe = `M-17 ${top - 2} Q0 ${top - 8} 17 ${top - 2} L${hemW} ${hemY} Q0 ${hemY + 6} ${-hemW} ${hemY} Z`;
  const frontHold = pose === "fight" ? <Sword /> : look.extra === "gift" ? <Gift /> : null;
  const animClass = p.anim === "walk" ? "c-walk" : p.anim === "run" ? "c-run" : p.anim === "bounce" ? "c-bounce" : p.anim === "sway" ? "c-sway" : p.anim === "work" ? "c-work" : p.anim === "wave" ? "c-breathe" : "c-breathe";
  const style = { animationDelay: `${-delay}s` };

  if (role === "baby") {
    return (
      <g className="c-breathe" style={style}>
        <ellipse cx={0} cy={-2} rx={30} ry={5} fill="#000" opacity={0.16} />
        <path d="M-30 -10 Q-34 -32 -8 -34 L26 -28 Q34 -18 26 -8 Z" fill="#f4efe2" stroke="#ded3bb" strokeWidth={2} />
        <circle cx={22} cy={-24} r={11} fill={look.skin} />
        <path d="M12 -30 Q22 -44 34 -28 Q24 -34 12 -30 Z" fill="#f4efe2" />
        <circle cx={25} cy={-24} r={1.6} fill="#2a1d16" />
      </g>
    );
  }

  const body = (
    <g transform={`rotate(${p.lean} 0 ${-50 + p.drop})`}>
      {look.extra === "wings" && <Wings color="#f6ecd0" />}
      {/* back arm */}
      <g transform={`translate(-8 ${top + 4})`}><g className={p.anim === "wave" ? "c-wave-b" : p.anim === "walk" || p.anim === "run" ? "c-swing-b" : undefined} style={style}>
        <Arm angle={p.b} len={p.bl} look={look} back />
      </g></g>
      {/* robe */}
      <path d={robe} fill={look.robe} />
      <path d={`M2 ${top} L${hemW * 0.55} ${hemY} L${hemW * 0.15} ${hemY + 2} Z`} fill={shade(look.robe, -0.1)} opacity={0.7} />
      {look.extra === "mantle" && <path d={`M-16 ${top} Q4 ${top + 20} 14 ${hemY - 30} L4 ${hemY - 30} Q-6 ${top + 30} -17 ${top + 10} Z`} fill={look.robe2} />}
      {look.sash && <rect x={-19} y={top + 48} width={38} height={7} rx={3} fill={look.sash} opacity={0.9} />}
      {look.extra === "breastplate" && (
        <g>
          <rect x={-12} y={top + 10} width={24} height={30} rx={3} fill="#c9a74a" />
          {[0, 1, 2, 3].map((row) => [0, 1, 2].map((col) => <circle key={`${row}${col}`} cx={-6 + col * 6} cy={top + 16 + row * 6.5} r={2.2} fill={["#b0303a", "#2f6b9a", "#3f8a5a", "#8c5a9a"][(row + col) % 4]} />))}
        </g>
      )}
      {look.extra === "collar" && <path d={`M-17 ${top} Q0 ${top + 22} 17 ${top} Q0 ${top + 10} -17 ${top} Z`} fill="#e4b947" />}
      {look.extra === "armor" && <rect x={-18} y={top + 4} width={36} height={44} rx={8} fill="#8a8f96" />}
      {look.extra === "bandage" && <path d={`M-14 ${top + 20} L14 ${top + 34} M-14 ${top + 40} L14 ${top + 52}`} stroke="#e8e2d2" strokeWidth={5} />}
      {p.lap && <ellipse cx={18} cy={hemY - 8} rx={24} ry={10} fill={look.robe} />}
      {/* head */}
      <g transform={`translate(0 ${p.drop})`}>
        <Head look={look} tilt={p.head ?? 0} />
      </g>
      {/* front arm */}
      <g transform={`translate(8 ${top + 4})`}><g className={p.anim === "wave" ? "c-wave-f" : p.anim === "walk" || p.anim === "run" ? "c-swing-f" : p.anim === "work" ? "c-chop" : undefined} style={style}>
        <Arm angle={p.f} len={p.fl} look={look} holding={frontHold} />
      </g></g>
      {look.extra === "staff" && pose !== "pray" && pose !== "bow" && <g transform={`translate(26 ${-60 + p.drop})`}><Staff /></g>}
      {look.extra === "spear" && pose !== "fight" && <g transform={`translate(-24 ${-56 + p.drop})`}><Spear /></g>}
    </g>
  );

  const feet = (
    <g>
      {look.short && !p.drop && <><rect x={-12} y={hemY - 2} width={9} height={-hemY} rx={4} fill={look.skin} /><rect x={4} y={hemY - 2} width={9} height={-hemY} rx={4} fill={look.skin} /></>}
      <ellipse cx={-6} cy={-3} rx={10} ry={5} fill="#5a3d2b" className={p.anim === "walk" || p.anim === "run" ? "c-step-a" : undefined} style={style} />
      <ellipse cx={10} cy={-3} rx={10} ry={5} fill="#4a3123" className={p.anim === "walk" || p.anim === "run" ? "c-step-b" : undefined} style={style} />
    </g>
  );

  if (p.lie) {
    return (
      <g>
        <ellipse cx={0} cy={0} rx={92} ry={9} fill="#000" opacity={0.16} />
        <g transform="translate(-70 -14) rotate(-90)"><g className={animClass} style={style}>
          <g transform={`scale(${look.scale * 0.9})`}>{body}</g>
        </g></g>
        {pose === "sleep" && <text x={-40} y={-56} fontSize={22} fill="#fff" opacity={0.8} className="c-float" fontFamily="serif">z</text>}
      </g>
    );
  }

  return (
    <g>
      <ellipse cx={0} cy={0} rx={34 * look.scale} ry={7 * look.scale} fill="#000" opacity={0.16} />
      <g transform={`scale(${look.scale})`}>
        <g className={animClass} style={style}>
          {!p.drop && feet}
          {p.lap && <rect x={-30} y={-44} width={52} height={44} rx={10} fill="#9a8a72" />}
          {p.drop > 0 && <ellipse cx={4} cy={-8} rx={30} ry={10} fill={shade(look.robe, -0.08)} />}
          {body}
        </g>
      </g>
    </g>
  );
}

/** Groups: a crowd, an army, the disciples. */
export function Group({ role, seed, pose }: { role: "crowd" | "army" | "disciples"; seed: number; pose: Pose }) {
  const r = rng(seed + 11);
  const count = role === "army" ? 12 : role === "disciples" ? 4 : 8;
  const members = Array.from({ length: count }, (_, i) => {
    const row = role === "army" ? i % 2 : i % 3 === 0 ? 1 : 0;
    const x = (i - (count - 1) / 2) * (role === "army" ? 34 : role === "disciples" ? 54 : 40) + (r() - 0.5) * 10;
    const y = row * -22;
    const sub: Role = role === "army" ? "soldier" : role === "disciples" ? (["man", "fisherman", "youth", "man"] as Role[])[i % 4] : (["man", "woman", "elder", "child", "woman", "youth", "man", "oldwoman"] as Role[])[i % 8];
    return { x, y, row, sub, s: role === "disciples" ? 0.85 : row ? 0.62 : 0.7, i };
  }).sort((a, b) => a.row - b.row ? b.row - a.row : 0);
  return (
    <g>
      {members.map((m) => (
        <g key={m.i} transform={`translate(${m.x} ${m.y}) scale(${m.s}) ${m.i % 2 ? "scale(-1 1)" : ""}`}>
          <Figure role={m.sub} pose={pose === "stand" && role !== "disciples" && m.i % 3 === 1 ? "cheer" : pose} seed={seed + m.i * 13} delay={m.i * 0.37} />
        </g>
      ))}
    </g>
  );
}
