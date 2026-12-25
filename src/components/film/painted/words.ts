import { PLACES, POSES, ROLES, TIMES, FX, type Place, type Pose, type Role } from "@/components/story/cartoon/vocab";
import { parseScene } from "@/components/story/cartoon/parse";
import { inside, watery } from "./light";
import { DEEDS, NAMES, PEOPLE, PRIVATE, THINGS } from "./lexicon";

/**
 * Turns the words of a verse into pictures: "And God made two great lights" gives a sky with a sun and a moon
 * just as the words are spoken. The dictionary is lexicon.ts; this file reads a verse with it, works out who
 * does what, and says which scene should be up from which word.
 */

/** A picture for a stretch of a verse. `from` is where it starts, 0 to 1 through the text. */
export interface Cue { from: number; scene: string }

type Entry =
  | { kind: "thing"; tokens: string[] }
  | { kind: "deed"; pose: Pose | "rise" | "say" | "wash"; tokens: string[] }
  | { kind: "people"; role: Role; n: number; tokens: string[] }
  | { kind: "name"; roles: Role[]; her: boolean }
  | { kind: "god" }
  | { kind: "nothing" };

const ROLE_SET = new Set<string>(ROLES), PLACE_SET = new Set<string>(PLACES), TIME_SET = new Set<string>(TIMES), FX_SET = new Set<string>(FX), POSE_SET = new Set<string>(POSES);
const GROUPS = new Set<Role>(["crowd", "army", "disciples"]);
const HER = new Set<Role>(["woman", "oldwoman", "queen", "girl", "mary"]);
const HIM = new Set<Role>(["man", "elder", "youth", "boy", "king", "prophet", "priest", "soldier", "angel", "shepherd", "jesus", "servant", "giant", "pharaoh", "wiseman", "farmer", "fisherman", "leper", "child", "joseph"]);
/** Things only seen under the open sky. */
const OUTDOORS = new Set("tree palm olive tree-fruit vine fig reeds grain sheaves thorns seeds sheep goat ram cow ox donkey camel horse lion bear raven birds locusts pig eagle deer wolf dog fox leopard dragon bee ant nest tent well ark tower city walls gate temple palace house tomb cross crosses chariot tabernacle pyramid ruins fortress synagogue statue rainbow bigstar moon sun cloudpillar firepillar cloud globe rock rocks plough whirlwind footprints flowers wheel".split(" "));
/** What grows on dry land. */
const ROOTED = new Set(["seeds", "thorns", "grain", "sheaves", "tree-fruit", "fig", "vine", "plough", "deer", "wolf", "ant"]);
const WEATHER = new Set(["rain", "lightning", "stars", "firerain", "hail", "snow", "wind"]);
const COUNT: Record<string, number> = { two: 2, both: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 7, nine: 7, ten: 7, twelve: 7 };
const NOT = new Set(["no", "not", "neither", "nor", "never", "without", "none", "cannot"]);
/** Names that are tribes everywhere but in the story of their fathers. */
const TRIBES = new Set(["judah", "levi", "benjamin", "manasseh", "ephraim", "reuben", "simeon"]);

