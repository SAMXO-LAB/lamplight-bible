import type { Pose, Role } from "./vocab";
import { HAIR, MANTLES, ROBES, SKIN, rng } from "./palette";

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
  bow: { drop: 46, lean: 38, f: 64, b: 56, head: 12, anim: "breathe" },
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

type HairStyle = "short" | "curly" | "long" | "flow" | "child";
type Cover = "mantle" | "crown" | "crownveil" | "mitre" | "nemes" | "helmet" | "magi";

type Look = {
  robe: string;
  robe2: string;
  skin: string;
  hair: string;
  /** Hair is always drawn, as in church art; headwear sits on top of it. */
  style: HairStyle;
  cover?: Cover;
  coverColor?: string;
  halo?: "cross" | "ring";
  beard?: string;
  longBeard?: boolean;
  short?: boolean; // tunic, legs visible
  scale: number;
  sash?: string;
  /** A himation or mantle worn over one shoulder and across the body. */
  drape?: string;
  extra?: "staff" | "spear" | "breastplate" | "wings" | "gift" | "collar" | "bandage" | "armor";
};

const WHITE_HAIR = "#e6e0d6";
const GREY_HAIR = "#b9b1a6";

function lookFor(role: Role, r: () => number): Look {
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const skin = pick(SKIN), hair = pick(HAIR), robe = pick(ROBES), robe2 = pick(ROBES);
  const mantle = pick(MANTLES.filter((m) => m !== robe));
  const manHair: HairStyle = r() > 0.5 ? "curly" : "short";
  switch (role) {
    case "woman": {
      const covered = r() > 0.3;
      return { robe, robe2, skin, hair, style: "flow", cover: covered ? "mantle" : undefined, coverColor: mantle, drape: covered ? mantle : undefined, scale: 0.94, sash: covered ? undefined : robe2 };
    }
    case "mary": return { robe: "#a8414a", robe2: "#2f5ea8", skin: "#e8bf96", hair: "#5c3a22", style: "flow", cover: "mantle", coverColor: "#2f5ea8", drape: "#2f5ea8", halo: "ring", scale: 0.94 };
    case "joseph": return { robe: "#8a6a3a", robe2: "#d8a748", skin: "#d9a47a", hair: "#5c3a22", style: "short", beard: "#5c3a22", drape: "#d8a748", halo: "ring", scale: 1, extra: "staff" };
    case "oldwoman": return { robe: "#7d6b5c", robe2: "#cfc3ae", skin, hair: "#cfc7bb", style: "flow", cover: "mantle", coverColor: pick(["#cfc3ae", "#5b4a3a", "#4f5d75"]), scale: 0.9 };
    case "girl": return { robe, robe2, skin, hair, style: "flow", scale: 0.66, sash: robe2 };
    case "boy": return { robe, robe2, skin, hair, style: "child", scale: 0.64, short: true };
    case "child": return r() > 0.5 ? { robe, robe2, skin, hair, style: "child", scale: 0.6, short: true } : { robe, robe2, skin, hair, style: "flow", scale: 0.6 };
    case "youth": return { robe, robe2, skin, hair, style: manHair, scale: 0.92, short: true, sash: robe2 };
    case "elder": return { robe, robe2, skin, hair: WHITE_HAIR, style: "long", beard: "#ece7de", longBeard: true, scale: 0.97, drape: mantle, extra: "staff" };
    case "king": return { robe: pick(["#5a2c6e", "#7a2433", "#2f4b7a"]), robe2: "#d8b04c", skin, hair, style: "long", cover: "crown", beard: hair, scale: 1, sash: "#d8b04c", drape: "#a8333d" };
    case "queen": return { robe: pick(["#5a2c6e", "#7a2433", "#2f6b6a"]), robe2: "#d8b04c", skin, hair, style: "flow", cover: "crownveil", coverColor: "#f0e6cf", scale: 0.95, sash: "#d8b04c" };
    case "pharaoh": return { robe: "#efe6cf", robe2: "#2f5fa3", skin: "#b07a4f", hair, style: "short", cover: "nemes", scale: 1, sash: "#d8b04c", extra: "collar", short: true };
    case "prophet": return { robe: "#7a5a3a", robe2: "#5a4430", skin, hair: GREY_HAIR, style: "long", beard: "#c9c1b5", longBeard: true, scale: 1, drape: "#a8543b", extra: "staff" };
    case "priest": return { robe: "#f1ecdf", robe2: "#3b5f9a", skin, hair, style: "long", cover: "mitre", beard: hair, longBeard: true, scale: 1, sash: "#c9a74a", extra: "breastplate" };
    case "soldier": return { robe: pick(["#8a3a2e", "#5b4a3a", "#6a3b2a"]), robe2: "#b08a4a", skin, hair, style: "short", cover: "helmet", scale: 0.98, short: true, extra: "spear" };
    case "giant": return { robe: "#5b4a3a", robe2: "#9b8a5a", skin, hair, style: "short", cover: "helmet", beard: hair, scale: 1.55, short: true, extra: "armor" };
    case "angel": return { robe: "#fbf6e8", robe2: "#e8c766", skin: pick(["#f0cba6", "#e8bf96"]), hair: "#d9a84e", style: "flow", halo: "ring", scale: 1.05, sash: "#e8c766", extra: "wings" };
    case "jesus": return { robe: "#f2ead8", robe2: "#a83a32", skin: "#d9a47a", hair: "#5c3a22", style: "long", beard: "#5c3a22", halo: "cross", scale: 1, drape: "#a83a32" };
    case "shepherd": return { robe: pick(["#9c6b3f", "#7a4a3a", "#6b7f4c"]), robe2: "#d8c7a4", skin, hair, style: manHair, beard: r() > 0.4 ? hair : undefined, scale: 0.97, extra: "staff" };
    case "wiseman": return { robe: pick(["#2f6b6a", "#5a2c6e", "#7a2433"]), robe2: "#d8b04c", skin, hair, style: "long", cover: "magi", beard: r() > 0.3 ? hair : undefined, scale: 1, sash: "#d8b04c", drape: pick(["#d8b04c", "#a8333d", "#2f5ea8"]), extra: "gift" };
    case "servant": return { robe: "#d8c7a4", robe2: "#9c6b3f", skin, hair, style: manHair, scale: 0.92, short: true };
    case "farmer": return { robe: pick(["#b5763c", "#6b7f4c"]), robe2: "#d8c7a4", skin, hair, style: manHair, beard: hair, scale: 0.97, short: true };
    case "fisherman": return { robe: pick(["#3f6c8f", "#5b7c7a", "#9c6b3f"]), robe2: "#d8c7a4", skin, hair, style: "curly", beard: hair, scale: 0.97, short: true };
    case "leper": return { robe: "#9a958a", robe2: "#cfc7b4", skin: "#b9977a", hair: GREY_HAIR, style: "short", scale: 0.95, extra: "bandage" };
    case "baby": return { robe: "#f4efe2", robe2: "#e2d3b5", skin, hair, style: "child", scale: 0.4 };
    default: return { robe, robe2, skin, hair, style: manHair, beard: r() > 0.25 ? hair : undefined, scale: 1, drape: r() > 0.5 ? mantle : undefined };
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

function Halo({ kind, hy }: { kind: "cross" | "ring"; hy: number }) {
  const cy = hy - 6;
  return (
    <g>
      <circle cx={-1} cy={cy} r={30} fill="#f6dc86" opacity={0.85} />
      <circle cx={-1} cy={cy} r={30} fill="none" stroke="#d9a93c" strokeWidth={2.2} />
      <circle cx={-1} cy={cy} r={24} fill="none" stroke="#fff3c8" strokeWidth={1.4} opacity={0.8} />
      {kind === "cross" && (
        <g fill="#c0533a" opacity={0.78}>
          {/* a cross pattée: the arms widen toward the rim */}
          <path d={`M-4 ${cy - 21} L2 ${cy - 21} L5 ${cy - 29.5} L-7 ${cy - 29.5} Z`} />
          <path d={`M-21 ${cy - 3} L-21 ${cy + 4} L-30 ${cy + 7} L-30 ${cy - 6} Z`} />
          <path d={`M20 ${cy - 3} L20 ${cy + 4} L28.5 ${cy + 7} L28.5 ${cy - 6} Z`} />
        </g>
      )}
    </g>
  );
}

function Head({ look, tilt, blink = 0 }: { look: Look; tilt: number; blink?: number }) {
  const hy = -142;
  const { skin, hair, style, cover } = look;
  const dark = shade(hair, -0.28);
  const lightHair = shade(hair, 0.1);
  const mantle = look.coverColor ?? look.robe2;
  const strands = (d: string) => <path d={d} stroke={dark} strokeWidth={1.3} fill="none" strokeLinecap="round" opacity={0.6} />;
  return (
    <g transform={`rotate(${tilt} 0 ${hy + 16})`}>
      {look.halo && <Halo kind={look.halo} hy={hy} />}
      {/* drapes behind the head */}
      {(cover === "mantle" || cover === "crownveil") && (
        <path d={`M-2 ${hy - 25} Q-28 ${hy - 28} -29 ${hy + 4} L-33 ${hy + 50} Q-12 ${hy + 58} 10 ${hy + 46} Q-2 ${hy + 32} -6 ${hy + 16} Z`} fill={shade(mantle, -0.12)} />
      )}
      {cover === "nemes" && <path d={`M-22 ${hy - 6} Q0 ${hy - 34} 22 ${hy - 6} L26 ${hy + 30} L-28 ${hy + 34} Z`} fill="#2f5fa3" />}
      {/* hair behind the head */}
      {style === "long" && (
        <>
          <path d={`M-16 ${hy - 14} Q-27 ${hy + 2} -25 ${hy + 30} Q-14 ${hy + 37} -3 ${hy + 32} L2 ${hy + 18} Q-6 ${hy + 6} -4 ${hy - 6} Z`} fill={hair} />
          {strands(`M-19 ${hy + 4} Q-20 ${hy + 18} -17 ${hy + 30}`)}
          {strands(`M-12 ${hy + 8} Q-12 ${hy + 20} -9 ${hy + 31}`)}
        </>
      )}
      {style === "flow" && (
        <>
          <path d={`M-16 ${hy - 14} Q-28 ${hy + 4} -27 ${hy + 34} Q-24 ${hy + 46} -16 ${hy + 48} Q-14 ${hy + 40} -6 ${hy + 44} Q2 ${hy + 36} 0 ${hy + 22} Q-6 ${hy + 8} -4 ${hy - 6} Z`} fill={hair} />
          {strands(`M-21 ${hy + 6} Q-23 ${hy + 24} -19 ${hy + 42}`)}
          {strands(`M-13 ${hy + 10} Q-14 ${hy + 26} -9 ${hy + 40}`)}
        </>
      )}
      {(style === "short" || style === "child") && <path d={`M-18 ${hy - 8} Q-23 ${hy + 8} -14 ${hy + 17} Q-8 ${hy + 16} -4 ${hy + 8} L-4 ${hy - 6} Z`} fill={hair} />}
      {style === "curly" && (
        <g fill={hair}>
          <circle cx={-13} cy={hy - 12} r={9} />
          <circle cx={-17} cy={hy - 1} r={8} />
          <circle cx={-13} cy={hy + 10} r={7} />
          <circle cx={-3} cy={hy - 18} r={9} />
        </g>
      )}
      {/* face */}
      <circle cx={0} cy={hy} r={18} fill={skin} />
      <ellipse cx={14} cy={hy + 4} rx={4} ry={5} fill={shade(skin, -0.08)} />
      {/* ear, where the hair leaves it showing */}
      {(style === "short" || style === "curly" || style === "child") && cover !== "helmet" && cover !== "nemes" && (
        <ellipse cx={-3} cy={hy + 2} rx={3.6} ry={5} fill={shade(skin, -0.1)} />
      )}
      {/* beard with moustache */}
      {look.beard && (
        <>
          <path d={`M-7 ${hy - 4} Q-11 ${hy + 24} 3 ${hy + (look.longBeard ? 48 : 33)} Q${look.longBeard ? 20 : 18} ${hy + (look.longBeard ? 34 : 28)} 18 ${hy + 4} Q16 ${hy + 13} 10 ${hy + 13} Q2 ${hy + 13} -7 ${hy - 4} Z`} fill={look.beard} />
          {look.longBeard && strands(`M4 ${hy + 18} Q5 ${hy + 30} 3 ${hy + 42}`)}
          <path d={`M4.5 ${hy + 8.5} Q10.5 ${hy + 3.6} 18 ${hy + 7.6}`} stroke={shade(look.beard, -0.06)} strokeWidth={2.8} fill="none" strokeLinecap="round" />
          <path d={`M8 ${hy + 11.6} Q11 ${hy + 12.8} 14 ${hy + 11.2}`} stroke={shade(look.beard, -0.5)} strokeWidth={1.3} fill="none" strokeLinecap="round" />
        </>
      )}
      {/* brows, eyes and cheek */}
      <path d={`M3.6 ${hy - 7.4} Q6.4 ${hy - 9.2} 9 ${hy - 7.6} M11.6 ${hy - 7.6} Q14.2 ${hy - 9.2} 17 ${hy - 7.4}`} stroke={shade(look.beard ?? hair, -0.2)} strokeWidth={1.3} fill="none" strokeLinecap="round" opacity={0.8} />
      <g className="c-blink" style={{ animationDelay: `${-blink}s` }}>
        <circle cx={6} cy={hy - 2} r={2.2} fill="#2a1d16" />
        <circle cx={14} cy={hy - 2} r={2.1} fill="#2a1d16" />
        <circle cx={6.6} cy={hy - 2.7} r={0.7} fill="#fff" />
        <circle cx={14.6} cy={hy - 2.7} r={0.7} fill="#fff" />
      </g>
      <circle cx={3} cy={hy + 6} r={3.6} fill="#e5806b" opacity={0.28} />
      {!look.beard && <path d={`M8 ${hy + 9} Q11 ${hy + 11.5} 14 ${hy + 9}`} stroke="#6d3b2c" strokeWidth={1.4} fill="none" strokeLinecap="round" />}
      {/* hair on top of the head */}
      {(style === "short" || style === "child") && (
        <path d={`M-19 ${hy + 2} Q-21 ${hy - 22} 2 ${hy - 21} Q15 ${hy - 20} 19 ${hy - 7} Q13 ${hy - 12} 8 ${hy - 11} Q3 ${hy - 14} -1 ${hy - 10} Q-6 ${hy - 6} -7 ${hy + 2} Q-12 ${hy - 1} -19 ${hy + 2} Z`} fill={hair} />
      )}
      {style === "curly" && (
        <g fill={hair}>
          <path d={`M-19 ${hy + 2} Q-21 ${hy - 20} 0 ${hy - 20} L-6 ${hy - 4} Q-12 ${hy - 1} -19 ${hy + 2} Z`} />
          <circle cx={3} cy={hy - 16} r={7} />
          <circle cx={11} cy={hy - 16} r={6} />
          <circle cx={17} cy={hy - 11} r={4.4} />
          <circle cx={-6} cy={hy - 12} r={6} />
        </g>
      )}
      {(style === "long" || style === "flow") && (
        <>
          {/* parted in the middle and swept back, as in icons and Renaissance painting */}
          <path d={`M5 ${hy - 20} Q-14 ${hy - 24} -19 ${hy - 2} Q-18 ${hy + 12} -11 ${hy + 22} Q-9 ${hy + 6} -5 ${hy - 2} Q-1 ${hy - 12} 5 ${hy - 15} Z`} fill={hair} />
          <path d={`M5 ${hy - 20} Q16 ${hy - 20} 19.5 ${hy - 5} Q15 ${hy - 13} 5 ${hy - 15} Z`} fill={lightHair} />
          {strands(`M3 ${hy - 17} Q-8 ${hy - 16} -13 ${hy + 4}`)}
        </>
      )}
      {/* headwear */}
      {(cover === "mantle" || cover === "crownveil") && (
        <>
          <path d={`M-22 ${hy + 6} Q-24 ${hy - 26} 0 ${hy - 26} Q10 ${hy - 26} 13 ${hy - 20} Q2 ${hy - 20} -5 ${hy - 14} Q-12 ${hy - 6} -11 ${hy + 8} Z`} fill={mantle} />
          <path d={`M13 ${hy - 20} Q2 ${hy - 20} -5 ${hy - 14} Q-12 ${hy - 6} -11 ${hy + 8}`} stroke={shade(mantle, 0.35)} strokeWidth={1.6} fill="none" />
        </>
      )}
      {cover === "crownveil" && <path d={`M-10 ${hy - 20} l3 -12 l5 8 l4 -12 l4 12 l5 -8 l3 13 Q2 ${hy - 26} -10 ${hy - 20} Z`} fill="#e4b947" stroke="#b88a2a" strokeWidth={1} />}
      {cover === "crown" && (
        <>
          <path d={`M-14 ${hy - 14} l3 -15 l6 9 l5 -14 l5 14 l6 -9 l3 15 Z`} fill="#e4b947" stroke="#b88a2a" strokeWidth={1} />
          <circle cx={1} cy={hy - 18} r={2.2} fill="#b0303a" />
        </>
      )}
      {cover === "magi" && (
        <>
          <path d={`M-16 ${hy - 12} L-15 ${hy - 26} Q1 ${hy - 31} 18 ${hy - 24} L18 ${hy - 10} Q1 ${hy - 17} -16 ${hy - 12} Z`} fill="#e4b947" stroke="#b88a2a" strokeWidth={1} />
          <path d={`M-15 ${hy - 26} l2 -10 l5 8 l4 -12 l4 12 l5 -9 l3 11`} fill="#e4b947" stroke="#b88a2a" strokeWidth={1} strokeLinejoin="round" />
          <circle cx={-7} cy={hy - 19} r={2} fill="#b0303a" />
          <circle cx={2} cy={hy - 21} r={2.4} fill="#2f6b9a" />
          <circle cx={11} cy={hy - 19} r={2} fill="#3f8a5a" />
        </>
      )}
      {cover === "mitre" && (
        <>
          <path d={`M-15 ${hy - 12} Q-18 ${hy - 34} -5 ${hy - 48} L1 ${hy - 40} L7 ${hy - 50} Q19 ${hy - 34} 17 ${hy - 10} Q1 ${hy - 17} -15 ${hy - 12} Z`} fill="#fbf7ec" stroke="#d7cdb8" strokeWidth={1.4} />
          <path d={`M1 ${hy - 40} L1 ${hy - 15}`} stroke="#c9a74a" strokeWidth={4} />
          <path d={`M-15 ${hy - 12} Q1 ${hy - 18} 17 ${hy - 10} L17 ${hy - 6} Q1 ${hy - 13} -15 ${hy - 7} Z`} fill="#c9a74a" />
        </>
      )}
      {cover === "nemes" && (
        <>
          <path d={`M-21 ${hy + 2} Q0 ${hy - 36} 22 ${hy - 2} Q6 ${hy - 16} -21 ${hy + 2} Z`} fill="#e4b947" />
          {[0, 1, 2].map((i) => <path key={i} d={`M${-16 + i * 12} ${hy - 22 + i * 2} l2 12`} stroke="#2f5fa3" strokeWidth={4} />)}
        </>
      )}
      {cover === "helmet" && (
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
      {look.drape && (
        <>
          <path d={`M-18 ${top} Q-24 ${top + 40} ${-hemW + 2} ${hemY - (look.short ? 2 : 6)} L-6 ${hemY - (look.short ? 4 : 10)} Q-8 ${top + 40} -4 ${top + 4} Z`} fill={shade(look.drape, -0.12)} />
          <path d={`M-17 ${top - 1} Q2 ${top + 6} 20 ${top + 62} L${hemW - 6} ${Math.min(hemY - 8, top + 92)} Q4 ${top + 66} -16 ${top + 22} Z`} fill={look.drape} />
          <path d={`M-12 ${top + 10} Q4 ${top + 26} 16 ${top + 66}`} stroke={shade(look.drape, -0.22)} strokeWidth={1.6} fill="none" opacity={0.7} />
        </>
      )}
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
        <Head look={look} tilt={p.head ?? 0} blink={(seed % 37) / 8} />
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
        <g transform="translate(72 -14) rotate(-90)"><g className={animClass} style={style}>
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
