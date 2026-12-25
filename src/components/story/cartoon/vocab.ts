/**
 * Vocabulary of the picture-story scene language.
 *
 * A scene is a short string of space-separated tokens, for example
 *   "garden day man:walk> woman:reach< tree-fruit snake rays"
 * - one place and one time of day
 * - cast:  role[:pose][<|>][@x][*n]   e.g. elder:pray<  sheep*5  soldier:fight>@70
 * - props: name[@x][*n]               e.g. altar@50  tent@20
 * - fx:    name                       e.g. rays rain stars
 * Positions are percentages across the frame. Without them the engine lays the scene out.
 */

export const PLACES = [
  "garden", "field", "desert", "wilderness", "hills", "mountain", "river", "sea", "lake", "city", "palace",
  "temple", "house", "prison", "cave", "camp", "heaven", "void", "valley", "road", "shore", "vineyard",
] as const;
export type Place = (typeof PLACES)[number];

export const TIMES = ["dawn", "day", "dusk", "night", "storm"] as const;
export type Time = (typeof TIMES)[number];

export const ROLES = [
  "man", "woman", "elder", "oldwoman", "youth", "boy", "girl", "baby", "king", "queen", "prophet", "priest",
  "soldier", "army", "angel", "shepherd", "crowd", "jesus", "disciples", "servant", "giant", "pharaoh",
  "wiseman", "farmer", "fisherman", "leper", "child", "mary", "joseph",
] as const;
export type Role = (typeof ROLES)[number];

export const POSES = [
  "stand", "walk", "run", "kneel", "pray", "bow", "sit", "lie", "point", "carry", "fight", "weep",
  "hug", "lead", "teach", "cheer", "reach", "sleep", "dead", "look", "throw", "eat", "plant", "build", "dance", "play",
] as const;
export type Pose = (typeof POSES)[number];

export const PROPS = [
  // nature
  "tree", "palm", "olive", "tree-fruit", "vine", "bush", "burningbush", "reeds", "flowers", "rock", "stone", "rocks",
  "sheaves", "grain", "thorns", "fig",
  // animals
  "sheep", "goat", "ram", "lamb", "cow", "ox", "donkey", "camel", "horse", "lion", "bear", "snake", "dove", "raven",
  "birds", "fish", "bigfish", "locusts", "frogs", "pig", "eagle", "calf",
  // places & structures
  "tent", "altar", "well", "ark", "boat", "ship", "tower", "city", "walls", "gate", "throne", "temple", "house",
  "palace", "pillar", "tomb", "cross", "crosses", "manger", "stable", "table", "wagon", "chariot", "stairs",
  "pit", "furnace", "idol", "tabernacle", "ark-covenant", "lampstand", "bed", "window", "prisonbars", "pyramid",
  "ruins", "fortress", "market", "synagogue", "statue",
  // objects
  "scroll", "tablets", "sword", "spear", "sling", "harp", "trumpet", "cup", "bread", "jar", "jars", "sacks",
  "coat", "crown", "staff", "net", "basket", "lamp", "fire", "gifts", "coins", "bowl", "chains", "shield",
  "money", "book", "seal", "anchor", "rope",
  // sky things
  "rainbow", "bigstar", "moon", "sun", "cloudpillar", "firepillar", "cloud", "seawall", "dovelight",
] as const;
export type PropName = (typeof PROPS)[number];

/** More things that only the chapter films paint, for the words of the verses (film/painted/things.ts). */
export const FILM_PROPS = [
  "heart", "globe", "honey", "milk", "oil", "seeds", "door", "key", "wheel", "bow", "axe", "knife", "footprints", "ring",
  "robe", "shoes", "bones", "yoke", "plough", "pot", "bricks", "jewels", "veil", "armour", "scales", "pen", "branch",
  "fruits", "grapes", "fountain", "whirlwind", "nest", "deer", "wolf", "dog", "fox", "leopard", "dragon", "bee", "ant",
] as const;
export type FilmProp = (typeof FILM_PROPS)[number];
export type AnyProp = PropName | FilmProp;

export const FX = [
  "rays", "glow", "rain", "lightning", "stars", "firerain", "smoke", "sparkles", "wind", "dust", "darkness",
  "waves", "spirit", "tongues", "hail", "quake", "blood", "snow", "mist", "light",
] as const;
export type Fx = (typeof FX)[number];
