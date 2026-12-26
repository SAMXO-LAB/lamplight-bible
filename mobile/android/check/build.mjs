/** Builds this version of the app and a made-up next one, signed alike and shrunk like a release: out/now.apk and out/next.apk. */
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const NOTE = "public/app/version.json";
const OUT = "mobile/android/check/out";
const before = readFileSync(NOTE, "utf8");
const now = JSON.parse(before);
const next = { ...now, code: now.code + 1, name: "9.9", news: ["Made up to try an update"] };

mkdirSync(OUT, { recursive: true });
const build = (name) => {
  const { status } = spawnSync("./gradlew", ["assembleDebug", "-Pshrink", "--console=plain"], { cwd: "mobile/android", stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
  copyFileSync("mobile/android/app/build/outputs/apk/debug/app-debug.apk", `${OUT}/${name}.apk`);
};
build("now");
try {
  writeFileSync(NOTE, JSON.stringify(next));
  build("next");
} finally {
  writeFileSync(NOTE, before);
}
writeFileSync(`${OUT}/version.json`, JSON.stringify(next));