// ── the dictionary ──
const forms = (w: string) => { const [stem, ...ends] = w.split("/"); return ends.length ? [stem, ...ends.map((e) => stem + e)] : [stem]; };
let book: Map<string, { words: string[]; entry: Entry }[]> | null = null;
function dictionary() {
  if (book) return book;
  const d = new Map<string, { words: string[]; entry: Entry }[]>();
  const add = (keys: string, entry: Entry) => {
    for (const key of keys.split(",")) {
      const parts = key.trim().split(" ").map(forms);
      let all: string[][] = [[]];
      for (const p of parts) all = all.flatMap((a) => p.map((q) => [...a, q]));
      for (const words of all) { const list = d.get(words[0]); if (list) list.push({ words, entry }); else d.set(words[0], [{ words, entry }]); }
    }
  };
  const lines = (s: string) => s.trim().split("\n").filter((q) => q.includes("=")).map((q) => { const k = q.indexOf("="); return [q.slice(0, k), q.slice(k + 1).trim()] as const; });
  for (const [k, v] of lines(THINGS)) add(k, v ? { kind: "thing", tokens: v.split(" ") } : { kind: "nothing" });
  for (const [k, v] of lines(DEEDS)) {
    const t = v.split(" "), i = t.findIndex((q) => q.startsWith(":")), pose = i >= 0 ? (t[i].slice(1) as Pose) : null;
    add(k, pose ? { kind: "deed", pose, tokens: t.filter((_, j) => j !== i) } : { kind: "thing", tokens: t });
  }
  for (const [k, v] of lines(PEOPLE)) { const [who, ...tokens] = v.split(" "), [role, n] = who.split("*"); add(k, { kind: "people", role: role as Role, n: Number(n ?? 1), tokens }); }
  for (const [k, v] of lines(NAMES)) { const t = v.split(" "); add(k, t[0] === "GOD" ? { kind: "god" } : { kind: "name", roles: t.slice(1) as Role[], her: t[0] === "w" }); }
  // the longest phrase first; of two alike, the later one
  for (const list of d.values()) list.reverse().sort((a, b) => b.words.length - a.words.length);
  return (book = d);
}

