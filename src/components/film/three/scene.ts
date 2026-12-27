import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Vector3, type Object3D } from "three";
import { parseScene, type CastItem, type PropItem } from "@/components/story/cartoon/parse";
import { ANIMALS, BACK_PROPS, SKY_PROPS } from "@/components/story/cartoon/Props";
import type { AnyProp, Fx, Place, Pose, PropName, Role } from "@/components/story/cartoon/vocab";
import { clamp, easeInOut, easeOut, mix, random, smooth } from "../painted/brush";
import { inside, lightOf, watery, type Light } from "../painted/light";
import { ALOFT, CHILDREN, GROUPS, HEIGHT, LIGHTS, LYING, PLINTH, WALKS, roomFor } from "../painted/scene";
import { animal3, birds } from "./animals";
import { cutout, UNIT } from "./cutout";
import { Actor, extra, infant, type Held } from "./people";
import { buildPlace, house, shaft, water, type Set3 } from "./places";
import { MODELS, assemble, boat, cradle, inHand, make, type Thing } from "./props";
import { BRONZE, Shape, tint, type Stuff } from "./shape";
import { flames, smoke } from "./sparks";
import { build, discard, lightMaterial } from "./studio";

const M = (percent: number) => ((percent - 50) * 8.2) / UNIT;
const ARRIVE = 13;
/** Metres a traveller walks in a second. */
const PACE = 0.95;
/** Half the way there is to walk before the travellers start again. */
const ROAD = 29;

function widthOf(c: CastItem) {
  if (c.role === "giant") return 1.5;
  if (c.role === "angel") return 1.9;
  if (LYING.has(c.pose)) return 1.95;
  if (["kneel", "pray", "sit", "eat", "play", "plant", "bow", "weep"].includes(c.pose)) return 1.12;
  return CHILDREN.has(c.role) ? 0.72 : ["reach", "point", "fight", "carry", "cheer", "dance"].includes(c.pose) ? 1.08 : 0.96;
}
const MANY = 3.6;
/** Everybody in a crowd shows these poses; anything else is shown as standing. */
const WORSHIP = new Set<Pose>(["bow", "kneel", "pray"]);

export interface Options {
  /** The people of a chapter keep their faces and clothes from this number, in all of its scenes. */
  cast: number;
  /** The picture of a few words of a verse. */
  insert?: boolean;
  /** For small devices. */
  low?: boolean;
}

interface Piece { tick: (t: number, into: number) => void }

/**
 * A scene of the storyboard language (story/cartoon/vocab.ts) built in 3D. It is laid out as the painted
 * scenes are (painted/scene.ts), in metres, and the same words always give the same scene.
 */
export class Scene3D {
  /** Where the faces are, for the camera, with the way each one is turned. */
  readonly heads: { x: number; y: number; z: number; turn: number; size: number }[] = [];
  readonly groups: { x: number; y: number; z: number }[] = [];
  /** Half the width that has to be in view. */
  readonly reach: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly aloft: boolean;
  /** The top of what stands behind, as high as it seems beside the people. */
  readonly over: number;
  readonly tall: boolean;
  readonly shaking: boolean;
  readonly dramatic: boolean;
  readonly place: Place;
  readonly fx: Set<Fx>;
  readonly set: Set3;
  /** Direction of travel when the whole party is on the road, else 0. */
  readonly road: number;
  /** The people and whatever goes with them. */
  private readonly party = new Group();
  private readonly pieces: Piece[] = [];
  private readonly actors: { a: Actor; index: number }[] = [];
  private readonly keyX: number;

