/**
 * Opens the app on a simulated iPhone and keeps what page.js says, with a picture whenever it asks for one.
 * node mobile/ios/check/run.mjs [name of the iPhone]. Results are in mobile/ios/check/out.
 */
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const simctl = (...args) => execFileSync("xcrun", ["simctl", ...args], { encoding: "utf8", maxBuffer: 1e8 });
const OUT = here("out");
const APP = "com.biblecomet.app";
const LIMIT = 15 * 60_000;
mkdirSync(OUT, { recursive: true });

const phones = Object.entries(JSON.parse(simctl("list", "devices", "available", "-j")).devices)
  .filter(([system]) => system.includes("iOS"))
  .flatMap(([system, list]) => list.map((d) => ({ ...d, system: system.split(".").pop() })))
  .filter((d) => d.name.startsWith("iPhone"));
const phone = phones.findLast((d) => d.name === process.argv[2]) ?? phones.findLast((d) => /Pro$/.test(d.name)) ?? phones.at(-1);
if (!phone) throw new Error("There is no simulated iPhone here");

const lines = [`${phone.name}, ${phone.system}`];
const say = (line) => { lines.push(line); console.log(line); };
simctl("bootstatus", phone.udid, "-b");
const clock = () => simctl("status_bar", phone.udid, "override", "--time", "9:41", "--batteryState", "charged", "--batteryLevel", "100");
clock();
simctl("install", phone.udid, here("../App/build/Build/Products/Debug-iphonesimulator/App.app"));

const picture = (name) => simctl("io", phone.udid, "screenshot", `${OUT}/${name}.png`);
const camera = createServer((req, res) => {
  if (/^\/[\w-]+$/.test(req.url)) picture(req.url.slice(1));
  res.end();
}).listen(8123);

const log = [];
let failed = true;
await new Promise((done) => {
  const app = spawn("xcrun", ["simctl", "launch", "--console-pty", "--terminate-running-process", phone.udid, APP]);
  const stop = (why) => { say(why); clearTimeout(late); app.kill(); done(); };
  const late = setTimeout(() => stop("FAIL not finished in time"), LIMIT);
  let rest = "";
  const read = (chunk) => {
    rest += chunk;
    const parts = rest.split(/\r?\n/);
    rest = parts.pop();
    for (const line of parts) {
      log.push(line);
      const said = line.match(/CHECK (\w+) ?(.*)/);
      if (!said) continue;
      const [, kind, text] = said;
      if (kind === "shot") picture(text);
      else if (kind === "done") { failed = lines.some((l) => l.startsWith("FAIL")); return stop("Finished"); }
      else say(`${kind} ${text}`);
    }
  };
  app.stdout.on("data", read);
  app.stderr.on("data", read);
  app.on("close", () => { clearTimeout(late); done(); });
});

camera.close();
camera.closeAllConnections();

// iOS 26.1 and later can refuse every new icon of an app (error 35) until the phone starts again: developer.apple.com/forums/thread/809474
simctl("shutdown", phone.udid);
simctl("boot", phone.udid);
simctl("bootstatus", phone.udid);
clock();

// then with real taps and swipes, App/Taps
const taps = spawnSync("xcodebuild", [
  "test-without-building", "-project", here("../App/App.xcodeproj"), "-scheme", "App", "-derivedDataPath", here("../App/build"),
  "-destination", `id=${phone.udid}`, "-resultBundlePath", `${OUT}/taps.xcresult`,
], { encoding: "utf8", maxBuffer: 1e8, timeout: LIMIT, env: { ...process.env, TEST_RUNNER_PICTURES: OUT } });
const tapsLog = `${taps.stdout}\n${taps.stderr}`;
for (const l of tapsLog.split("\n")) if (/^Test Case .*(passed|failed)|error: /.test(l)) say(l.replace(/^.*error: /, "").slice(0, 300));
if (taps.status !== 0) { say("FAIL taps"); failed = true; }
log.push("", tapsLog);

writeFileSync(`${OUT}/log.txt`, log.join("\n"));
const report = [...lines, "", ...log.filter((l) => /error|warn/i.test(l)).slice(0, 25).map((l) => l.slice(0, 300))].join("\n");
writeFileSync(`${OUT}/report.txt`, report);
if (process.env.GITHUB_ACTIONS) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\`\`\`\n${report}\n\`\`\`\n`);
  console.log(`::notice title=iPhone app::${report.replace(/%/g, "%25").replace(/\r/g, "").replace(/\n/g, "%0A")}`);
}
process.exit(failed ? 1 : 0);
