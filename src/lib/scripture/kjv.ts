import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cachedLoader, readChapter, type LocalCode, type RawBook } from "./local";

export * from "./local";

/** Reads the bundled translations from disk. */
export const diskLoader = cachedLoader(async (code, bookId) => JSON.parse(await readFile(path.join(process.cwd(), "data", code, `${bookId}.json`), "utf8")) as RawBook);

/** A chapter from one of the bundled public-domain translations. */
export const getLocalChapter = (code: LocalCode, bookId: string, chapter: number) => readChapter(diskLoader, code, bookId, chapter);
