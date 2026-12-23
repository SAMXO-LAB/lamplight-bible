import type { ReactNode } from "react";
import { Cinema, Haze } from "./Cinema";
import { Backdrop, H, HORIZON, W, groundY, isInterior } from "./Backdrop";
import { Figure, Group } from "./Figure";
import { ANIMALS, BACK_PROPS, Prop, SKY_PROPS, SMALL_PROPS } from "./Props";
import { SKIES, rng } from "./palette";
import { parseScene, type CastItem, type ParsedScene } from "./parse";
import type { Fx, Time } from "./vocab";

/**
 * Renders one storybook scene from the scene language (see vocab.ts) as an animated SVG.
 * Pure and deterministic: the same scene string and seed always draw the same picture,
 * so it renders on the server and hydrates without mismatch.
 */

const GROUPS = new Set(["crowd", "army", "disciples"]);
/** Characters are drawn larger than life against the landscape, as in a picture book. */
const K = 1.45;
const LYING = new Set(["lie", "sleep", "dead"]);
const TRAVEL = new Set(["walk", "run", "lead", "carry"]);
/** Effects that wash over the whole frame; in a split (parallax) scene they belong to the far layer. */
const FRAME_FX = new Set<Fx>(["light", "blood", "darkness", "mist"]);

function castWidth(c: CastItem) {
  if (GROUPS.has(c.role)) return (c.role === "disciples" ? 240 : 320) * K;
  if (c.role === "giant") return 200 * K;
  if (c.role === "baby") return 90 * K;
  if (LYING.has(c.pose)) return 210 * K;
  if (["boy", "girl", "child"].includes(c.role)) return 90 * K;
  return 100 * K;
}

type Placed = { y: number; key: string; node: ReactNode };

