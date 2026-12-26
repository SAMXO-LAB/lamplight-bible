/**
 * Makes the web part of the phone app: every page as plain files in /out, ready for `npx cap sync`.
 * See mobile/README.md.
 */
import { spawnSync } from "node:child_process";
import { cp, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";

const OUT = "out";

const build = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_APP: "1", NEXT_PUBLIC_SITE_URL: "https://www.biblecomet.com" },
});
if (build.status !== 0) process.exit(build.status ?? 1);

// The three English translations, which search, verse cards and the translation menu read.
for (const code of ["kjv", "bsb", "web"]) await cp(`data/${code}`, `${OUT}/scripture/${code}`, { recursive: true });

// Fetched from the website when someone asks for them (`remote` in src/lib/app/env.ts): 890 MB together.
// The rest is for browsers and search engines only.
const extra = ["voices/v1", "voices/README.md", "texts/world", "sw.js", "screenshots", "app/bible-comet.apk", "sitemap.xml", "robots.txt", "opengraph-image", ...(await readdir(OUT)).filter((f) => /^google.*\.html$/.test(f))];
for (const p of extra) await rm(path.join(OUT, p), { recursive: true, force: true });

// The app opens at index.html and moves between pages with their .txt files, so the other .html files are not used.
let size = 0;
for (const f of await readdir(OUT, { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const p = path.join(f.parentPath, f.name);
  if (f.name.endsWith(".html") && p !== path.join(OUT, "index.html")) await rm(p);
  else size += (await stat(p)).size;
}
console.log(`\nThe app's files are in /${OUT}: ${Math.round(size / 1e6)} MB before packing.`);