  constructor(readonly source: string, readonly seed: number, o: Options) {
    const { insert = false, low = false, cast: family } = o;
    const s = parseScene(source), r = random(seed);
    this.fx = new Set(s.fx); this.shaking = this.fx.has("quake");
    this.dramatic = s.time === "storm" || ["lightning", "quake", "firerain", "hail", "darkness", "blood"].some((f) => this.fx.has(f as Fx));
    const seawall = s.props.some((p) => p.name === "seawall"), vessel = s.props.find((p) => p.name === "boat" || p.name === "ship");
    const onWater = !!vessel && s.place === "sea" && s.cast.some((c) => c.role === "jesus" && c.pose === "walk");
    const afloat = vessel && watery(s.place) && s.place !== "shore" && !onWater ? (vessel.name as "boat" | "ship") : null;
    let place: Place = seawall ? "wilderness" : !onWater && (s.place === "sea" || s.place === "lake") && !afloat && !(s.props.some((p) => p.name === "ark") && s.place === "sea") && (s.cast.length || s.props.some((p) => !SKY_PROPS.has(p.name) && p.name !== "bigfish" && p.name !== "fish")) ? "shore" : s.place;
    let cast = s.cast.filter((c) => c.role !== "baby"), props = s.props.filter((p) => p !== vessel || !afloat);
    const infants = s.cast.length - cast.length, has = (n: PropName) => props.some((p) => p.name === n), drop = (n: PropName) => { props = props.filter((p) => p.name !== n); };
    const open = inside(s.place) && has("bigstar"); if (open) place = "city";
    this.place = place;
    const light = lightOf(place, s.time), stable = has("stable") || open, hold = new Map<CastItem, Held>();
    this.tall = ["stable", "ark", "cross", "crosses", "temple", "tower", "city", "statue", "pyramid", "bigstar", "cloudpillar", "firepillar", "stairs", "dovelight", "palace", "seawall", "tabernacle", "fortress", "whirlwind"].some((n) => props.some((p) => p.name === n)) || cast.some((c) => c.role === "giant");

    // ── who holds what, as in the painted scenes ──
    const give = (what: Held, thing: PropName | null, fits: (c: CastItem) => boolean) => { const c = cast.find((q) => !GROUPS.has(q.role) && !hold.has(q) && fits(q)); if (!c) return false; hold.set(c, what); if (thing) drop(thing); return true; };
    let inCradle = false;
    if (infants) {
      if (has("manger")) inCradle = true;
      else if (!give("baby", null, (c) => ["carry", "sit", "hug", "reach"].includes(c.pose) && c.role !== "wiseman") && !give("baby", null, (c) => ["mary", "woman", "oldwoman", "queen"].includes(c.role))) inCradle = !give("baby", null, (c) => !LYING.has(c.pose) && c.role !== "wiseman" && c.role !== "angel");
    }
    const carries = (c: CastItem) => c.pose === "carry";
    if (has("harp")) give("harp", "harp", (c) => c.pose === "play");
    if (has("gifts")) { let any = false; for (const c of cast) if (c.role === "wiseman" || carries(c)) { hold.set(c, "gift"); any = true; } if (any) drop("gifts"); }
    if (has("scroll")) give("scroll", "scroll", (c) => carries(c) || c.pose === "teach");
    if (has("tablets")) give("tablets", "tablets", carries);
    if (has("lamb")) give("lamb", "lamb", carries);
    if (has("sacks")) give("sack", null, carries);
    if (has("bread")) give("bread", null, (c) => carries(c) || c.pose === "reach");
    if (has("basket")) give("basket", "basket", carries);
    if (has("cup")) give("cup", "cup", (c) => carries(c) || c.pose === "reach");
    if (has("net")) give("net", "net", (c) => c.role === "fisherman" || c.pose === "throw" || c.pose === "reach");
    for (const c of cast) {
      if (hold.has(c)) continue;
      if (c.pose === "fight") { hold.set(c, "sword"); drop("sword"); }
      else if (c.pose === "build") hold.set(c, "hammer");
      else if (c.pose === "play") hold.set(c, "harp");
      else if (carries(c)) hold.set(c, "sack");
      else if ((c.role === "soldier" || c.role === "giant") && c.pose === "stand") hold.set(c, "spear");
      else if ((c.role === "shepherd" || c.role === "prophet") && ["stand", "walk", "look", "lead"].includes(c.pose)) hold.set(c, "staff");
    }
    if (cast.some((c) => c.pose === "throw") && has("sling")) drop("sling");
    // those who are with the furnace and the fire walk in the flames
    const blaze = has("furnace") && has("fire") && cast.some((c) => !GROUPS.has(c.role) && c.role !== "king" && c.role !== "soldier");
    if (has("furnace") || has("altar") || has("burningbush")) drop("fire");

    if (blaze) {
      for (let i = 0; i < 7; i++) { const back = i < 4, f = flames(0.5, back ? 2.3 : 0.75, seed + i, back ? 70 : 40); f.position.set(back ? -2.4 + i * 1.6 : -2 + (i - 4) * 2, 0, back ? -0.75 : 0.95); this.party.add(f); }
      const p = new PointLight("#ff8a34", 20, 11, 1.4); p.position.set(0, 1, 1.6); this.party.add(p); this.pieces.push({ tick: (t) => { p.intensity = 20 * (1 + 0.16 * Math.sin(t * 9) + 0.1 * Math.sin(t * 15.7)); } });
    }
    // ── riders ──
    const kings = cast.filter((c) => c.role === "wiseman" && WALKS.has(c.pose)), camels = kings.length > 0 && has("camel");
    const mary = cast.find((c) => c.role === "mary"), led = !!mary && has("donkey") && cast.some((c) => c.pose === "lead" || (c.role === "joseph" && WALKS.has(c.pose)));
    if (camels) { cast = cast.filter((c) => !kings.includes(c)); drop("camel"); }
    if (led) { cast = cast.filter((c) => c !== mary); drop("donkey"); }

    // ── travel ──
    const walkers = cast.filter((c) => WALKS.has(c.pose)), dirOf = (c: CastItem) => (c.face === "l" ? -1 : 1);
    const structure = props.some((p) => BACK_PROPS.has(p.name) || ["altar", "well", "pillar", "throne"].includes(p.name));
    const together = walkers.length > 0 && cast.every((c) => WALKS.has(c.pose) || c.pose === "carry") && walkers.every((c) => dirOf(c) === dirOf(walkers[0]));
    this.road = camels || led ? 1 : insert && s.props.length ? 0 : together && !structure && !inside(place) && !watery(place) && !seawall && place !== "heaven" && place !== "city" ? dirOf(walkers[0]) : 0;
    const road = this.road, arrive = insert ? 4.5 : ARRIVE;
    const step = (into: number, dir: number) => (road ? 0 : -dir * (insert ? 0.8 : 1.36) * (1 - smooth(into / arrive)));
    const onMove = (into: number) => !!road || into < arrive * 0.87;

    // ── the land ──
    const sky = props.filter((p) => SKY_PROPS.has(p.name));
    this.set = buildPlace(place, light, seed, { ownLight: sky.some((p) => p.name === "sun" || p.name === "moon" || p.name === "bigstar"), road, clear: open || seawall || props.some((p) => BACK_PROPS.has(p.name)), low });
    this.set.scene.add(this.party); this.keyX = this.set.key.position.x;
    const ground = (x: number, z: number) => (afloat || inside(place) || place === "heaven" ? 0 : onWater ? -0.02 : watery(place) && place !== "shore" ? -0.1 : this.set.height(x, z));
    const add = (o: Object3D, x: number, y: number, z: number, to: Object3D = this.party) => { o.position.set(x, y, z); to.add(o); return o; };
    /** The things of an insert come up as they are named. */
    const rise = (into: number, i: number) => (insert ? 0.72 + 0.28 * easeOut((into - 0.12 * i) / 0.9) : 1);
    const boatGroup = new Group(); if (afloat) this.party.add(boatGroup);

    // ── places for the people ──
    const met = new Map<Role, number>(), who = (role: Role) => { const k = met.get(role) ?? 0; met.set(role, k + 1); return family + role.length * 7 + role.charCodeAt(0) * 3 + k * 31; };
    let high = 0, over = 0, left = 0, right = 0, focus: number | null = null;
    const grow = (a: number, w: number) => { left = Math.min(left, a - w / 2); right = Math.max(right, a + w / 2); };
    const crowds = cast.filter((c) => GROUPS.has(c.role)), singles = cast.filter((c) => !GROUPS.has(c.role));
    const adore = props.find((p) => ["statue", "idol", "altar", "temple", "tabernacle", "ark-covenant", "cross", "throne", "bigstar"].includes(p.name));
    const units: { c: CastItem; w: number }[] = [];
    for (const c of singles) for (let k = 0; k < Math.min(c.n, 5); k++) units.push({ c, w: widthOf(c) });
    const total = units.reduce((a, u) => a + u.w, 0), room = afloat ? (afloat === "ship" ? 3.6 : 2.2) : 6, squeeze = Math.min(1, room / Math.max(0.01, total));
    if (stable) grow(0, 4.6);
    let run = -(total * squeeze) / 2, index = 0;
    const crib = has("manger") || (inCradle && !stable) ? 1.1 : 0;
    /** Where somebody or something stands already, from left to right. */
    const taken: [number, number][] = [];
    units.forEach(({ c, w }, i) => {
      const many = units.filter((u) => u.c === c), k = many.length > 1 ? units.slice(0, i).filter((u) => u.c === c).length : 0;
      let px = c.x !== undefined ? M(c.x) + (k - (many.length - 1) / 2) * w * 0.85 : run + (w * squeeze) / 2;
      run += w * squeeze; if (crib && c.x === undefined) px += px <= 0 && units.length > 1 ? -crib / 2 : crib / 2;
      const walk = WALKS.has(c.pose) || (c.pose === "carry" && !!road), dir = walk ? dirOf(c) : 1;
      const id = who(c.role);
      const a = new Actor(c.role, c.pose, id, hold.get(c), (what, n) => this.held(what, n)), lying = LYING.has(c.pose);
      // people turn a little towards one another, and towards the way they go
      const aim = c.face ? (c.face === "l" ? -0.75 : 0.75) : walk ? dir * (road ? 1.05 : 0.95) : units.length === 1 && !crowds.length ? (px > 0.15 ? -0.3 : 0.3) : clamp(-px * 0.26, -0.62, 0.62) || 0.12;
      const turn = lying ? (px > 0.2 ? -1.25 : 1.25) : c.pose === "fight" && !c.face ? (px > 0 ? -1.05 : 1.05) : aim;
      const z = afloat ? (i % 2) * 0.3 - 0.1 : crowds.length ? 0.55 - (i % 2) * 0.25 : -(i % 2) * 0.32 * (squeeze < 1 ? 1.8 : 1);
      let y = afloat ? 0.62 : ground(px, z);
      const bed = lying && (has("bed") || afloat === "ship"); if (bed) { drop("bed"); const b = make("bed", light, id)!; add(b.g, px, y, z, afloat ? boatGroup : this.party); y += 0.56; }
      const seat = c.pose === "sit" && has("throne") && ["king", "queen", "pharaoh", "man", "elder", "jesus"].includes(c.role);
      if (seat) { drop("throne"); const q = make("throne", light, id)!; q.g.rotation.y = turn * 0.5; add(q.g, px, y, z - 0.25); y += 0.42; }
      else if (c.pose === "sit" || c.pose === "eat" || c.pose === "play") { const q = new Shape(); q.ball([0.34, 0.3, 0.3], ["#9a8c7c", 0.96], { at: [0, 0.24, 0], lumpy: 0.12, seed: id, seg: 18 }); if (inside(place) || afloat) { q.p.length = q.c.length = q.i.length = q.w.length = q.n.length = 0; q.box(0.6, 0.42, 0.5, ["#7a4c2c", 0.88], { at: [0, 0.21, 0], soft: 0.04 }); } const m = build(q); m.rotation.y = turn; add(m, px - Math.sin(turn) * 0.1, y, z - 0.12 * Math.cos(turn), afloat ? boatGroup : this.party); }
      a.root.rotation.y = turn; const scale = afloat ? 0.86 : 1; if (scale !== 1) a.root.scale.multiplyScalar(scale);
      add(a.root, px, y, z, afloat ? boatGroup : this.party);
      this.actors.push({ a, index });
      const ox = lying ? (turn > 0 ? 1 : -1) * 0.75 : 0;
      if (lying) a.root.position.x += ox;
      this.pieces.push({ tick: (t, into) => { const moving = walk && onMove(into); a.root.position.x = px + ox + (walk ? step(into, dir) : 0); a.update(t, moving); } });
      grow(px, w * 0.9); taken.push([px + ox - (lying ? 0.95 : 0.36), px + ox + (lying ? 0.95 : 0.36)]);
      const head = a.headAt.clone().multiplyScalar(scale).applyAxisAngle(new Vector3(0, 1, 0), turn);
      high = Math.max(high, y + head.y + 0.36);
      this.heads.push({ x: px + ox + head.x, y: y + head.y, z: z + head.z, turn, size: a.look.size * scale }); index++;
      if (focus === null) focus = px;
      if (this.fx.has("tongues")) this.tongue(px + head.x, y + head.y + 0.42, z + head.z);
    });
    // everybody looks at whoever stands in the middle
    this.actors.forEach(({ a, index: i }) => { const h = this.heads[i], o = this.heads.filter((_, k) => k !== i); if (!o.length || WORSHIP.has(a.pose) || a.pose === "weep") return; const q = o.reduce((m, v) => (Math.abs(v.x - h.x) < Math.abs(m.x - h.x) ? v : m)), to = Math.atan2(q.x - h.x, q.z - h.z + 0.9); a.gaze = clamp(to - h.turn, -0.8, 0.8) * 0.75; });

    // ── crowds: still people with few corners, in rows that sway a little ──
    crowds.forEach((c, i) => {
      const twins = Math.min(2, c.n), wide = units.length ? 4.6 : MANY * (crowds.length > 1 ? 1 : 1.5), at = c.x !== undefined ? M(c.x) : crowds.length > 1 ? (i - (crowds.length - 1) / 2) * 3.4 : 0, front = units.length ? -1.35 : 0.2;
      const worship = WORSHIP.has(c.pose), army = c.role === "army", few = c.role === "disciples", id = who(c.role);
      const face = c.face ? (c.face === "l" ? -1 : 1) : 0, walk = WALKS.has(c.pose), dir = walk ? dirOf(c) : 1, pose: Pose = walk ? "stand" : c.pose;
      const rows = few ? 2 : army ? 4 : worship && adore ? 5 : twins > 1 ? 4 : 3, R = random(id);
      let n = 0;
      for (let row = 0; row < rows; row++) {
        const q = new Shape(), across = few ? 6 - row : Math.round((army ? 6 : 5) + row * (units.length ? 1.2 : 0.8)), gap = (worship ? 1.02 : army ? 0.92 : 0.78) * (wide > 5 ? 1.08 : 1), z = front - row * (worship ? 1.15 : 0.86);
        for (let j = 0; j < across; j++) {
          const x = at + (j - (across - 1) / 2) * gap + (army ? 0 : (R() - 0.5) * 0.3) + (row % 2) * gap * 0.4, dz = army ? 0 : (R() - 0.5) * 0.34; if (few && ++n > 11) break;
          if (row === 0 && units.length && !worship && this.heads.some((h) => Math.abs(h.x - x) < 0.22)) continue;
          const role: Role = army ? "soldier" : few ? (["man", "fisherman", "youth"] as const)[Math.floor(R() * 3)] : (["man", "woman", "elder", "man", "woman", "youth", "child", "oldwoman"] as const)[Math.floor(R() * 8)];
          const turn = worship && adore ? Math.PI + (R() - 0.5) * 0.3 - x * 0.05 : walk ? dir * 1.1 : face ? face * 0.8 : clamp(((focus ?? 0) - x) * 0.22, -0.7, 0.7) + (R() - 0.5) * 0.3;
          extra(q, role, pose, id + row * 17 + j * 3, { at: [x, ground(x, z + dz), z + dz], rot: [0, turn, 0] });
          if (army) q.put({ at: [x + 0.34, ground(x, z), z + 0.12] }, () => { q.post(0.018, 2.3, ["#6a4428", 0.9], { seg: 5 }).turn([[0.012, 0], [0.05, 0.08], [0.002, 0.3]], ["#aab2be", -0.4], { at: [0, 2.28, 0], seg: 5 }); if (j % 2 === 0) q.ball([0.3, 0.3, 0.07], [["#8a2a2c", "#2a4a7c"][row % 2], 0.6], { at: [-0.62, 1.0, 0.26], seg: 16 }).ball([0.09, 0.09, 0.05], BRONZE, { at: [-0.62, 1.0, 0.33], seg: 10 }); });
        }
        const m = build(q), lift = row * 1.7; this.party.add(m);
        this.pieces.push({ tick: (t, into) => { const moving = walk && onMove(into), beat = pose === "cheer" || pose === "dance"; m.position.y = moving ? Math.abs(Math.sin(t * 5.4 + lift)) * 0.035 : beat ? Math.abs(Math.sin(t * 5 + lift)) * 0.07 : Math.sin(t * 1.5 + lift) * 0.004; m.position.x = (walk ? step(into, dir) : 0) + Math.sin(t * 0.6 + lift) * 0.015; } });
      }
      this.groups.push({ x: at, y: worship ? 0.5 : 1.45, z: front - 0.6 }); grow(at, worship ? 5.4 : few ? 4.4 : 4.8); high = Math.max(high, army ? 2.6 : worship ? 1.2 : 1.95);
      if (this.fx.has("tongues")) for (let j = -2; j <= 2; j++) this.tongue(at + j * 0.8, 2.1, front);
    });

    // ── riders, cradle ──
    if (camels) [-2.7, 0, 2.7].forEach((x, i) => { const b = animal3("camel", light, seed + i, { cloth: ["#8a2a4a", "#2f5a8a", "#8a5a1c"][i] }); if (!b) return; b.g.rotation.y = 1.25; const z = -i * 0.4, y = ground(x, z); add(b.g, x, y, z); const a = new Actor("wiseman", "sit", i, "gift", (w, n) => this.held(w, n)); add(a.root, 0, b.seat - 0.52, -0.1, b.body); this.actors.push({ a, index: index++ }); this.pieces.push({ tick: (t) => { b.move(t + i * 1.9, true); a.update(t, false); } }); this.heads.push({ x, y: y + b.seat + 0.75, z: z + 0.1, turn: 1.1, size: 1 }); grow(x, 2.3); high = Math.max(high, 3.2); });
    if (led && mary) { const b = animal3("donkey", light, seed, { cloth: "#8a5a3a" }); if (b) { const x = left - 1.1; b.g.rotation.y = 1.2; add(b.g, x, ground(x, 0), 0); const a = new Actor("mary", "sit", 3, hold.get(mary), (w, n) => this.held(w, n)); add(a.root, 0, b.seat - 0.52, -0.05, b.body); this.actors.push({ a, index: index++ }); this.pieces.push({ tick: (t) => { b.move(t, true); a.update(t, false); } }); this.heads.push({ x, y: b.seat + 0.7, z: 0.1, turn: 1.1, size: 0.94 }); grow(x, 2); high = Math.max(high, 2.4); } }
    if (inCradle || has("manger")) { const q = assemble(light, seed, (k) => { if (has("manger") || stable) cradle(k, inCradle, (w) => infant(w, { at: [-0.02, 0.54, 0.02], size: 1.12 })); else { cradle(k, true, (w) => infant(w, { at: [-0.02, 0.54, 0.02], size: 1.12 })); } }); add(q.g, 0, ground(0, 0.35), 0.35); this.pieces.push(q); grow(0, 1.2); high = Math.max(high, 0.8); drop("manger"); }

    // ── the things ──
    let behind = 0, sides = 0, aloft = false;
    if (open) { const q = new Shape(); house(q, 4.4, 2.9, 3, seed, 1, { rich: true }); add(build(q), 0, 0, -5.4, this.set.scene); const g = new Mesh(new PlaneGeometry(1, 1), lightMaterial("#ffc873", 0.3)); g.scale.setScalar(3.6); add(g, 0, 1.0, -3.6); const p = new PointLight("#ffc070", 11, 12, 1.5); add(p, 0, 2.2, -1.4); }
    const spots = units.length || crib || crowds.length ? [1.6, -2.6, 5.4, -6.4, 0] : [0, 3.6, -3.6, 7.4, -7.4], onRoad = new Group(); if (road) this.set.scene.add(onRoad);
    /** The nearest place to `x` where a thing of this width does not stand inside somebody. */
    const clear = (x: number, wide: number) => {
      const free = (q: number) => taken.every(([a, b]) => q + wide / 2 <= a + 0.06 || q - wide / 2 >= b - 0.06), side = x >= 0 ? 1 : -1;
      for (let d = 0; d < 4; d += 0.1) for (const q of [x + side * d, x - side * d]) if (free(q)) return q;
      return x;
    };
    props.forEach((p, i) => {
      if (SKY_PROPS.has(p.name)) { if (ALOFT.has(p.name)) aloft = true; this.inSky(p, sky, left, right, light, insert); return; }
      if (p.name === "seawall") { this.seawalls(light); return; }
      const id = seed + 1000 + i * 17, n = Math.min(p.n, 7), fixed = p.x !== undefined ? M(p.x) : undefined, known = MODELS[p.name];
      if ((p.name === "boat" || p.name === "ship") && watery(place)) {
        const q = make(p.name, light, id)!, x = fixed ?? (onWater ? 2.2 : 1.3), z = onWater ? -6 : -4.8, k = onWater ? 1 : 0.95; q.g.scale.setScalar(k); q.g.rotation.y = -0.35; add(q.g, x, -0.35, z);
        if (onWater) { const c = new Shape(); for (let j = 0; j < 7; j++) extra(c, "man", "look", id + j, { at: [-1.2 + j * 0.4, 0.45, (j % 2) * 0.4 - 0.2], rot: [0, -0.3, 0], size: 0.9 }); q.g.add(build(c)); }
        this.pieces.push({ tick: (t, into) => { q.tick(t, into); q.g.position.y = -0.35 + Math.sin(t * 0.8) * 0.05; q.g.rotation.z = Math.sin(t * 0.7) * 0.025; } }); grow(x, 3.3); return;
      }
      if (BACK_PROPS.has(p.name) && known) {
        const centre = ["stable", "ark", "cross", "crosses", "city", "walls", "gate", "furnace", "statue", "temple", "palace", "fortress", "tabernacle", "tomb"].includes(p.name) && !behind, x0 = fixed !== undefined ? fixed * (Math.abs(known.z ?? 0) > 5 ? 1.6 : 1.15) : centre ? 0 : spots[behind % spots.length] * (known.w > 6 ? 1.6 : 1); if (fixed === undefined) behind++;
        for (let k = 0; k < n; k++) {
          const q = make(p.name, light, id + k * 7)!, x = x0 + k * (k % 2 ? 1 : -1) * (known.w * 0.62), z = (known.z ?? -3) - (crowds.length && p.name !== "stable" ? (p.name === "statue" ? 3.4 : 1.4) : 0) - (k ? 1.4 : 0), y = p.name === "ark" && watery(place) && place !== "shore" ? -1 : ground(x, z);
          const roomy = inside(place) ? Math.min(1, (place === "house" || place === "prison" ? 3.4 : 6.2) / known.h, 5.5 / known.w) : 1, zz = inside(place) ? Math.max(z, place === "temple" ? -7 : place === "palace" ? -5.4 : -3) : z;
          if (Math.abs(x) > 2.5) q.g.rotation.y = -Math.sign(x) * 0.22; add(q.g, x, y - 0.03, zz, this.set.scene); over = Math.max(over, 2.3 + ((known.h * roomy + y - 2.3) * 11) / (11 - zz));
          this.pieces.push({ tick: (t, into) => { q.g.scale.setScalar(roomy * rise(into, i)); q.tick(t, into); if (p.name === "ark" && watery(place)) { q.g.position.y = y + Math.sin(t * 0.8) * 0.12; q.g.rotation.z = Math.sin(t * 0.6) * 0.02; } } });
        }
        // what stands far back needs less of the frame than its own size
        if (insert) { const far = 9 / (9 - (known.z ?? 0)); grow(x0 * far, known.w * far * 1.02); high = Math.max(high, known.h * far); }
        return;
      }
      if (p.name === "bigfish" || (p.name === "fish" && (afloat || watery(place)))) {
        const big = p.name === "bigfish", x = fixed ?? (afloat ? (big ? 2.7 : -1.9) : big && units.length ? 1.8 : 0.2);
        for (let k = 0; k < (big ? 1 : 4); k++) { const b = animal3(p.name, light, id + k); if (!b) break; add(b.g, x, 0, big ? (afloat ? 3 : -1.6) : 1.2); if (big && afloat) b.g.scale.setScalar(0.62); b.g.rotation.y = -0.6; this.pieces.push({ tick: (t) => { b.move(t, true); if (big) { b.g.position.y = (place === "shore" ? -0.35 : -0.5) + Math.sin(t * 0.7) * 0.12; b.g.rotation.x = -0.1; return; } const q = (t * 0.42 + k * 0.27) % 1; b.g.position.set(x + k * 0.4 - 0.7 + q * 0.6, -0.3 + Math.sin(q * Math.PI) * 0.8, 1 + (k % 2) * 0.5); b.g.rotation.set(0.9 - q * 1.8, 1.3, 0); } }); }
        if (big) { grow(x, 4.4); high = Math.max(high, 1.8); } return;
      }
      const beast = ANIMALS.has(p.name) || ["calf", "deer", "wolf", "dog", "fox", "leopard", "dragon", "snake", "locusts", "frogs", "bee", "ant"].includes(p.name);
      const live = beast ? animal3(p.name, light, id) : null, wide = live ? live.w : known ? Math.max(0.7, known.w * 1.06) : roomFor(p.name) / UNIT, spread = wide * (n > 1 ? 0.86 : 1);
      const toRight = fixed !== undefined ? fixed > 0 : stable ? sides++ % 2 === 0 : right <= -left + (r() - 0.5) * 0.4;
      const place0 = fixed !== undefined && !stable && !afloat && p.name !== "prisonbars" && p.name !== "window" ? clear(fixed, spread * n) : fixed;
      const centre = place0 ?? (stable ? (toRight ? 1.75 : -1.75) : toRight ? right + (spread * n) / 2 : left - (spread * n) / 2);
      taken.push([centre - (spread * n) / 2, centre + (spread * n) / 2]);
      const low1 = PLINTH.has(p.name) && !!known && known.h < 0.95;
      for (let k = 0; k < n; k++) {
        const x = p.name === "prisonbars" ? 0 : centre + (k - (n - 1) / 2) * spread, z = beast ? (stable ? -0.9 : k % 2 ? 0.35 : -0.15 - (n > 3 ? (k % 3) * 0.5 : 0)) : known?.z ?? 0.15, faces = p.face ? (p.face === "l" ? -1 : 1) : road && beast ? road : x > 0 ? -1 : 1;
        const on = road && !beast ? onRoad : this.party, y = ground(x, z);
        if (live) {
          const b = k ? animal3(p.name, light, id + k * 5)! : live; b.g.rotation.y = faces * 1.0; add(b.g, x, y, z, on);
          this.pieces.push({ tick: (t, into) => { b.g.scale.setScalar(rise(into, i + k)); b.move(t + k * 1.7, !!road); } }); high = Math.max(high, b.h); continue;
        }
        if (known) {
          let up = 0; if (low1) { const s2 = new Shape(); const c: Stuff = ["#a89a8a", 0.95]; s2.turn([[0.42, 0], [0.36, 0.08], [0.34, 0.5], [0.4, 0.56], [0.4, 0.62]], c, { seg: 26 }); const m = build(s2); add(m, x, y, z, on); up = 0.62; }
          const q = make(p.name, light, id + k)!; add(q.g, x, y + up, z, on); if (!low1 && Math.abs(x) > 1.2 && z > -1) q.g.rotation.y = -Math.sign(x) * 0.25;
          this.pieces.push({ tick: (t, into) => { q.g.scale.setScalar(rise(into, i + k)); q.tick(t, into); } }); high = Math.max(high, known.h + up);
        } else { const q = cutout(p.name, light, id + k, roomFor(p.name) * 1.3, HEIGHT[p.name] ?? 150), g = new Group(); g.add(q.mesh); if (faces < 0 && beast) g.scale.x = -1; add(g, x, y, z, on); this.pieces.push({ tick: (t) => q.draw(t) }); high = Math.max(high, (HEIGHT[p.name] ?? 100) / UNIT); }
      }
      if (fixed === undefined || Math.abs(fixed) < 3) grow(centre, stable ? 0 : spread * n);
    });

    if (afloat) {
      const q = assemble(light, seed, (k) => boat(k, afloat === "ship", true)); boatGroup.add(q.g); this.pieces.push(q); const k = s.time === "storm" ? 3 : 1;
      this.pieces.push({ tick: (t) => { boatGroup.position.y = -0.42 + Math.sin(t * 0.9) * 0.07 * k; boatGroup.rotation.z = Math.sin(t * 0.7) * 0.022 * k; boatGroup.rotation.x = Math.sin(t * 0.8 + 1) * 0.014 * k; } }); grow(0, afloat === "ship" ? 7.4 : 5); high = Math.max(high, 2.2); this.heads.forEach((h) => { h.y -= 0.42; });
    }
    this.effects(light, place);
    this.reach = clamp(Math.max(-left, right) + 0.3, 2.3, 4.4); this.left = left; this.right = right; this.top = high; this.aloft = aloft; this.over = Math.min(over, 6.2);
    this.tick(0, 0);
  }

