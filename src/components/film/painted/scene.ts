import { parseScene, type CastItem, type PropItem } from "@/components/story/cartoon/parse";
import { ANIMALS, BACK_PROPS, SKY_PROPS } from "@/components/story/cartoon/Props";
import type { AnyProp, Fx, Place, PropName, Role } from "@/components/story/cartoon/vocab";
import { TAU, Sprites, alpha, at, beam, clamp, easeInOut, easeOut, glow, line, oval, poly, random, smooth, star, vertical, type Ctx } from "./brush";
import { animal, camel, donkey } from "./animals";
import { inside, lightOf, tones, watery, type Light } from "./light";
import { baby, group, headHeight, person, type Person } from "./people";
import { boat, fire, manger, openHouse, prop } from "./props";
import { paintSetting, type Stage } from "./setting";

/** One moment of a scene. */
export interface Moment {
  x: Ctx;
  /** Seconds of life, for everything that moves by itself. */
  t: number;
  /** Seconds since this part of the film began, for people arriving. */
  into: number;
  layer: Stage["layer"];
}

interface Placed { y: number; draw: (m: Moment, l: Light) => void }

export const GROUPS = new Set<Role>(["crowd", "army", "disciples"]);
export const CHILDREN = new Set<Role>(["boy", "girl", "child"]);
export const WALKS = new Set(["walk", "run", "lead"]);
export const LYING = new Set(["lie", "sleep", "dead"]);
/** Small precious things stand on a stone so they are seen. */
export const PLINTH = new Set<AnyProp>(["key", "ring", "jewels", "honey", "crown", "cup", "book", "scroll", "seal", "bowl", "bread", "lamp"]);
const ARRIVE = 13;
/** How high things stand, so the camera can frame them. */
export const HEIGHT: Partial<Record<AnyProp, number>> = {
  tree: 348, palm: 363, olive: 299, "tree-fruit": 348, vine: 115, burningbush: 137, reeds: 144, flowers: 50, rock: 86, stone: 46,
  rocks: 64, sheaves: 115, grain: 115, thorns: 83, fig: 348, sheep: 76, goat: 85, ram: 76, lamb: 52, cow: 171, ox: 171,
  donkey: 205, camel: 308, horse: 214, lion: 158, bear: 137, snake: 58, fish: 23, bigfish: 147, frogs: 30, pig: 55, tent: 216,
  altar: 177, well: 162, ark: 373, boat: 274, ship: 394, tower: 380, city: 350, walls: 268, gate: 268, throne: 268, temple: 376,
  house: 215, palace: 372, pillar: 334, tomb: 284, cross: 330, crosses: 346, manger: 84, stable: 503, table: 110, wagon: 156,
  chariot: 113, pit: 34, furnace: 330, idol: 259, tabernacle: 193, "ark-covenant": 161, lampstand: 163, bed: 70, window: 300,
  prisonbars: 330, pyramid: 299, ruins: 244, fortress: 268, market: 176, synagogue: 283, statue: 390, scroll: 73, sword: 37,
  spear: 40, sling: 17, trumpet: 68, cup: 68, bread: 30, jar: 76, jars: 82, sacks: 64, coat: 60, crown: 57, staff: 211, net: 50,
  basket: 59, lamp: 44, gifts: 62, coins: 31, bowl: 39, chains: 25, money: 31, book: 59, seal: 73, anchor: 121, rope: 41,
  heart: 290, globe: 302, honey: 123, milk: 110, oil: 124, seeds: 80, door: 236, wheel: 190, bow: 218, axe: 162, knife: 84,
  footprints: 45, ring: 120, robe: 217, shoes: 37, bones: 54, yoke: 111, pot: 124, jewels: 55, veil: 270, armour: 269, scales: 204,
  pen: 143, branch: 154, grapes: 160, fountain: 175, whirlwind: 376, nest: 196, deer: 234, wolf: 120, dog: 113, fox: 121,
  leopard: 112, dragon: 296, bee: 212, ant: 64,
};
/** Seen high above the ground wherever they are, so the camera stays back. */
export const ALOFT = new Set<AnyProp>(["rainbow", "cloudpillar", "firepillar", "stairs", "dove", "raven", "eagle", "birds", "dovelight", "bigstar"]);

/** What a picture for a few words of a verse takes over from the scene of its part. */
export interface Insert {
  /** The seeds of the people already met, so they keep their faces and clothes. */
  looks: ReadonlyMap<Role, number>;
}
/** The great lights and the clouds, that an insert shows by themselves. */
export const LIGHTS = new Set<AnyProp>(["sun", "moon", "bigstar", "cloud"]);
/** Travellers pass the same things again after this much road. */
const LOOP = 1700;

