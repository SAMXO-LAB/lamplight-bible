import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

const dir = path.join(process.cwd(), "node_modules/@fontsource/cormorant-garamond/files");
let cache: Promise<{ name: string; data: ArrayBuffer; weight: 500 | 600; style: "normal" | "italic" }[]> | null = null;

const load = async (file: string) => {
  const b = await readFile(path.join(dir, file));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

/** Cormorant Garamond (SIL OFL) for share images. Satori needs woff/ttf, not woff2. */
export function ogFonts() {
  return (cache ??= Promise.all([
    load("cormorant-garamond-latin-600-normal.woff").then((data) => ({ name: "Cormorant", data, weight: 600 as const, style: "normal" as const })),
    load("cormorant-garamond-latin-500-italic.woff").then((data) => ({ name: "Cormorant", data, weight: 500 as const, style: "italic" as const })),
  ]));
}