function Fx({ fx: all, seed, heads, time, only }: { fx: Fx[]; seed: number; heads: { x: number; y: number }[]; time: Time; only?: "frame" | "near" }) {
  const r = rng(seed + 99);
  const fx = only ? all.filter((f) => FRAME_FX.has(f) === (only === "frame")) : all;
  return (
    <>
      {fx.includes("rays") && (
        <g className="c-pulse" style={{ mixBlendMode: "screen" }}>
          {Array.from({ length: 9 }, (_, i) => {
            const a = -60 + i * 15;
            return <path key={i} d={`M600 -40 L${(600 + Math.tan((a - 4) * (Math.PI / 180)) * 760).toFixed(1)} 720 L${(600 + Math.tan((a + 4) * (Math.PI / 180)) * 760).toFixed(1)} 720 Z`} fill="#fff6d6" opacity={0.09} />;
          })}
          <circle cx={600} cy={-20} r={220} fill="url(#c-glow)" />
        </g>
      )}
      {(fx.includes("glow") || fx.includes("light")) && <circle cx={600} cy={300} r={420} fill="url(#c-glow)" className="c-pulse" />}
      {fx.includes("light") && <rect width={W} height={H} fill="#fffbe8" opacity={0.28} />}
      {fx.includes("spirit") && (
        <g className="c-drift" opacity={0.6}>
          {[0, 1, 2].map((i) => <path key={i} d={`M-40 ${300 + i * 60} C300 ${220 + i * 50} 500 ${380 + i * 40} 1240 ${260 + i * 60}`} stroke="#fff" strokeWidth={10 - i * 2} fill="none" strokeLinecap="round" opacity={0.5} />)}
        </g>
      )}
      {fx.includes("stars") && time !== "night" && Array.from({ length: 50 }, (_, i) => <circle key={i} cx={r() * W} cy={r() * 380} r={1 + r() * 1.6} fill="#fff" className="c-twinkle" style={{ animationDelay: `${-r() * 4}s` }} />)}
      {fx.includes("sparkles") && Array.from({ length: 24 }, (_, i) => (
        <g key={i} transform={`translate(${r() * W} ${80 + r() * 480}) scale(${0.5 + r()})`}><path d="M0 -10 L2 -2 L10 0 L2 2 L0 10 L-2 2 L-10 0 L-2 -2 Z" fill="#fff7d0" className="c-twinkle" style={{ animationDelay: `${-r() * 4}s` }} /></g>
      ))}
      {(fx.includes("rain") || fx.includes("hail") || fx.includes("snow") || fx.includes("firerain")) && (
        <g className={fx.includes("snow") ? "c-snow" : "c-rain"}>
          {Array.from({ length: 110 }, (_, i) => {
            const x = r() * (W + 200) - 100, y = r() * (H + 120) - 120;
            if (fx.includes("hail") || fx.includes("snow")) return <circle key={i} cx={x} cy={y} r={fx.includes("hail") ? 3.5 : 2.6} fill="#fff" opacity={0.85} />;
            if (fx.includes("firerain")) return <path key={i} d={`M${x} ${y} l-14 34`} stroke={i % 3 ? "#ff8a3d" : "#ffd27a"} strokeWidth={4} strokeLinecap="round" opacity={0.85} />;
            return <path key={i} d={`M${x} ${y} l-10 30`} stroke="#dfe9f2" strokeWidth={1.6} opacity={0.55} />;
          })}
        </g>
      )}
      {fx.includes("lightning") && (
        <path className="c-flash" d="M760 0 L700 150 L740 150 L660 330 L700 330 L620 480" stroke="#fffbe0" strokeWidth={6} fill="none" strokeLinejoin="round" />
      )}
      {fx.includes("smoke") && (
        <g className="c-rise">
          {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={300 + r() * 600} cy={200 + r() * 200} r={50 + r() * 60} fill="#6a6560" opacity={0.28} />)}
        </g>
      )}
      {fx.includes("wind") && (
        <g className="c-wind">
          {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${r() * 400} ${120 + i * 60} q120 -30 240 0 t240 0`} stroke="#fff" strokeWidth={3} fill="none" opacity={0.45} strokeLinecap="round" />)}
        </g>
      )}
      {fx.includes("dust") && Array.from({ length: 40 }, (_, i) => <circle key={i} cx={r() * W} cy={300 + r() * 360} r={1.5 + r() * 2.5} fill="#e8d6b0" opacity={0.6} className="c-float" style={{ animationDelay: `${-r() * 5}s` }} />)}
      {fx.includes("mist") && <rect y={380} width={W} height={300} fill="#fff" opacity={0.25} />}
      {fx.includes("waves") && (
        <g className="c-wavecrest">
          {[0, 1, 2].map((i) => <path key={i} d={`M-40 ${600 + i * 26} q60 -30 120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0 t120 0`} stroke="#e8f6ff" strokeWidth={5} fill="none" opacity={0.6 - i * 0.15} />)}
        </g>
      )}
      {fx.includes("tongues") && heads.map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${h.y}) scale(0.55)`}><g className="c-flicker" style={{ animationDelay: `${-i * 0.3}s` }}>
          <path d="M0 0 C-22 -10 -18 -40 -2 -62 C0 -44 12 -44 10 -60 C26 -36 22 -8 0 0 Z" fill="#ff8a3d" />
          <path d="M0 0 C-12 -6 -10 -26 0 -40 C4 -28 12 -26 8 -38 C16 -22 12 -4 0 0 Z" fill="#ffd27a" />
        </g></g>
      ))}
      {fx.includes("blood") && <rect y={HORIZON} width={W} height={H - HORIZON} fill="#a3201a" opacity={0.45} style={{ mixBlendMode: "multiply" }} />}
      {fx.includes("quake") && <path d="M200 640 l60 -30 l30 20 l80 -40 l40 10 M760 660 l50 -40 l40 10 l60 -30" stroke="#2a1d16" strokeWidth={4} fill="none" />}
      {fx.includes("darkness") && <rect width={W} height={H} fill="#0a0c18" opacity={0.55} />}
    </>
  );
}