function widthOf(c: CastItem) {
  if (GROUPS.has(c.role)) return 330;
  if (c.role === "giant") return 200;
  if (c.role === "angel") return 255;
  if (LYING.has(c.pose)) return 250;
  if (["kneel", "pray", "sit", "eat", "play", "plant"].includes(c.pose)) return 152;
  return CHILDREN.has(c.role) ? 86 : ["reach", "point", "fight", "carry"].includes(c.pose) ? 138 : 122;
}
export function roomFor(p: AnyProp) {
  if (["globe", "dragon", "veil", "fountain", "bones", "seeds", "plough", "yoke", "branch"].includes(p)) return 300;
  if (["armour", "robe", "honey", "milk", "bricks", "scales", "whirlwind", "wheel", "ant", "bee", "deer", "wolf", "dog", "fox", "leopard", "footprints", "nest"].includes(p)) return 230;
  if (["tree", "olive", "tree-fruit", "fig", "palm", "bigfish"].includes(p)) return 250;
  if (["table", "bed", "wagon", "chariot", "ark-covenant", "pit", "vine", "grain", "sheaves", "throne", "jars"].includes(p)) return 230;
  if (["cow", "ox", "donkey", "horse", "camel", "lion", "bear"].includes(p)) return 225;
  return ["sheep", "goat", "ram", "lamb", "calf", "pig", "fish"].includes(p) ? 96 : 140;
}

/**
 * A scene of the storyboard language (story/cartoon/vocab.ts) painted in the style of the Christmas film.
 * The same words always give the same picture.
 */
export class PaintedScene {
  readonly heads: { x: number; y: number }[] = [];
  readonly groups: { x: number; y: number }[] = [];
  /** Half the width that has to be in view. */
  readonly reach: number;
  /** The ground covered by people and things, and the top of the highest. */
  readonly left: number;
  readonly right: number;
  readonly top: number;
  /** Something flies or stands high in this scene. */
  readonly aloft: boolean;
  /** The seed of the first person of every kind. */
  readonly looks = new Map<Role, number>();
  /** The scene has something tall, so the camera stands further back. */
  readonly tall: boolean;
  readonly shaking: boolean;
  readonly dramatic: boolean;
  private readonly light: Light;
  private readonly place: Place;
  private readonly fx: Set<Fx>;
  private readonly sky: PropItem[] = [];
  private readonly back: Placed[] = [];
  private readonly near: Placed[] = [];
  private readonly sprites: Sprites;
  /** Scenes with the same kit are painted with the same sprites. */
  readonly kit: string;
  private readonly seawall: boolean;
  private readonly afloat: "boat" | "ship" | null;
  private readonly starY: number;
  /** He walks on the water. */
  private readonly wading: boolean;
  /** Everyone is gathered at the open stable or house. */
  private readonly hearth: boolean;
  /** Direction of travel when the whole party is on the road, else 0. */
  private readonly road: number;