  private held(what: Held, seed: number): Object3D | null {
    if (what === "baby") { const g = new Group(), m = build(infant(new Shape(), { size: 1.15 })); m.rotation.set(0.15, 0, 0.12); m.position.y = 0.02; g.add(m); return g; }
    if (what === "lamb") { const b = animal3("lamb", this.set.light, seed); if (!b) return null; b.g.scale.setScalar(0.85); b.g.rotation.y = 1.35; const g = new Group(); g.add(b.g); b.g.position.y = -0.22; return g; }
    return inHand(what, seed);
  }

  private inSky(p: PropItem, all: PropItem[], left: number, right: number, l: Light, insert: boolean) {
    const lights = insert ? all.filter((q) => LIGHTS.has(q.name)) : [], k = lights.indexOf(p), alone = right - left < 0.01, fixed = p.x !== undefined ? M(p.x) : undefined;
    if (["birds", "dove", "raven", "eagle", "dovelight"].includes(p.name)) {
      const b = birds(p.name as "birds", l, this.seed, p.n); const x = fixed ?? (p.name === "dovelight" ? 0 : 0.6), y = p.name === "dovelight" ? (this.tall ? 3.1 : 2.75) : this.tall ? 2.9 : 2.35; b.g.position.set(x, y, -1.2); this.party.add(b.g); this.pieces.push(b);
      if (p.name === "dovelight") { shaft(this.party, [x, y + 5, -1.5], [x * 0.4, 0, -1], 1.5, "#ffe8b4", 0.4); const m = new Mesh(new PlaneGeometry(1, 1), lightMaterial("#fff0c4", 0.8)); m.scale.setScalar(3.4); m.position.set(x, y, -1.5); this.party.add(m); }
      return;
    }
    const q = make(p.name, l, this.seed + 5); if (!q) return;
    if (k >= 0) {
      // in an insert the lights of the sky are the subject: they come up large, side by side
      const x = (alone ? k - (lights.length - 1) / 2 : k === 0 ? 0.8 : k === 1 ? -0.8 : 0) * 8.4, z = -20, s = alone ? 4 : 3.2; q.g.scale.setScalar(s); q.g.position.set(x, 6, z); this.party.add(q.g);
      this.pieces.push({ tick: (t, into) => { q.tick(t, into); q.g.position.y = (p.name === "cloud" ? 5.4 : 6.6) - (1 - easeInOut(into / 2.6)) * 2.6; } }); return;
    }
    const at: Partial<Record<AnyProp, [number, number, number, number]>> = { bigstar: [0, 8.4, -21, 2.7], sun: [6.5, 8.6, -34, 3.4], moon: [6.5, 8.6, -34, 3.2], rainbow: [0, -0.5, -26, 1.75], cloud: [-3, 6.6, -26, 2.6], cloudpillar: [-3.4, 0, -11, 1], firepillar: [-3.4, 0, -11, 1], stairs: [1.6, 0, -3.4, 1] };
    const [x, y, z, s] = at[p.name] ?? [0, 4, -6, 1]; q.g.scale.setScalar(s); q.g.position.set(fixed !== undefined ? fixed * (1 - z / 9) : x, y, z); this.party.add(q.g); this.pieces.push(q);
  }