// ── reading a verse ──
interface Word { w: string; at: number; /** A pause follows. */ stop: boolean }
function wordsOf(text: string): Word[] {
  const out: Word[] = [];
  for (const m of text.toLowerCase().matchAll(/([a-z]+(?:['’][a-z]*)?)([^a-z]*)/g)) out.push({ w: m[1].replace("’", "'"), at: m.index, stop: /[,;:.?!()]/.test(m[2]) });
  return out;
}

interface Someone { role: Role; n: number; pose?: Pose; said?: boolean; /** Only meant by "he", or by "we" and "I". */ quiet?: "he" | "we" }
/** One picture in the making. */
interface Picture { at: number; end: number; place?: Place; time?: string; people: Someone[]; things: Map<string, number>; fx: Set<string> }
const empty = (at: number): Picture => ({ at, end: at, people: [], things: new Map(), fx: new Set() });
const bare = (p: Picture) => !p.people.length && !p.things.size && !p.fx.size && !p.place && !p.time;

type Who = Role | "GOD" | null;

/** Reads the verses of one part in order, remembering who "he" and "they" are. */
export class Reader {
  private readonly place: Place;
  private readonly time: string;
  private readonly inScene: Map<string, Pose | true>;
  private readonly sceneProps: Set<string>;
  private he: Who = null; private she: Who = null; private they: Who = null; private speaker: Who = null;
  /** How many "they" are. */
  private many = 1;
  /** The part's own scene is full of people and things. */
  private busy: boolean;
  private readonly lead: Role | null;
  /** The pictures shown lately, so the same one does not come back in every verse. */
  private shown: string[] = [];

  constructor(scene: string, private readonly bookId = "") {
    const s = parseScene(scene);
    this.place = s.place; this.time = s.time;
    this.inScene = new Map(s.cast.map((c) => [c.role, c.pose]));
    this.sceneProps = new Set([s.place, ...s.props.map((p) => p.name), ...s.fx]);
    this.he = s.cast.find((c) => HIM.has(c.role))?.role ?? null;
    this.she = s.cast.find((c) => HER.has(c.role))?.role ?? null;
    this.they = s.cast.find((c, i) => GROUPS.has(c.role) || c.n > 1 || s.cast.some((q, j) => j < i && q.role === c.role) || c.role === "wiseman")?.role ?? null;
    this.many = this.they ? company(this.they, s.cast.filter((c) => c.role === this.they).reduce((n, c) => n + c.n, 0)) : 1;
    this.lead = (this.he ?? this.she) as Role | null;
    this.busy = s.cast.length + s.props.length >= 3;
  }

  /** Some things are different in different books: Noah's ark is not the ark of the covenant, nor the basket of Moses. */
  private known(name: string, text: string) {
    if (name === "ark" && this.bookId && !["GEN", "MAT", "LUK", "HEB", "1PE", "2PE"].includes(this.bookId)) return /flags|bulrushes/i.test(text) ? "basket" : "ark-covenant";
    if ((name === "cross" || name === "crosses") && this.bookId && !NEW.has(this.bookId)) return "light";
    return name;
  }

  private look(roles: Role[]): Role { return roles.find((r) => this.inScene.has(r)) ?? roles[0]; }

  /** `seconds` is how long the verse is spoken; pictures are kept long enough to be seen. */
  read(text: string, seconds: number): Cue[] {
    if (PRIVATE.test(text)) { this.shown.push(""); return []; }
    const clauses = this.clauses(text), len = Math.max(1, text.length), secs = (a: number) => (a / len) * seconds;
    const cues: Picture[] = [];
    for (const c of clauses) {
      if (bare(c) || !this.fresh(c)) continue;
      const last = cues[cues.length - 1];
      if (!last || secs(c.at - last.at) >= SHORTEST) { cues.push(c); continue; }
      if (this.join(last, c)) continue;
      const wait = SHORTEST - secs(c.at - last.at);
      if (wait <= 1.3) cues.push({ ...c, at: last.at + (SHORTEST / seconds) * len });
    }
    const out: Cue[] = [];
    for (const c of cues) {
      if (seconds - secs(c.at) < 1.5 && out.length) continue;
      const scene = this.compose(c);
      if (!scene || scene === out[out.length - 1]?.scene || this.shown.slice(-3).includes(scene)) continue;
      out.push({ from: c.at / len, scene });
    }
    this.shown.push(...(out.length ? out.map((c) => c.scene) : [""]));
    return out;
  }

  private clauses(text: string): Picture[] {
    const d = dictionary(), words = wordsOf(text), out: Picture[] = [];
    let p = empty(0), subject: Someone | "GOD" | null = null, earlier: Someone | "GOD" | null = null, came = false, since = 0;
    const close = (at: number) => {
      // people who are only meant need something to do, or something to do it with
      p.people = p.people.filter((s) => !s.quiet || (s.pose && !QUIET.has(s.pose)) || (s.quiet === "he" && p.things.size > 0));
      if (subject) earlier = subject;
      p.end = at; if (!bare(p)) out.push(p);
      p = empty(at); subject = null; came = false; since = 0;
    };
    const put = (tokens: string[], n: number, no: boolean) => {
      for (const q of tokens) {
        const [head, count] = q.split("*"), [word, pose] = head.split(":"), name = this.known(word, text);
        if (ROLE_SET.has(name)) { if (!no) this.add(p, { role: name as Role, n: Number(count ?? 1), pose: pose as Pose | undefined }); }
        else if (PLACE_SET.has(name) && !BUILDINGS.has(name)) p.place = name as Place;
        else if (TIME_SET.has(name)) { if (!no) p.time = name; }
        else if (FX_SET.has(name)) { if (!no) p.fx.add(name); }
        else { const k = n > 1 && !SINGLE.has(name) ? n : Number(count ?? 1); p.things.set(name, Math.max(p.things.get(name) ?? 0, k)); }
      }
    };
    for (let i = 0; i < words.length; ) {
      const { w, at } = words[i], hit = d.get(w)?.find((e) => e.words.every((q, k) => words[i + k]?.w === q && (k === e.words.length - 1 || !words[i + k].stop)));
      const n = hit ? hit.words.length : 1, last = words[i + n - 1];
      const before = words[i - 1]?.w ?? "", no = NOT.has(before) || (NOT.has(words[i - 2]?.w ?? "") && !words[i - 1]?.stop);
      if (bare(p)) p.at = since ? p.at : at;
      const entry = hit?.entry;
      if (entry && !(no && entry.kind !== "name" && entry.kind !== "god")) {
        const count = COUNT[before] ?? COUNT[words[i - 2]?.w ?? ""] ?? 0;
        if (entry.kind === "thing") put(entry.tokens, count, no);
        else if (entry.kind === "god") { subject = "GOD"; this.he = "GOD"; }
        else if (entry.kind === "people" || entry.kind === "name") {
          let role: Role, many = 1;
          if (entry.kind === "name") {
            const tribe = TRIBES.has(w) && this.bookId !== "GEN", other = w === "lot" && !["GEN", "LUK", "2PE"].includes(this.bookId);
            if (other) { i += n; continue; }
            role = tribe ? "crowd" : this.look(entry.roles);
            // the visions call Ezekiel and Daniel "son of man"
            if (hit!.words[0] === "son" && (this.bookId === "EZK" || this.bookId === "DAN")) role = "prophet";
          } else { role = entry.role === "child" && this.inScene.has("baby") ? "baby" : entry.role; many = count || entry.n; put(entry.tokens, 0, no); if (w === "man" && role === "man" && this.bookId && this.lead && this.inScene.has(this.lead) && before === "the") role = this.lead; }
          const someone = this.add(p, { role, n: many });
          if (someone) { if (came && !someone.pose) { someone.pose = "walk"; came = false; } if (!subject || JOINS.has(before) || TURNS.has(before)) subject = someone; }
          if (entry.kind === "name") this.meant(role, many);
        } else if (entry.kind === "deed") {
          put(entry.tokens, 0, no);
          const pose = entry.pose === "say" ? "teach" : entry.pose === "rise" ? "stand" : entry.pose === "wash" ? null : entry.pose;
          if (entry.pose === "say") this.speaker = subject === "GOD" ? "GOD" : subject ? (subject as Someone).role : this.speaker;
          if (subject && subject !== "GOD") { const s = subject as Someone; if (!s.quiet) this.meant(s.role, s.n); if (pose && (!s.pose || (s.said && entry.pose !== "say"))) { s.pose = fit(pose, s.role); s.said = entry.pose === "say"; } }
          else if (pose && !subject && entry.pose !== "say") {
            // "there came wise men"; "and Abraham rose up, and took the wood": it is still Abraham
            if (pose === "walk" && (before === "there" || before === "then")) came = true;
            else if (earlier && earlier !== "GOD" && (JOINS.has(before) || i === 0 || words[i - 1].stop)) { const s = earlier as Someone, now = this.add(p, { role: s.role, n: s.n, quiet: "he" }); if (now) { now.pose ??= fit(pose, s.role); subject = now; } }
          }
        }
      } else if (!hit) {
        const next = words[i + 1]?.w, open = (w === "he" || w === "him" || w === "they" || w === "them") && (next === "that" || next === "which" || next === "who");
        const who: Who = open ? (w[0] === "h" ? "man" : "crowd") : w === "he" ? this.he : w === "she" ? this.she : w === "they" ? this.they : w === "i" ? (this.speaker ?? this.lead) : w === "we" || w === "ye" ? this.they : null;
        // God, or somebody the scene does not know
        if (who === "GOD" || (!who && /^(he|she|they)$/.test(w))) subject = "GOD";
        else if (who) { const s = this.add(p, { role: who, n: !open && who === this.they && /^(they|we|ye)$/.test(w) ? this.many : 1, quiet: open ? undefined : w === "i" || w === "we" || w === "ye" ? "we" : "he" }, true); if (s) subject = s; }
      }
      i += n; since++;
      const length = last.at + last.w.length - p.at;
      // a picture lasts to the end of its clause; a long clause is told in two
      if (last.stop ? !bare(p) : length > 46 && /^(and|but|for|that|when|which|who|then|because|if)$/.test(words[i]?.w ?? "")) close(words[i]?.at ?? text.length);
      else if (last.stop) { if (subject) earlier = subject; subject = null; p.at = words[i]?.at ?? text.length; since = 0; }
    }
    close(text.length);
    return out;
  }

  /** Who "he", "she" and "they" are from now on. */
  private meant(role: Role, n: number) { if (GROUPS.has(role) || n > 1) { this.they = role; this.many = company(role, n); } else if (HER.has(role)) this.she = role; else this.he = role; }

  /** Someone enters the picture. `quiet` people were only meant by "he" or "they". */
  private add(p: Picture, s: Someone, quiet = false): Someone | null {
    const same = p.people.find((q) => q.role === s.role);
    if (same) { same.n = Math.max(same.n, s.n); if (!s.quiet) same.quiet = undefined; if (s.pose) same.pose ??= s.pose; return same; }
    if (p.people.length >= 3 || (GROUPS.has(s.role) && p.people.some((q) => GROUPS.has(q.role)))) return quiet ? null : p.people[p.people.length - 1];
    p.people.push(s); return s;
  }

  /** Does the picture show anything that the part's own scene does not? */
  private fresh(c: Picture) {
    // in a crowded scene, whoever and whatever is spoken of is looked at closely
    const named = (s: Someone) => this.busy && !s.quiet;
    // a crowd standing there, a beam of light or an empty night tell nobody anything
    const plain = c.people.every((s) => (!s.pose || QUIET.has(s.pose)) && (s.role === "crowd" || s.role === "man" || (this.inScene.has(s.role) && !named(s))));
    if (plain && !c.things.size && (!c.place || c.place === this.place) && [...c.fx].every((q) => q === "rays")) return false;
    if ((c.place && c.place !== this.place) || (c.time && c.time !== this.time)) return true;
    if (this.busy && (c.things.size || c.people.some((s) => named(s) && s.role !== "crowd" && s.role !== "man"))) return true;
    for (const q of c.things.keys()) if (!this.sceneProps.has(q)) return true;
    for (const q of c.fx) if (!this.sceneProps.has(q)) return true;
    return c.people.some((s) => !this.inScene.has(s.role) || (s.pose && !QUIET.has(s.pose) && this.inScene.get(s.role) !== s.pose));
  }

  /** Put both in one picture when there is room. */
  private join(a: Picture, b: Picture) {
    if ((a.place && b.place && a.place !== b.place) || (a.time && b.time && a.time !== b.time)) return false;
    const things = new Set([...a.things.keys(), ...b.things.keys()]), people = new Set([...a.people, ...b.people].map((q) => q.role));
    if (things.size > 4 || people.size > 3 || things.size + people.size > (people.size > 2 ? 4 : 5)) return false;
    a.place ??= b.place; a.time ??= b.time;
    for (const [k, n] of b.things) a.things.set(k, Math.max(n, a.things.get(k) ?? 0));
    for (const q of b.fx) a.fx.add(q);
    for (const q of b.people) this.add(a, q);
    a.end = b.end; return true;
  }

  private compose(c: Picture): string | null {
    let place = c.place ?? this.place, time = c.time ?? this.time;
    const things = [...c.things].slice(0, 5), has = (n: string) => c.things.has(n);
    // nobody but the family is in the stable
    const people: Someone[] = has("manger") ? [{ role: "mary", n: 1 }, { role: "joseph", n: 1 }, { role: "baby", n: 1 }] : [...c.people];
    // a baby is in its mother's arms, not in a king's, nor left alone
    if (people.some((s) => s.role === "baby") && !people.some((s) => HER.has(s.role)) && !has("basket")) {
      const mother: Someone = { role: this.inScene.has("mary") ? "mary" : "woman", n: 1 }, king = people.findIndex((s) => s.role === "king" || s.role === "pharaoh");
      if (king >= 0) people.splice(king, 1, mother); else people.unshift(mother);
    }
    const open = things.some(([n]) => OUTDOORS.has(n)) || [...c.fx].some((q) => WEATHER.has(q));
    if (open && inside(place)) place = "field";
    if (watery(place) && !c.place && things.some(([n]) => ROOTED.has(n))) place = "field";
    if (place === "void" && ((things.length && c.place !== "void") || people.length)) place = "field";
    if (has("bigfish") || has("ship")) place = "sea";
    if (has("fish") && !["sea", "lake", "shore"].includes(place)) place = "lake";
    // each light has its own sky
    if (has("sun") && has("moon")) time = "dusk"; else if (has("sun") && (time === "night" || time === "storm")) time = "day"; else if (has("moon") || has("bigstar") || c.fx.has("stars")) time = time === "dawn" || time === "dusk" ? time : "night";
    if (c.fx.has("light") && !c.time && time === "day" && !things.length && !people.length) time = "dawn";
    // violence is told by soldiers, never by or to the little ones
    const cast = people.map((s) => {
      let pose = s.pose;
      if (pose && LITTLE.has(s.role) && (pose === "fight" || pose === "dead")) pose = undefined;
      if (s.role === "jesus" && pose && ["dead", "fight", "throw", "bow", "lie"].includes(pose)) pose = undefined;
      if (pose && (GROUPS.has(s.role) || s.n > 3) && ["lie", "sleep", "dead", "sit", "eat"].includes(pose)) pose = undefined;
      return `${s.role}${pose && pose !== "stand" ? `:${pose}` : ""}${s.n > 1 && !GROUPS.has(s.role) ? `*${Math.min(s.n, 5)}` : ""}`;
    });
    // the small things of a crowded picture are lost; keep it clear
    const props = things.slice(0, cast.length > 1 ? 2 : cast.length ? 3 : 4).map(([n, k]) => (k > 1 ? `${n}*${k}` : n));
    const fx = [...c.fx].filter((q) => !(time === "day" && q === "stars") && !(q === "darkness" && c.fx.has("light"))).slice(0, 3);
    if (!cast.length && !props.length && !fx.length && place === this.place && time === this.time) return null;
    return [place, time, ...cast, ...props, ...fx].join(" ");
  }
}

const NEW = new Set("MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(" "));
/** Seconds a picture stays up at least. */
const SHORTEST = 2.6;
/** Poses that say little; they are no reason for a picture of their own. */
const QUIET = new Set<Pose>(["stand", "look", "teach", "point", "reach"]);
/** Words before a deed of the one last spoken of. */
const JOINS = new Set(["and", "then", "but", "or", "also", "to", "immediately", "straightway"]);
/** Words after which somebody else may act. */
const TURNS = new Set(["that", "when", "for", "while", "until", "till", "because", "if", "so"]);
const LITTLE = new Set<Role>(["baby", "child", "boy", "girl"]);
/** Things of which there is only ever one. */
const SINGLE = new Set(["sun", "moon", "globe", "heart", "cross", "crosses", "city", "temple", "rainbow", "ark", "ark-covenant", "tabernacle", "throne", "pyramid", "cloud", "table", "ship", "whirlwind", "fountain", "footprints", "dragon", "bees", "nest", "tomb", "scales", "book", "lampstand", "altar"]);
/** Words that name both a place and a building: a verse shows the building. */
const BUILDINGS = new Set(["city", "palace", "temple", "house"]);

/** How many "they" are: the wise men and the shepherds are three, others at least two. */
function company(role: Role, n: number) { return GROUPS.has(role) ? 1 : role === "wiseman" || role === "shepherd" ? 3 : Math.min(3, Math.max(2, n)); }

/** A pose for somebody of this kind. */
function fit(pose: Pose, role: Role): Pose | undefined {
  if (role === "baby") return undefined;
  if (GROUPS.has(role) && (pose === "teach" || pose === "point" || pose === "reach")) return undefined;
  if (role === "crowd" && pose === "fight") return "run";
  return POSE_SET.has(pose) ? pose : undefined;
}