  constructor(readonly source: string, readonly seed: number, sprites: (kit: string) => Sprites, private readonly insert?: Insert) {
    const s = parseScene(source), r = random(seed);
    /** The things of an insert come up as they are named. */
    const rise = (into: number, i: number) => (insert ? 0.72 + 0.28 * easeOut((into - 0.12 * i) / 0.9) : 1);
    this.fx = new Set(s.fx);
    this.shaking = this.fx.has("quake");
    this.dramatic = s.time === "storm" || ["lightning", "quake", "firerain", "hail", "darkness", "blood"].some((f) => this.fx.has(f as Fx));
    this.seawall = s.props.some((p) => p.name === "seawall");
    const vessel = s.props.find((p) => p.name === "boat" || p.name === "ship");
    // He came to them walking on the sea: the boat waits behind Him
    const onWater = !!vessel && s.place === "sea" && s.cast.some((c) => c.role === "jesus" && c.pose === "walk");
    this.wading = onWater;
    this.afloat = vessel && watery(s.place) && s.place !== "shore" && !onWater ? (vessel.name as "boat" | "ship") : null;
    // people by the sea stand on its shore unless they have a boat
    this.place = this.seawall ? "wilderness" : !onWater && (s.place === "sea" || s.place === "lake") && !this.afloat && !(s.props.some((p) => p.name === "ark") && s.place === "sea") && (s.cast.length || s.props.some((p) => !SKY_PROPS.has(p.name) && p.name !== "bigfish" && p.name !== "fish")) ? "shore" : s.place;

    let cast = s.cast.filter((c) => c.role !== "baby"), props = s.props.filter((p) => p !== vessel || !this.afloat);
    const infants = s.cast.filter((c) => c.role === "baby").length, has = (n: PropName) => props.some((p) => p.name === n);
    const drop = (n: PropName) => { props = props.filter((p) => p.name !== n); };
    this.light = lightOf(this.place, s.time);
    // a star over a house: the house is seen from outside, open and full of light
    const house = inside(s.place) && has("bigstar");
    if (house) { this.place = "city"; this.light = lightOf("city", s.time); }
    this.kit = `${this.place} ${s.time} ${seed}`;
    this.sprites = sprites(this.kit);
    const stable = (this.hearth = has("stable") || house), hold = new Map<CastItem, Person["hold"]>();
    this.tall = ["stable", "ark", "cross", "crosses", "temple", "tower", "city", "statue", "pyramid", "bigstar", "cloudpillar", "firepillar", "stairs", "dovelight", "palace", "seawall", "tabernacle"].some((n) => has(n as PropName)) || cast.some((c) => c.role === "giant");
    this.starY = this.tall ? -640 : -455;

    // ── who holds what ──
    const give = (what: Person["hold"], thing: PropName | null, fits: (c: CastItem) => boolean) => {
      const c = cast.find((q) => !GROUPS.has(q.role) && !hold.has(q) && fits(q));
      if (!c) return false;
      hold.set(c, what); if (thing) drop(thing); return true;
    };
    let cradle = false;
    if (infants) {
      if (has("manger")) cradle = true;
      else if (!give("baby", null, (c) => ["carry", "sit", "hug", "reach"].includes(c.pose) && c.role !== "wiseman") && !give("baby", null, (c) => ["mary", "woman", "oldwoman", "queen"].includes(c.role))) cradle = !give("baby", null, (c) => !LYING.has(c.pose) && c.role !== "wiseman" && c.role !== "angel");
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
    if (has("net")) give("net", "net", (c) => c.role === "fisherman" || c.pose === "throw" || c.pose === "reach");
    if (cast.some((c) => c.pose === "fight")) drop("sword");
    if (cast.some((c) => c.pose === "throw") && has("sling")) drop("sling");

    // ── riders ──
    const kings = cast.filter((c) => c.role === "wiseman" && WALKS.has(c.pose));
    const camels = kings.length > 0 && has("camel");
    const mary = cast.find((c) => c.role === "mary"), led = !!mary && has("donkey") && cast.some((c) => c.pose === "lead" || (c.role === "joseph" && WALKS.has(c.pose)));
    if (camels) { cast = cast.filter((c) => !kings.includes(c)); drop("camel"); }
    if (led) { cast = cast.filter((c) => c !== mary); drop("donkey"); }

    // ── travel ──
    const walkers = cast.filter((c) => WALKS.has(c.pose)), dirOf = (c: CastItem) => (c.face === "l" ? -1 : 1);
    const structure = props.some((p) => BACK_PROPS.has(p.name) || p.name === "altar" || p.name === "well" || p.name === "pillar" || p.name === "throne");
    const together = walkers.length > 0 && cast.every((c) => WALKS.has(c.pose) || c.pose === "carry") && walkers.every((c) => dirOf(c) === dirOf(walkers[0]));
    this.road = camels || led ? 1 : insert && s.props.length ? 0 : together && !structure && !inside(this.place) && !watery(this.place) && this.place !== "heaven" && this.place !== "city" ? dirOf(walkers[0]) : 0;
    const road = this.road;
    const step = (into: number, dir: number) => (road ? 0 : insert ? -dir * 110 * (1 - smooth(into / 4.5)) : -dir * 190 * (1 - smooth(into / ARRIVE)));
    const onMove = (into: number) => !!road || into < (insert ? 3.9 : ARRIVE - 1.6);

    // ── places for the people ──
    let high = 0;
    const units: { c: CastItem; w: number }[] = [];
    for (const c of cast) for (let k = 0; k < Math.min(c.n, GROUPS.has(c.role) ? 2 : 5); k++) units.push({ c, w: widthOf(c) });
    const total = units.reduce((a, u) => a + u.w, 0), room = this.afloat ? (this.afloat === "ship" ? 380 : 262) : 820, squeeze = Math.min(1, room / Math.max(1, total));
    let left = 0, right = 0;
    const grow = (a: number, w: number) => { left = Math.min(left, a - w / 2); right = Math.max(right, a + w / 2); };
    if (stable) grow(0, 720);
    let run = -(total * squeeze) / 2;
    const crib = has("manger") || (cradle && !stable) ? 150 : 0;
    units.forEach(({ c, w }, i) => {
      const many = units.filter((u) => u.c === c), k = many.length > 1 ? units.slice(0, i).filter((u) => u.c === c).length : 0;
      let px = c.x !== undefined ? (c.x - 50) * 8.2 + (k - (many.length - 1) / 2) * w * 0.8 : run + (w * squeeze) / 2;
      run += w * squeeze;
      if (crib && c.x === undefined) px += px <= 0 && !(units.length === 1) ? -crib / 2 : crib / 2;
      const isGroup = GROUPS.has(c.role), walk = WALKS.has(c.pose) || (c.pose === "carry" && !!road), dir = walk ? dirOf(c) : 1;
      const face = c.face ? (c.face === "l" ? -1 : 1) : walk ? 1 : units.length === 1 ? (px > 20 ? -1 : 1) : px > (crib ? -10 : 10) ? -1 : 1;
      const y = this.afloat ? -20 + (i % 2) * 4 : isGroup ? -24 : (i % 2) * 7 - 2, size = this.afloat ? 0.8 : 1, id = this.looks.has(c.role) ? seed + i * 31 : insert?.looks.get(c.role) ?? seed + i * 31;
      if (!this.looks.has(c.role)) this.looks.set(c.role, id);
      high = Math.max(high, c.role === "army" ? 310 : isGroup ? 235 : headHeight(c.role, c.pose) * size + 32);
      const inBed = LYING.has(c.pose) && has("bed");
      if (inBed) { drop("bed"); this.near.push({ y: y - 1, draw: ({ x, t }, l) => at(x, px, y, 1.2, () => prop({ x, t, l, seed: id, sprites: this.sprites }, "bed")) }); }
      const seat = c.pose === "sit" && has("throne") && ["king", "queen", "pharaoh", "man", "elder"].includes(c.role);
      if (seat) { drop("throne"); this.back.push({ y: -30, draw: ({ x, t }, l) => at(x, px - face * 16, -4, 1.12, () => prop({ x, t, l, seed: id, sprites: this.sprites }, "throne")) }); }
      this.near.push({
        y, draw: ({ x, t, into }, l) => {
          const dx = walk ? step(into, dir) : 0, moving = walk && onMove(into);
          if (isGroup) at(x, px + dx, y, size, () => group(x, c.role as "crowd", c.pose, id, t, l, moving), face < 0);
          else at(x, px + dx, inBed ? y - 68 : this.afloat && LYING.has(c.pose) ? y - 30 : y, size, () => person(x, { role: c.role, pose: c.pose, seed: id, t, light: l, moving, hold: hold.get(c) }), face < 0);
        },
      });
      grow(px, w * 0.9);
      if (isGroup) this.groups.push({ x: px, y: -200 });
      else if (!LYING.has(c.pose)) this.heads.push({ x: px, y: y - headHeight(c.role, c.pose) * size });
      if (this.fx.has("tongues")) for (const q of isGroup ? [-120, -66, 0, 66, 120] : [0]) this.near.push({ y: 90, draw: ({ x, t }) => at(x, px + q, y - headHeight(isGroup ? "man" : c.role, c.pose) - 34, 0.3, () => fire(x, t + q)) });
    });
    if (camels) [-330, -10, 310].forEach((a, i) => {
      this.near.push({ y: i * 5, draw: ({ x, t }, l) => at(x, a, i * 5, 0.86, () => camel(x, t + i * 1.9, l, true, () => at(x, -8, -206, 0.98, () => person(x, { role: "wiseman", pose: "kneel", seed: i, t, light: l, hold: "gift" })), ["#8a2a4a", "#2f5a8a", "#8a5a1c"][i])) });
      this.heads.push({ x: a, y: -300 }); grow(a, 300);
    });
    if (led) {
      const withBaby = hold.has(mary!), a = left - 150;
      this.near.push({ y: 3, draw: ({ x, t }, l) => at(x, a, 3, 1.12, () => donkey(x, t, l, true, () => at(x, -6, -122, 0.82, () => person(x, { role: "mary", pose: "kneel", seed: 3, t, light: l, hold: withBaby ? "baby" : "none" })))) });
      this.heads.push({ x: a, y: -270 }); grow(a, 260);
    }
    if (cradle) this.near.push({ y: 6, draw: ({ x, t }, l) => at(x, 0, 6, 1.05, () => (has("manger") || stable ? manger({ x, t, l, seed, sprites: this.sprites }, true) : (animalBasket(x, l), baby(x, 0, -34, l)))) });
    if (has("manger")) { if (!cradle) this.near.push({ y: 6, draw: ({ x, t }, l) => manger({ x, t, l, seed, sprites: this.sprites }, false) }); drop("manger"); }

    // ── places for the things ──
    let behind = 0, sides = 0;
    const golden = cast.some((c) => c.role === "crowd" || c.role === "king");
    if (house) this.back.push({ y: -1, draw: ({ x, t }, l) => at(x, 0, -10, 1.12, () => openHouse({ x, t, l, seed, sprites: this.sprites })) });
    const spots = units.length || crib ? [170, -230, 520, -560, 0] : [0, 330, -330, 620, -620];
    const passing = (px: number, scroll: number) => (road ? ((((px - scroll + LOOP / 2) % LOOP) + LOOP) % LOOP) - LOOP / 2 : px);
    let aloft = false;
    props.forEach((p, i) => {
      if (SKY_PROPS.has(p.name) || p.name === "seawall") { if (ALOFT.has(p.name)) aloft = true; } else high = Math.max(high, (HEIGHT[p.name] ?? 100) * (BACK_PROPS.has(p.name) ? 1.05 : PLINTH.has(p.name) ? 1.6 : 1.05));
      const id = seed + 1000 + i * 17, n = Math.min(p.n, 7), fixed = p.x !== undefined ? (p.x - 50) * 8.2 : undefined, args = (m: Moment, l: Light) => ({ x: m.x, t: m.t, l, seed: id, sprites: this.sprites });
      if (p.name === "seawall") return;
      if ((p.name === "boat" || p.name === "ship") && watery(this.place)) {
        // at its mooring, or out on the water
        this.back.push({ y: -70, draw: (m, l) => at(m.x, fixed ?? 235, (onWater ? -96 : -34) + Math.sin(m.t * 0.8) * 4, onWater ? 0.72 : 0.9, () => { prop(args(m, l), p.name); if (onWater) at(m.x, 0, -34, 0.62, () => group(m.x, "disciples", "look", id, m.t, l, false)); if (onWater) boat(args(m, l), false, true); }) });
        grow(fixed ?? 235, 330);
        return;
      }
      if (SKY_PROPS.has(p.name)) { this.sky.push(p); return; }
      if (BACK_PROPS.has(p.name)) {
        const a = fixed ?? (["stable", "ark", "cross", "crosses", "city", "walls", "gate", "furnace"].includes(p.name) ? 0 : spots[behind++ % spots.length]);
        const size = p.name === "stable" || p.name === "cross" || p.name === "crosses" ? 1.12 : p.name === "ark" ? 1.2 : p.name === "furnace" ? 1.9 : p.name === "tent" ? 1.15 : 1.05;
        for (let k = 0; k < n; k++) this.back.push({ y: p.name === "stable" ? 0 : -60 + k, draw: (m, l) => at(m.x, a + k * (k % 2 ? 1 : -1) * 260, p.name === "stable" || p.name === "tomb" || p.name === "furnace" ? -10 : -28, size * rise(m.into, i), () => prop(args(m, l), p.name, insert ? m.into : undefined)) });
        if (insert) grow(a, ["house", "tent", "tower", "tomb", "cross", "furnace", "statue"].includes(p.name) ? 330 : 560);
        if (p.name === "ark") grow(a, 940); else if (["city", "walls", "gate", "fortress"].includes(p.name)) grow(a, 560);
        return;
      }
      if (p.name === "bigfish" || (p.name === "fish" && (this.afloat || watery(this.place)))) {
        const big = p.name === "bigfish", a = fixed ?? (this.afloat ? (big ? 330 : 250) : big && units.length ? 230 : 40);
        for (let k = 0; k < (big ? 1 : 4); k++) this.near.push({ y: big ? -30 : 30, draw: ({ x, t }, l) => { const q = big ? 0 : (t * 0.42 + k * 0.27) % 1, up = big ? 0 : Math.sin(q * Math.PI) * 74; if (big || q < 0.98) at(x, a + (big ? 0 : k * 58 - 90 + q * 70), big ? (this.place === "shore" ? -62 : 6) : 34 - up, big && this.place !== "shore" ? 1.1 : 1, () => animal(x, p.name, t, l, false), false, big ? 0 : -0.9 + q * 1.8); } });
        if (big) grow(a, 520);
        return;
      }
      if (["locusts", "frogs"].includes(p.name)) { this.near.push({ y: 40, draw: (m, l) => { animal(m.x, p.name, m.t, l, true); } }); return; }
      const beast = ANIMALS.has(p.name) || p.name === "calf", w = roomFor(p.name), spread = w * (n > 1 ? 0.72 : insert && beast && w > 200 ? 1.2 : 1);
      const toRight = fixed !== undefined ? fixed > 0 : stable ? sides++ % 2 === 0 : right <= -left + (r() - 0.5) * 60;
      const centre = fixed ?? (stable ? (toRight ? Math.min(right, 170) + 60 : Math.max(left, -170) - 60) : toRight ? right + (spread * n) / 2 : left - (spread * n) / 2);
      const low = PLINTH.has(p.name), front = low || (!beast && w === 140 && !["altar", "well", "bush", "burningbush", "thorns", "reeds", "idol", "lampstand", "pillar", "window", "prisonbars", "rock", "rocks"].includes(p.name));
      for (let k = 0; k < n; k++) {
        const a = p.name === "prisonbars" ? 0 : centre + (k - (n - 1) / 2) * spread, y = beast ? (stable ? -14 + k : k % 2 ? 20 : 4) : front ? 16 : p.name === "prisonbars" ? 60 : -12;
        const faces = p.face ? (p.face === "l" ? -1 : 1) : road && beast ? road : a > 0 ? -1 : 1;
        this.near.push({
          y, draw: (m, l) => {
            const { x, t } = m, scroll = road * t * 58, px = road && !beast ? passing(a, scroll) : a;
            at(x, px, y, (beast ? 1 : front ? 1.12 : 1.05) * rise(m.into, i + k), () => {
              if (low) { const c = tones("#8a7a70", l); poly(x, [[-46, 0], [-38, -52], [38, -52], [46, 0]], vertical(x, -52, 0, c[0], c[2])); oval(x, 0, -52, 42, 9, c[0]); x.translate(0, -52); }
              if (beast) animal(x, p.name, t + k * 1.7, l, !!road, p.name === "calf" && golden ? "#f0b838" : undefined); else prop({ ...args(m, l), seed: id + k }, p.name, insert ? m.into : undefined);
            }, beast && faces < 0);
          },
        });
      }
      if (fixed === undefined || Math.abs(fixed) < 420) grow(centre, stable ? 0 : spread * n * 0.92);
    });
    this.near.sort((a, b) => a.y - b.y); this.back.sort((a, b) => a.y - b.y);
    if (this.afloat) grow(0, this.afloat === "ship" ? 620 : 480);
    this.reach = clamp(Math.max(-left, right) + 30, 320, 560);
    this.left = left; this.right = right; this.top = high; this.aloft = aloft;
  }

  paint(m: Moment) {
    const { x, t, layer } = m, l = this.light, scroll = this.road * t * 58;
    paintSetting({ x, place: this.place, light: l, seed: this.seed, t, scroll, sprites: this.sprites, layer, ownLight: this.sky.some((p) => p.name === "sun" || p.name === "moon" || p.name === "bigstar") });
    this.skyThings(m, l);
    if (this.seawall) layer(0.9, () => prop({ x, t, l, seed: this.seed, sprites: this.sprites }, "seawall"));
    this.farEffects(m, l);
    layer(0.94, () => {
      const floats = watery(this.place) && this.place !== "shore" && !this.afloat && !this.wading && this.back.length > 0;
      if (floats) { x.save(); x.translate(0, 26 + Math.sin(t * 0.8) * 9); x.rotate(Math.sin(t * 0.6) * 0.022); }
      for (const p of this.back) p.draw(m, l);
      if (floats) { x.restore(); this.swell(x, t, l, 1.8); }
    });
    // people in a lit doorway keep the colours of their robes
    const lit = this.hearth ? { ...l, dim: 0.14, key: "#ffe0b0" } : l;
    layer(1, () => {
      if (this.afloat) {
        const storm = l.time === "storm" ? 3 : 1, bob = Math.sin(t * 0.9) * 7 * storm, rot = Math.sin(t * 0.7) * 0.018 * storm, args = { x, t, l, seed: this.seed, sprites: this.sprites };
        x.save(); x.translate(0, 14 + bob); x.rotate(rot);
        boat(args, this.afloat === "ship", false); for (const p of this.near) if (p.y < 20) p.draw(m, l); boat(args, this.afloat === "ship", true); x.restore();
        // the sea closes over the keel
        this.swell(x, t, l, storm);
        for (const p of this.near) if (p.y >= 20) p.draw(m, l);
      } else for (const p of this.near) p.draw(m, lit);
    });
    this.nearEffects(m, l);
  }

  /** Only what falls and flies between the camera and the people, for the films that are not painted (three/film.ts). */
  air(m: Moment) { this.nearEffects(m, this.light, true); }

  /** The near water, in front of whatever floats. */
  private swell(x: Ctx, t: number, l: Light, k: number) {
    x.fillStyle = vertical(x, 14, 220, alpha(l.water, 0.55), l.waterDeep); x.beginPath(); x.moveTo(-1300, 760);
    for (let a = -1300; a <= 1300; a += 24) x.lineTo(a, 32 + Math.sin(a * 0.021 + t * 1.3) * 6 * k + Math.sin(a * 0.05 - t * 1.9) * 3 * k);
    x.lineTo(1300, 760); x.fill();
  }

  private skyThings({ x, t, into, layer }: Moment, l: Light) {
    // in an insert the lights of the sky are the subject: they come up large, side by side
    const lights = this.insert ? this.sky.filter((p) => LIGHTS.has(p.name)) : [], alone = this.right - this.left < 1;
    for (const p of this.sky) {
      const k = lights.indexOf(p);
      if (k >= 0) {
        const a = (alone ? (k - (lights.length - 1) / 2) : k === 0 ? 0.8 : k === 1 ? -0.8 : 0) * 330, up = 1 - easeInOut(into / 2.6), s = alone ? 1.5 : 1.15;
        layer(0.2, () => at(x, a, (p.name === "cloud" ? -300 : -345) + up * 130, s, () => prop({ x, t, l, seed: this.seed + 5, sprites: this.sprites }, p.name)));
        continue;
      }
      const fixed = p.x !== undefined ? (p.x - 50) * 8.2 : undefined, args = { x, t, l, seed: this.seed + 5, sprites: this.sprites };
      const [d, a, b]: [number, number, number] = p.name === "bigstar" ? [0.6, 0, this.starY] : p.name === "sun" ? [0.2, 190, -500] : p.name === "moon" ? [0.2, 180, -500] : p.name === "rainbow" ? [0.4, 0, -40] : p.name === "cloud" ? [0.4, -120, -470] : p.name === "cloudpillar" || p.name === "firepillar" ? [0.7, -250, -60] : p.name === "stairs" ? [0.9, 80, -20] : [0.8, p.name === "dovelight" ? 0 : 110, 0];
      layer(d, () => at(x, fixed ?? a, b, 1, () => prop(args, p.name)));
    }
  }

  private farEffects({ x, t, layer }: Moment, l: Light) {
    const f = this.fx, bright = !inside(this.place) && (l.time === "day" || this.place === "heaven");
    if (f.has("rays")) layer(0.7, () => { for (let i = 0; i < 6; i++) beam(x, -30 + i * 12, -1050, 90, 90, (bright ? 0.24 : 0.5) + (bright ? 0.12 : 0.3) * Math.sin(t * 0.7 + i * 1.3), bright ? "#ffe0a0" : l.rim, -430 + i * 172); glow(x, 0, -760, 520, 0.5, "#fff0c4", 1, !bright); });
    if (f.has("glow") || f.has("light")) layer(0.9, () => {
      // light on a sky that is bright already would only bleach it
      const dark = l.time === "night" || l.time === "storm", k = (f.has("light") ? 0.6 : 0.46) + 0.05 * Math.sin(t * 1.4);
      glow(x, 0, -230, 480, k, "#ffd98c", 1, dark); glow(x, 0, -230, 190, 0.4, "#fff2cc", 1, dark);
      if (f.has("light")) { x.save(); x.translate(0, -230); x.rotate(t * 0.03); for (let i = 0; i < 14; i++) { x.rotate(TAU / 14); poly(x, [[0, -3], [420 + 60 * Math.sin(i * 2 + t), -26], [420 + 60 * Math.sin(i * 2 + t), 26], [0, 3]], `rgba(255,240,200,${0.05 + 0.03 * Math.sin(t + i * 1.7)})`); } x.restore(); }
    });
    if (f.has("lightning")) layer(0.4, () => {
      const k = (t * 0.32) % 1, n = Math.floor(t * 0.32), on = k < 0.09 ? 1 : k > 0.13 && k < 0.2 ? 0.7 : 0; if (!on) return;
      const r = random(n + this.seed); let a = (r() - 0.5) * 700, b = -900; const p: [number, number][] = [[a, b]];
      while (b < -170) { a += (r() - 0.5) * 120; b += 50 + r() * 60; p.push([a, b]); }
      glow(x, p[4][0], -560, 900, 0.7 * on, "#b8ccff"); x.strokeStyle = "rgba(190,210,255,.5)"; x.lineWidth = 16; x.lineJoin = "round"; x.beginPath(); p.forEach(([u, v]) => x.lineTo(u, v)); x.stroke(); x.strokeStyle = "#ffffff"; x.lineWidth = 5; x.stroke();
    });
    if (f.has("smoke")) layer(0.8, () => { for (let i = 0; i < 16; i++) { const q = (t * 0.045 + i / 16) % 1; glow(x, Math.sin(i * 2.3) * 260 + Math.sin(t * 0.3 + i) * 30, -60 - q * 640, 90 + q * 120, 0.34 * Math.sin(q * Math.PI), i % 2 ? "#5a5260" : "#7a707c", 0.8, false); } });
  }

  private nearEffects({ x, t, layer }: Moment, l: Light, only = false) {
    const f = this.fx, r = random(this.seed + 99);
    layer(1.12, () => {
      // dust in the light, fireflies at night: the air is never still
      if (!only) for (let i = 0; i < 18; i++) { const q = (i * 0.618 + t * (0.028 + 0.014 * (i % 3))) % 1; glow(x, Math.sin(i * 2.4 + t * 0.24) * 430, 60 - q * 470, 4 + (i % 4) * 1.6, 0.55 * Math.sin(q * Math.PI), l.rim); }
      if (f.has("sparkles") || f.has("stars")) for (let i = 0; i < 26; i++) { const k = Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + r()) + i * 1.7), 4), a = (r() - 0.5) * 980, b = -70 - r() * (f.has("sparkles") ? 430 : 700); star(x, a, b, 9 + r() * 9, k * 0.9, t); }
      const fall = f.has("rain") ? "rain" : f.has("hail") ? "hail" : f.has("snow") ? "snow" : f.has("firerain") ? "fire" : null;
      if (fall) {
        const speed = fall === "snow" ? 60 : fall === "fire" ? 420 : fall === "hail" ? 800 : 1150, n = fall === "fire" ? 40 : fall === "snow" ? 90 : 130;
        x.lineCap = "round";
        for (let i = 0; i < n; i++) {
          const z = 0.6 + r() * 0.8, y = ((r() * 1300 + t * speed * z) % 1300) - 1000, a = (r() - 0.5) * 1900 - (fall === "snow" ? Math.sin(t * z + i) * -26 : (y + 1000) * 0.12);
          if (fall === "rain") { x.strokeStyle = `rgba(206,224,240,${0.2 + 0.24 * (z - 0.6)})`; x.lineWidth = 1.7 * z; x.beginPath(); x.moveTo(a, y); x.lineTo(a - 7 * z, y + 50 * z); x.stroke(); }
          else if (fall === "fire") { x.strokeStyle = "#ff9a40"; x.lineWidth = 5 * z; x.beginPath(); x.moveTo(a + 10, y - 46 * z); x.lineTo(a, y); x.stroke(); glow(x, a, y, 32 * z, 0.75, "#ffb050"); }
          else if (fall === "hail") oval(x, a, y, 4 * z, 5 * z, "#eef6ff"); else glow(x, a, y, 9 * z, 0.75, "#f0f5ff", 0.7);
        }
      }
      if (f.has("wind") || f.has("spirit")) for (let i = 0; i < 7; i++) { const q = (t * (0.1 + 0.03 * (i % 3)) + i / 7) % 1, a = -950 + q * 1900, b = -110 - i * 62; line(x, [[a - 190, b + 12], [a - 90, b - 16 + Math.sin(t + i) * 9], [a + 20, b + 12], [a + 130, b - 6]], alpha(f.has("spirit") ? "#fff2cc" : "#ffffff", 0.4 * Math.sin(q * Math.PI)), f.has("spirit") ? 7 : 3); if (f.has("spirit")) glow(x, a + 110, b, 96, 0.5 * Math.sin(q * Math.PI), "#ffeebc"); }
      if (f.has("dust")) for (let i = 0; i < 12; i++) glow(x, ((i * 190 + t * 34) % 1700) - 850, 10 - (i % 4) * 34, 120, 0.2, "#c8a078", 0.8, false);
      if (f.has("mist")) for (let i = 0; i < 11; i++) glow(x, ((i * 200 + t * 13) % 2000) - 1000, -30 - (i % 3) * 46, 210, 0.26, "#d8dcec", 0.8, false);
      if (!only && f.has("waves") && !watery(this.place) && !inside(this.place)) { x.fillStyle = vertical(x, 50, 190, alpha(l.water, 0), alpha(l.water, 0.8), l.waterDeep); x.fillRect(-1300, 50, 2600, 720); }
      if (!only && f.has("waves") && !watery(this.place)) for (let i = 0; i < 3; i++) { x.strokeStyle = `rgba(230,246,255,${0.5 - i * 0.12})`; x.lineWidth = 5; x.beginPath(); for (let a = -1000; a <= 1000; a += 24) x.lineTo(a, 66 + i * 32 + Math.sin(a * 0.02 + t * 1.6 + i) * 9); x.stroke(); }
      if (!only && f.has("quake")) for (let i = 0; i < 4; i++) { let a = -420 + i * 260, b = 10; x.strokeStyle = "rgba(10,4,14,.8)"; x.lineWidth = 5; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 6; k++) { a += 18 + r() * 34; b += (r() - 0.35) * 32; x.lineTo(a, b); } x.stroke(); }
    });
    if (f.has("darkness") || f.has("blood")) layer(0, () => { x.fillStyle = f.has("blood") ? "rgba(110,8,14,.3)" : "rgba(4,3,14,.42)"; x.fillRect(-4000, -4000, 8000, 8000); });
  }
}