  private tongue(x: number, y: number, z: number) { const q = make("fire", this.set.light, this.seed); if (!q) return; q.g.scale.setScalar(0.2); q.g.children = q.g.children.filter((c) => !(c instanceof PointLight) && !(c instanceof Mesh && c.castShadow)); q.g.position.set(x, y, z); this.party.add(q.g); this.pieces.push(q); }

  /** The walls of water at the Red Sea. */
  private seawalls(l: Light) {
    const dim = l.time === "night" || l.time === "storm", deep = tint("#0f4f86"), mid = tint("#1f86b0"), pale = tint("#7fd0e0"), white = tint("#f4fbff"), A = 44, B = 16;
    for (const side of [-1, 1]) {
      const s = new Shape(), r = random(this.seed + side), pos: number[] = [], index: number[] = [], tone: [number, number, number, number][] = [];
      for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
        const u = i / A, v = j / B, z = 5 - u * 40, fold = Math.sin(z * 1.1 + v * 2.2) * 0.22 + Math.sin(z * 2.7 - v * 5) * 0.1 + Math.sin(z * 0.43 + 2) * 0.35, lean = 0.7 * (1 - v) ** 2 - Math.max(0, v - 0.72) ** 2 * 11;
        pos.push(side * (4.9 - lean * 1.0 + fold * 0.7 + (v > 0.72 ? 0 : v * 0.5)) , v * (6.4 + Math.sin(z * 0.8) * 0.5) - (v > 0.94 ? 0.35 : 0), z);
        const streak = 0.5 + 0.5 * Math.sin(z * 3.1 + v * 3 + Math.sin(z * 1.7) * 2), a = clamp(v * 1.1), c = [0, 1, 2].map((k) => { const q = mix(mix(deep[k], mid[k], a), pale[k], streak ** 6 * 0.55); return mix(q, white[k], clamp((v - 0.8) * 5) * 0.9 + (v < 0.08 ? 0.7 : 0)); });
        tone.push([c[0], c[1], c[2], v > 0.85 || v < 0.08 ? 0.8 : 0.16]);
        if (i < A && j < B) { const q = i * (B + 1) + j; index.push(q, q + 1, q + B + 1, q + 1, q + B + 2, q + B + 1); }
      }
      s.add(pos, index, (i) => tone[i]);
      for (let i = 0; i < 60; i++) { const z = 5 - r() * 38; s.ball(0.2 + r() * 0.3, ["#f2faff", 0.95], { at: [side * (5.45 + (r() - 0.5) * 0.7), 5.95 + r() * 0.45, z], seg: 9, lumpy: 0.2, seed: i }); }
      for (let i = 0; i < 40; i++) { const z = 5 - r() * 34; s.ball([0.24 + r() * 0.2, 0.14, 0.3], ["#f2faff", 0.95], { at: [side * (4.15 + r() * 0.4), 0.05, z], seg: 9, lumpy: 0.2, seed: i }); }
      const m = build(s); m.castShadow = false; this.set.scene.add(m); this.pieces.push({ tick: (t) => { m.position.z = Math.sin(t * 0.5 + side) * 0.35; m.position.y = Math.sin(t * 1.3 + side) * 0.06; } });
      // fish swim past inside the walls
      for (let k = 0; k < 4; k++) { const f = animal3("fish", l, k + (side > 0 ? 4 : 0)); if (!f) continue; f.g.scale.setScalar(1.3); this.set.scene.add(f.g); this.pieces.push({ tick: (t) => { f.move(t, true); const z = 1.5 - ((k * 3.1 + t * 0.6) % 12); f.g.position.set(side * (4.35 - z * 0.02), 1.5 + k * 0.85 + Math.sin(t + k) * 0.15, z); f.g.rotation.y = Math.PI + side * 0.15; } }); }
      if (dim) { const p = new PointLight("#8fd8ff", 26, 14, 1.3); p.position.set(side * 2.6, 3.6, 2.4); this.party.add(p); }
    }
  }

  private effects(l: Light, place: Place) {
    const f = this.fx, room = inside(place), dim = l.time === "night" || l.time === "storm" || room;
    if (f.has("rays")) for (let i = 0; i < 5; i++) { const m = shaft(this.party, [0.9 - i * 0.55, 15, -4.3], [-4.4 + i * 2.2, 0, -2.4], 0.9, dim ? l.rim : "#ffe8b0", dim ? 0.36 : 0.26), a = (m.material as MeshBasicMaterial).opacity; this.pieces.push({ tick: (t) => { (m.material as MeshBasicMaterial).opacity = a * (0.7 + 0.3 * Math.sin(t * 0.7 + i * 1.3)); } }); }
    if (f.has("glow") || f.has("light")) { const m = new Mesh(new PlaneGeometry(1, 1), lightMaterial("#ffd98c", (f.has("light") ? 0.75 : 0.55) * (dim ? 1 : 0.6))); m.position.set(0, 1.9, -1.6); this.party.add(m); const p = new PointLight("#ffdc9c", dim ? 16 : 6, 14, 1.4); p.position.set(0, 3, 1.5); this.party.add(p); this.pieces.push({ tick: (t) => m.scale.setScalar(8.5 * (1 + 0.04 * Math.sin(t * 1.4))) }); }
    if (f.has("smoke")) for (const x of [-2.4, 0.4, 2.6]) { const q = smoke(1.1, 7, this.seed + x, "#6a6068", 22); q.position.set(x, 0, -4.5); this.party.add(q); }
    if (f.has("waves") && !watery(place) && !room) { const w = water(l, 200, 60, 1.6); this.set.scene.add(w); this.pieces.push({ tick: (t) => { w.position.set(0, 0.05 + Math.sin(t * 0.7) * 0.03, 31.6); } }); }
    if (f.has("lightning")) {
      const r = random(this.seed + 3), bolts = [0, 1, 2].map(() => { const pos: number[] = [], idx: number[] = []; let x = (r() - 0.5) * 60, y = 70; while (y > 4) { const k = pos.length / 3; pos.push(x - 0.5, y, 0, x + 0.5, y, 0); if (k) idx.push(k - 2, k, k - 1, k - 1, k, k + 1); x += (r() - 0.5) * 11; y -= 4 + r() * 5; } const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); const m = new Mesh(g, new MeshBasicMaterial({ color: "#eef2ff", side: 2, fog: false, toneMapped: false, transparent: true, blending: AdditiveBlending })); m.position.z = -130; m.visible = false; this.set.scene.add(m); return m; });
      const p = new PointLight("#b8ccff", 0, 60, 0.6); p.position.set(3, 9, 2); this.party.add(p);
      this.pieces.push({ tick: (t) => { const k = (t * 0.32) % 1, n = Math.floor(t * 0.32) % 3, on = k < 0.09 ? 1 : k > 0.13 && k < 0.2 ? 0.7 : 0; bolts.forEach((b, i) => { b.visible = on > 0 && i === n; }); p.intensity = on * 42; } });
    }
  }

  /** Who speaks: the number of a head, or -1 for nobody. */
  speak(i: number) { for (const q of this.actors) q.a.talks = q.index === i; }

  /** Where the party is on its way, for the camera. */
  offset(into: number) { return this.road ? this.road * (-ROAD + ((into * PACE) % (ROAD * 2))) : 0; }

  /** One moment. `t` is a clock that never stops, `into` the seconds since this scene came up. */
  tick(t: number, into: number) {
    const x = this.offset(into); this.party.position.x = x; this.set.key.target.position.x = x; this.set.key.position.x = x + this.keyX;
    this.set.tick(t, into); for (const p of this.pieces) p.tick(t, into);
  }

  dispose() { discard(this.set.scene); this.set.key.shadow.map?.dispose(); }
}
export type { Thing };