export function layoutScene(scene: ParsedScene, seed: number) {
  const r = rng(seed);
  const gy = groundY(scene.place);
  const interior = isInterior(scene.place);
  const placed: Placed[] = [];
  const back: Placed[] = [];
  const sky: Placed[] = [];
  const front: Placed[] = [];
  const heads: { x: number; y: number }[] = [];
  /** Where crowds, armies and bands of disciples stand (feet), for a film camera to pan across. */
  const groups: { x: number; y: number }[] = [];

  // A boat on water carries the cast; a throne seats its king.
  const boatProp = scene.props.find((p) => (p.name === "boat" || p.name === "ship") && ["sea", "lake", "shore", "void"].includes(scene.place));
  const boatX = boatProp?.x !== undefined ? (boatProp.x / 100) * W : 600;
  const boatY = HORIZON + 150;
  const boatScale = boatProp?.name === "ship" ? 1.1 : 1.35;
  const throneIdx = scene.cast.findIndex((c) => ["sit", "eat", "play"].includes(c.pose) && ["king", "queen", "pharaoh", "man", "elder"].includes(c.role));
  const hasThrone = scene.props.some((p) => p.name === "throne");

  // cast
  const widths = scene.cast.map((c) => castWidth(c) * Math.min(c.n, 4));
  const total = widths.reduce((a, b) => a + b, 0);
  let cursor = Math.max(80, 600 - total / 2);
  const centres: number[] = [];
  scene.cast.forEach((c, i) => {
    let w = widths[i];
    if (boatProp) w = (300 * boatScale) / Math.max(1, scene.cast.length);
    const x = c.x !== undefined ? (c.x / 100) * W : boatProp ? boatX - 150 * boatScale + w * (i + 0.5) : cursor + w / 2;
    cursor += w;
    centres.push(x);
    for (let k = 0; k < Math.min(c.n, 4); k++) {
      const kx = x + (k - (Math.min(c.n, 4) - 1) / 2) * (boatProp ? w / Math.min(c.n, 4) : castWidth(c));
      const face = c.face ?? (scene.cast.length === 1 ? (kx > 640 ? "l" : "r") : kx > 600 ? "l" : "r");
      const flip = face === "l" ? "scale(-1 1)" : "";
      const isGroup = GROUPS.has(c.role);
      let y = gy + (isGroup ? -26 : 0);
      if (boatProp && c.x === undefined) y = boatY - 40 * boatScale + (isGroup ? -10 : 0);
      const s = isGroup ? K * 0.9 : K;
      const node = (
        <g transform={`translate(${kx.toFixed(1)} ${y}) scale(${s}) ${flip}`}>
          {isGroup ? <Group role={c.role as "crowd" | "army" | "disciples"} seed={seed + i * 31 + k} pose={c.pose} /> : <Figure role={c.role} pose={c.pose} seed={seed + i * 31 + k * 7} delay={i * 0.6 + k * 0.3} />}
        </g>
      );
      // Walkers keep walking while a film plays (see .c-travel in globals.css); still pictures leave them in place.
      const travels = TRAVEL.has(c.pose);
      placed.push({ y, key: `c${i}-${k}`, node: travels ? <g className={`c-travel c-travel-${face}`}>{node}</g> : node });
      const scale = c.role === "giant" ? 1.55 : ["boy", "girl", "child"].includes(c.role) ? 0.64 : 1;
      if (isGroup) groups.push({ x: kx, y });
      if (!isGroup && !LYING.has(c.pose)) heads.push({ x: kx, y: y - (["kneel", "pray", "bow", "sit"].includes(c.pose) ? 150 : 200) * scale * K });
    }
  });
  if (boatProp) {
    // centre the cast in the boat
    const shift = 0;
    placed.forEach((p) => { p.node = <g transform={`translate(${shift} 0)`}>{p.node}</g>; });
    heads.forEach((h) => { h.x += shift; });
    for (let i = 0; i < centres.length; i++) centres[i] += shift;
    back.push({ y: 0, key: "boat", node: <g transform={`translate(${boatX} ${boatY}) scale(${boatScale})`}><Prop name={boatProp.name} seed={seed + 7} /></g> });
    front.push({ y: 0, key: "hull", node: <g transform={`translate(${boatX} ${boatY}) scale(${boatScale})`}><path d="M-150 -40 L150 -40 Q130 20 90 30 L-90 30 Q-130 20 -150 -40 Z" fill="#8a5a35" className="c-bob" /><path d="M-150 -40 L150 -40" stroke="#6b4428" strokeWidth={8} /></g> });
  }
  if (hasThrone && throneIdx >= 0) {
    back.push({ y: 0, key: "throne", node: <g transform={`translate(${centres[throneIdx]} ${gy - 4}) scale(1.25)`}><Prop name="throne" seed={seed} /></g> });
  }
  const castLeft = scene.cast.length ? Math.min(...centres) - (widths[0] ?? 0) / 2 : 600;
  const castRight = scene.cast.length ? Math.max(...centres) + (widths[widths.length - 1] ?? 0) / 2 : 600;

  // props
  const backSlots = [820, 330, 1010, 170, 600];
  let backIdx = 0, sideIdx = 0, animalIdx = 0;
  scene.props.forEach((p, i) => {
    if (p === boatProp || (p.name === "throne" && hasThrone && throneIdx >= 0)) return;
    const pseed = seed + 1000 + i * 17;
    const explicitX = p.x !== undefined ? (p.x / 100) * W : undefined;
    const n = Math.min(p.n, 8);
    if (p.name === "seawall") {
      back.push({ y: 0, key: `p${i}`, node: <g transform={`translate(600 ${gy + 20})`}><Prop name="seawall" seed={pseed} /></g> });
      return;
    }
    if (SKY_PROPS.has(p.name)) {
      const defaults: Record<string, [number, number]> = {
        sun: [900, 130], moon: [960, 110], bigstar: [720, 90], rainbow: [600, HORIZON + 10], cloud: [320, 120], cloudpillar: [250, 180],
        firepillar: [250, 180], dovelight: [600, 150], stairs: [640, gy], dove: [760, gy], raven: [760, gy], eagle: [760, gy], birds: [760, gy],
      };
      const [dx, dy] = defaults[p.name] ?? [600, 120];
      sky.push({ y: 0, key: `p${i}`, node: <g transform={`translate(${explicitX ?? dx} ${dy})`}><Prop name={p.name} seed={pseed} /></g> });
      return;
    }
    if (BACK_PROPS.has(p.name)) {
      const x = explicitX ?? backSlots[backIdx++ % backSlots.length];
      const y = interior ? gy - 30 : HORIZON + 50;
      const s = p.name === "ark" ? 0.85 : p.name === "tomb" || p.name === "cross" || p.name === "crosses" || p.name === "furnace" ? 0.95 : 0.8;
      // tombs, crosses and furnaces are part of the action, so they sit closer
      const near = p.name === "tomb" || p.name === "cross" || p.name === "crosses" || p.name === "furnace" || p.name === "tent" || p.name === "house" || p.name === "stable";
      for (let k = 0; k < n; k++) {
        back.push({ y: 0, key: `p${i}-${k}`, node: <g transform={`translate(${x + k * 220} ${near ? gy - 40 : y}) scale(${s})`}><Prop name={p.name} seed={pseed + k} /></g> });
      }
      return;
    }
    if (ANIMALS.has(p.name)) {
      const anchor = explicitX ?? (animalIdx++ % 2 === 0 ? Math.min(1100, castRight + 120) : Math.max(100, castLeft - 120));
      for (let k = 0; k < n; k++) {
        const ax = anchor + (k - (n - 1) / 2) * 64 + (r() - 0.5) * 20;
        const ay = gy - 6 + (k % 2 ? 22 : -10);
        const flip = (p.face ?? (ax > 600 ? "l" : "r")) === "l" ? "scale(-1 1)" : "";
        placed.push({ y: ay, key: `p${i}-${k}`, node: <g transform={`translate(${ax.toFixed(1)} ${ay}) scale(${p.name === "fish" ? 1.2 : 0.92}) ${flip}`}><Prop name={p.name} seed={pseed + k} /></g> });
      }
      return;
    }
    if (SMALL_PROPS.has(p.name)) {
      const x = explicitX ?? (centres[0] ?? 600) + 70;
      for (let k = 0; k < n; k++) front.push({ y: gy + 10, key: `p${i}-${k}`, node: <g transform={`translate(${x + k * 70} ${gy + 14}) scale(1.2)`}><Prop name={p.name} seed={pseed + k} /></g> });
      return;
    }
    // mid-ground props (trees, altars, wells, boats...)
    const side = sideIdx++ % 2 === 0 ? 1 : -1;
    const x = explicitX ?? (side > 0 ? Math.min(1110, castRight + 110 + Math.floor(sideIdx / 2) * 140) : Math.max(90, castLeft - 110 - Math.floor(sideIdx / 2) * 140));
    for (let k = 0; k < n; k++) {
      const kx = x + k * 150 * side;
      const onWater = (p.name === "boat" || p.name === "ship" || p.name === "bigfish") && ["sea", "lake", "shore", "void"].includes(scene.place);
      const y = onWater ? HORIZON + 120 : gy - 14;
      placed.push({ y: y - 1, key: `p${i}-${k}`, node: <g transform={`translate(${kx} ${y}) scale(1.12)`}><Prop name={p.name} seed={pseed + k} face={p.face} /></g> });
    }
  });

  placed.sort((a, b) => a.y - b.y);
  return { placed, back, sky, front, heads, groups };
}

