import { FILM_PROPS, FX, PLACES, POSES, PROPS, ROLES, TIMES, type AnyProp, type Fx, type Place, type Pose, type Role, type Time } from "./vocab";

export interface CastItem { kind: "cast"; role: Role; pose: Pose; face?: "l" | "r"; x?: number; n: number }
export interface PropItem { kind: "prop"; name: AnyProp; x?: number; n: number; face?: "l" | "r" }
export interface ParsedScene {
  place: Place;
  time: Time;
  cast: CastItem[];
  props: PropItem[];
  fx: Fx[];
  unknown: string[];
}

const placeSet = new Set<string>(PLACES);
const timeSet = new Set<string>(TIMES);
const roleSet = new Set<string>(ROLES);
const poseSet = new Set<string>(POSES);
const propSet = new Set<string>([...PROPS, ...FILM_PROPS]);
const fxSet = new Set<string>(FX);

const TOKEN = /^([a-z-]+)(?::([a-z]+))?((?:[<>]|@\d{1,3}|\*\d{1,2})*)$/;

export function parseScene(src: string, fallbackTime: Time = "day"): ParsedScene {
  const out: ParsedScene = { place: "field", time: fallbackTime, cast: [], props: [], fx: [], unknown: [] };
  let placeSeen = false;
  for (const tok of src.trim().split(/\s+/).filter(Boolean)) {
    const m = TOKEN.exec(tok);
    if (!m) { out.unknown.push(tok); continue; }
    const [, name, pose, mods] = m;
    const f = /[<>]/.exec(mods)?.[0];
    const xs = /@(\d+)/.exec(mods)?.[1];
    const ns = /\*(\d+)/.exec(mods)?.[1];
    const face = f === "<" ? "l" : f === ">" ? "r" : undefined;
    const x = xs ? Math.min(100, Number(xs)) : undefined;
    const n = ns ? Math.max(1, Number(ns)) : 1;
    if (!placeSeen && placeSet.has(name)) { out.place = name as Place; placeSeen = true; continue; }
    if (timeSet.has(name)) { out.time = name as Time; continue; }
    if (roleSet.has(name)) {
      if (pose && !poseSet.has(pose)) out.unknown.push(tok);
      out.cast.push({ kind: "cast", role: name as Role, pose: (pose && poseSet.has(pose) ? pose : "stand") as Pose, face, x, n });
      continue;
    }
    if (propSet.has(name)) { out.props.push({ kind: "prop", name: name as AnyProp, x, n, face }); continue; }
    if (fxSet.has(name)) { out.fx.push(name as Fx); continue; }
    out.unknown.push(tok);
  }
  return out;
}
