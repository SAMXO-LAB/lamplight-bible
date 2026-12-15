export type SceneMotif =
  | "creation" | "garden" | "fall" | "ark" | "stars" | "altar" | "bush" | "sea" | "mountain"
  | "field" | "shepherd" | "wings" | "city" | "hill" | "night" | "tomb" | "nativity" | "cross"
  | "fire" | "boat" | "furnace" | "lion" | "vine" | "scroll" | "road" | "harp" | "tree" | "well"
  | "walls" | "crown" | "dove" | "river" | "light" | "temple" | "none";

export type SceneTime = "dawn" | "day" | "dusk" | "night" | "storm";

export interface SceneSpec {
  motif: SceneMotif;
  time: SceneTime;
  water?: boolean;
}

export type ArtStatus = "needed" | "commissioned" | "in_review" | "approved";
export type ContentStatus = "missing" | "draft" | "reviewed" | "published";

export interface ChapterEntry {
  title: string;
  overview: string;
  events: string[];
  characters: string[];
  themes: string[];
  /** Verse numbers within this chapter. Text is always fetched from the scripture provider. */
  keyVerses: number[];
  reflection: string;
  /** Chapter ids, e.g. "JHN.1" */
  related: string[];
  scene: SceneSpec;
  /** Direction for the illustrator. */
  brief: string;
  art?: { status: ArtStatus; src?: string; alt?: string; artist?: string; license?: string };
  status?: ContentStatus;
}

export type BookChapters = Record<number, ChapterEntry>;