export interface CartoonSceneProps {
  scene: string;
  seed: number;
  /** Fallback time of day if the scene string does not name one. */
  time?: Time;
  title?: string;
  className?: string;
  /** Pause all motion (e.g. off-screen panels). */
  still?: boolean;
  /** Draw only the setting, without characters (for wide banners behind titles). */
  backdropOnly?: boolean;
  /** Keep the ground in view when cropped into a wide banner. */
  anchor?: "center" | "bottom";
  /**
   * Draw half of the scene, so a film camera can move the two halves at different speeds (parallax):
   * "back" is the setting, sky, far props and light; "front" is the cast, near props and effects, on a clear background.
   */
  layer?: "back" | "front";
}

export function CartoonScene({ scene, seed, time, title, className, still, backdropOnly, anchor = "center", layer }: CartoonSceneProps) {
  const full = parseScene(scene, time);
  const parsed = backdropOnly ? { ...full, cast: [], props: full.props.filter((p) => BACK_PROPS.has(p.name) || SKY_PROPS.has(p.name) || p.name === "seawall"), fx: full.fx.filter((f) => f !== "tongues") } : full;
  const { placed, back, sky, front, heads } = layoutScene(parsed, seed);
  const uid = `cs${seed.toString(36)}`;
  const tint = SKIES[parsed.time];
  const quake = parsed.fx.includes("quake");
  const hasSkyBody = parsed.props.some((p) => p.name === "sun" || p.name === "moon");
  const far = layer !== "front", near = layer !== "back";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`cartoon ${still ? "cartoon-still" : ""} ${className ?? ""}`} role={layer === "back" ? undefined : "img"} aria-hidden={layer === "back" ? true : undefined} aria-label={layer === "back" ? undefined : title ?? "Animated story scene"} preserveAspectRatio={anchor === "bottom" ? "xMidYMax slice" : "xMidYMid slice"}>
      <g className={quake ? "c-quake" : undefined}>
        {far && (
          <>
            <Backdrop place={parsed.place} time={parsed.time} seed={seed} sunVisible={!hasSkyBody} uid={uid} />
            <Haze place={parsed.place} time={parsed.time} uid={uid} />
            {sky.map((p) => <g key={p.key}>{p.node}</g>)}
            {back.map((p) => <g key={p.key}>{p.node}</g>)}
          </>
        )}
        {near && placed.map((p) => <g key={p.key}>{p.node}</g>)}
        {near && front.map((p) => <g key={p.key}>{p.node}</g>)}
        {layer ? <Fx fx={parsed.fx} seed={seed} heads={heads} time={parsed.time} only={layer === "back" ? "frame" : "near"} /> : <Fx fx={parsed.fx} seed={seed} heads={heads} time={parsed.time} />}
        {far && <Cinema place={parsed.place} time={parsed.time} seed={seed} uid={uid} sunVisible={!hasSkyBody} />}
        {far && tint.tintOp > 0 && <rect width={W} height={H} fill={tint.tint} opacity={tint.tintOp} style={{ mixBlendMode: tint.tintMode }} />}
        {near && <rect width={W} height={H} fill="url(#c-vignette)" />}
      </g>
    </svg>
  );
}
