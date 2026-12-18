export interface TranslationInfo {
  /** Short code shown in the UI, e.g. "NKJV" or "KJV". */
  abbreviation: string;
  name: string;
  /** True only when the text comes from a licensed NKJV source. */
  isNKJV: boolean;
  publicDomain: boolean;
  /** Copyright / attribution line that must be displayed with the text. */
  copyright: string;
}

export interface Verse {
  n: number;
  /** Plain text. Square brackets [..] mark translator-supplied words (KJV only). */
  text: string;
  /** Starts a new paragraph. */
  paragraph?: boolean;
  /** Words of Jesus (red letter): true for the whole verse, or [start, end) character ranges into `text`. */
  jesus?: true | [number, number][];
}

export interface ChapterText {
  translation: TranslationInfo;
  bookId: string;
  chapter: number;
  verses: Verse[];
  /** API.Bible usage-tracking token, if the provider issued one. */
  fumsToken?: string;
}

export interface SearchHit {
  bookId: string;
  chapter: number;
  verse: number;
  text: string;
  reference: string;
}

export interface SearchResult {
  translation: TranslationInfo;
  total: number;
  hits: SearchHit[];
}

export interface ScriptureProvider {
  readonly info: TranslationInfo;
  getChapter(bookId: string, chapter: number): Promise<ChapterText | null>;
  search(query: string, opts?: { limit?: number; offset?: number; bookIds?: string[] }): Promise<SearchResult>;
}