function animalBasket(x: Ctx, l: Light) { const c = tones("#a87c44", l); poly(x, [[-56, -34], [56, -34], [42, 2], [-42, 2]], c[1]); line(x, [[-56, -34], [0, -28], [56, -34]], c[0], 6); }

/** The opening: a comet crosses the night and becomes the star, as in the Christmas film. */
export function paintOpening(m: Moment, k: number, sprites: Sprites) {
  const { x, t, layer } = m, l = lightOf("desert", "night");
  paintSetting({ x, place: "desert", light: l, seed: 11, t, scroll: 0, sprites, layer, ownLight: true });
  const fly = (u: number): [number, number] => { const q = 1 - u; return [q * q * -640 - 2 * q * u * 200, q * q * -1010 + 2 * q * u * -900 + u * u * -560]; };
  layer(0.6, () => {
    const u = 1 - Math.pow(1 - clamp(k / 2.6), 3), bright = smooth(k / 0.5), tail = 1 - smooth((k - 2) / 1.8);
    if (tail > 0) {
      for (let i = 0; i < 64; i++) { const v = u - i * 0.0088 * Math.min(1, (1 - u) * 3 + 0.25); if (v < 0) break; const [a, b] = fly(v); glow(x, a, b, 27 * (1 - i / 70) + 5, 0.34 * bright * tail * (1 - i / 64), "#ffd896"); }
      const r = random(77);
      for (let i = 0; i < 90; i++) { const born = r(), side = r() - 0.5, life = 1 + r() * 2, age = k - 2.6 * born, s = 4 + r() * 7; if (age < 0 || age > life) continue; const [a, b] = fly(1 - Math.pow(1 - born, 3)); glow(x, a + side * 80 * age, b + side * 40 + age * 40, s, (1 - age / life) * (0.6 + 0.4 * Math.sin(t * 9 + i)), "#ffe0a0"); }
    }
    const [a, b] = fly(u); star(x, a, b, 62 + 16 * easeOut((k - 2) / 1.4), bright, t);
  });
}

/** The closing: the star over Bethlehem, with snow in the Christmas season. */
export function paintEnding(m: Moment, snow: boolean, sprites: Sprites) {
  const { x, t, layer } = m;
  paintSetting({ x, place: "city", light: lightOf("city", "night"), seed: 29, t, scroll: 0, sprites, layer, ownLight: true });
  layer(0.6, () => { star(x, 0, -720, 66, 1, t); beam(x, 0, -720, -60, 210, 0.45); });
  if (snow) layer(1.1, () => { const r = random(77); for (let i = 0; i < 120; i++) { const z = Math.pow(r(), 1.8), y = ((r() * 1500 + t * (34 + z * 110)) % 1500) - 1150; glow(x, (r() - 0.5) * 1900 + Math.sin(t * (0.5 + z) + r() * TAU) * (12 + z * 26), y, (2 + z * 7) * 1.9, 0.4 + 0.5 * z, i % 5 ? "#f0f5ff" : "#ffdea0", 0.75); } });
}
