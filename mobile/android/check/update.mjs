/**
 * Installs out/now.apk on the simulated phone and lets the app update itself to out/next.apk, which this
 * computer serves in place of the website. Usage: node update.mjs <API level>. Pictures and a report go to out/.
 * Then it changes the theme and looks at the app's icon.
 * Pages are used through the WebView's debugger, and the phone's own screens with real taps.
 */
import { execFileSync } from "node:child_process";
import { createReadStream, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

const API = Number(process.argv[2]);
const OUT = new URL("out/", import.meta.url).pathname;
const APP = "com.biblecomet.app";
const report = [];
const say = (line) => { console.log(line); report.push(line); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8", maxBuffer: 1e8 });
const quiet = (...args) => { try { return adb(...args); } catch { return ""; } };
let shots = 0;
const shot = (name) => { try { writeFileSync(`${OUT}${String(++shots).padStart(2, "0")}-${name}.png`, execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 1e8 })); } catch { /* the phone is busy */ } };

async function until(what, f, seconds = 60) {
  const end = Date.now() + seconds * 1000;
  let last;
  while (Date.now() < end) {
    try {
      const got = await f();
      if (got) return got;
    } catch (e) { last = e; }
    await wait(700);
  }
  throw new Error(`Waited ${seconds} s for ${what}${last ? ` (${last.message})` : ""}`);
}

// ---- the website: breaks off once in the middle, as a phone's connection does
const file = `${OUT}next.apk`;
const { size } = statSync(file);
let broken = false;
let resumed = false;
createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.url.startsWith("/app/version.json")) return res.end(readFileSync(`${OUT}version.json`));
  if (req.url === "/app/android") return res.writeHead(302, { Location: "/next.apk" }).end();
  if (req.url !== "/next.apk") return res.writeHead(404).end();
  const from = Number(/bytes=(\d+)-/.exec(req.headers.range ?? "")?.[1] ?? 0);
  resumed ||= from > 0;
  res.writeHead(from ? 206 : 200, { "Content-Length": size - from, ETag: '"one"', ...(from && { "Content-Range": `bytes ${from}-${size - 1}/${size}` }) });
  const out = createReadStream(file, { start: from });
  let sent = 0;
  out.on("data", (part) => {
    sent += part.length;
    if (!broken && sent > size / 3) { broken = true; res.destroy(); out.destroy(); }
  });
  out.on("error", () => res.destroy());
  out.pipe(res);
}).listen(8000);

// ---- the app's page
async function page(script) {
  const pid = adb("shell", "pidof", APP).trim();
  adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
  const [tab] = (await (await fetch("http://localhost:9333/json")).json()).filter((t) => t.type === "page");
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((yes, no) => { socket.onopen = yes; socket.onerror = () => no(new Error("no debugger")); });
  try {
    return await new Promise((yes, no) => {
      setTimeout(() => no(new Error("the page does not answer")), 10_000);
      socket.onmessage = ({ data }) => {
        const { result } = JSON.parse(data);
        if (result?.exceptionDetails) no(new Error(result.exceptionDetails.exception?.description ?? "error in the page"));
        else yes(result?.result?.value);
      };
      socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: script, returnByValue: true, awaitPromise: true } }));
    });
  } finally { socket.close(); }
}
const press = (label) => until(`the button "${label}"`, () => page(`(() => { const b = [...document.querySelectorAll("button, a")].find((b) => b.innerText.trim().startsWith(${JSON.stringify(label)})); b?.click(); return !!b; })()`));
const text = () => page("document.body.innerText");

// ---- the phone's own screens
function nodes() {
  quiet("shell", "uiautomator", "dump", "/sdcard/ui.xml");
  return [...quiet("shell", "cat", "/sdcard/ui.xml").matchAll(/<node [^>]*>/g)].map(([n]) => {
    const get = (k) => new RegExp(` ${k}="([^"]*)"`).exec(n)?.[1] ?? "";
    const [x1, y1, x2, y2] = get("bounds").match(/\d+/g).map(Number);
    return { text: get("text"), type: get("class"), checkable: get("checkable") === "true", checked: get("checked") === "true", x: (x1 + x2) >> 1, y: (y1 + y2) >> 1 };
  });
}
const tap = ({ x, y }) => adb("shell", "input", "tap", String(x), String(y));
const inFront = () => /mCurrentFocus=.*?([\w.]+)\/|topResumedActivity=.*? ([\w.]+)\//.exec(adb("shell", "dumpsys", "window", "windows") + adb("shell", "dumpsys", "activity", "activities"));
const version = () => /versionName=(\S+)/.exec(adb("shell", "dumpsys", "package", APP))?.[1];
const open = () => adb("shell", "am", "start", "-W", "-n", `${APP}/.AppActivity`);

try {
  const next = JSON.parse(readFileSync(`${OUT}version.json`, "utf8"));
  adb("reverse", "tcp:8000", "tcp:8000");
  // A slow simulated phone puts "Pixel Launcher isn't responding" over the screens this taps on. If Bible Comet itself hangs or closes, a step below still fails.
  adb("shell", "settings", "put", "global", "hide_error_dialogs", "1");
  adb("install", `${OUT}now.apk`);
  if (API >= 33) adb("shell", "pm", "grant", APP, "android.permission.POST_NOTIFICATIONS");
  const old = version();
  say(`Android API ${API}, Bible Comet ${old}`);
  open();
  await until("the app", () => page("document.readyState === 'complete' && !!window.Capacitor"));
  const web = Number(await page("Number(/Chrome\\/(\\d+)/.exec(navigator.userAgent)[1])"));
  await page("localStorage.setItem('kept', 'yes')");
  // The oldest simulated phones have a browser part from their year, too old for the app's pages. Real ones update it.
  // There the check talks to the native part alone.
  const pages = web >= 111;
  say(`Chrome ${web} inside: ${pages ? "using the app's own buttons" : "using the native part only"}`);
  const allowed = async () => (await page(`Capacitor.nativePromise("Updates", "allowed", {})`)).allowed;

  if (pages) {
    await until("the offer on the home screen", async () => (await text()).includes("Update available"));
    shot("offer");
    await press("Update available");
    await wait(900);
    shot("sheet");
    await press("Update");
    await wait(300);
    if (!(await text()).includes("Your phone asks for this once")) await page("[...document.querySelectorAll('[role=dialog] button')].find((b) => b.innerText.trim() === 'Update').click()");
    await until("the page about allowing it", async () => (await text()).includes("Your phone asks for this once"));
    shot("allow");
    await press("Allow");
  } else {
    if (await allowed()) throw new Error("allowed before anyone allowed it");
    await page(`Capacitor.nativePromise("Updates", "allow", {}), 0`);
  }

  const toggle = await until("the phone's switch", () => nodes().find((n) => (n.checkable || /Switch/.test(n.type)) && !n.checked), 40);
  shot("switch");
  tap(toggle);
  await wait(1500);
  shot("switch-on");
  say("PASS the phone's switch opens, and is turned on");
  if (!quiet("shell", "pidof", APP).trim()) say("(this Android closed the app when the switch was turned on)");
  adb("shell", "input", "keyevent", "4");
  await wait(2500);
  shot("back");
  if (!/biblecomet/.test(quiet("shell", "dumpsys", "activity", "activities").match(/topResumedActivity.*|mResumedActivity.*/)?.[0] ?? "")) { say("(the app did not come back by itself)"); open(); }

  if (pages) {
    const seen = await until("the download", async () => /Downloading|Installing/.exec(await text())?.[0] ?? (version() === next.name && "Installed"), 20);
    say(`PASS goes on by itself after the switch: ${seen}`);
    shot("downloading");
  } else {
    await until("the app again", () => page("!!window.Capacitor"));
    if (!(await allowed())) throw new Error("not allowed after the switch");
    await page(`window.trying = Capacitor.nativePromise("Updates", "download", { url: "http://localhost:8000/app/android" })
      .then(() => Capacitor.nativePromise("Updates", "install", {})).catch((e) => console.error("update", e.message)), 0`);
  }

  let asked = false;
  await until("the new version", () => {
    if (version() === next.name) return true;
    if (API >= 31 && !pages) return false;
    const now = nodes();
    const yes = now.find((n) => /^(update|install)$/i.test(n.text) && /Button/.test(n.type));
    if (yes && now.some((n) => /want to (update|install)|update this app/i.test(n.text))) {
      if (!asked) shot("android-asks");
      asked = true;
      tap(yes);
    }
    return false;
  }, 150);
  say(`PASS updated from ${old} to ${version()} inside the app, ${asked ? "after Android asked" : "without a question"}`);
  if (API >= 31 && asked) throw new Error("Android asked, though it should not have to");
  say(resumed ? "PASS the download went on after the connection broke" : "FAIL the download did not go on where it broke off");
  await wait(3000);
  shot("after");
  // Android tells the app that it was replaced only once everything is in place, and closes an app that was opened before that.
  const since = Date.now();
  await until("the notification after the update", () => quiet("shell", "dumpsys", "notification", "--noredact").includes("Bible Comet is up to date"), 60);
  say(`PASS the notification says it is up to date (${Math.round((Date.now() - since) / 1000) + 3} s after the new version was in)`);
  adb("shell", "cmd", "statusbar", "expand-notifications");
  await wait(1500);
  shot("notification");
  adb("shell", "cmd", "statusbar", "collapse");
  open();
  await until("the new app", () => page("document.readyState === 'complete' && !!window.Capacitor"));
  say((await page("localStorage.getItem('kept')")) === "yes" ? "PASS what was saved is still there" : "FAIL saved things are gone");
  if (pages) {
    await wait(4000);
    say((await text()).includes("Update available") ? "FAIL still offers the update" : "PASS no longer offers an update");
  }
  shot("new-version");

  // the icon: put one on the home screen by hand, change the theme, leave the app
  const icons = () => nodes().filter((n) => n.text === "Bible Comet");
  const home = async () => { adb("shell", "input", "keyevent", "3"); await wait(2500); };
  await home();
  adb("shell", "input", "swipe", "540", "1900", "540", "500", "250");
  await wait(2500);
  const [inList] = icons();
  if (inList) adb("shell", "input", "draganddrop", String(inList.x), String(inList.y), "540", "1100", "2500");
  await wait(2000);
  await home();
  const placed = icons().length > 0;
  shot("home-burgundy");
  for (const theme of ["midnight", "rosewater", "burgundy"]) {
    open();
    await until("the app", () => page("!!window.Capacitor"));
    const pid = adb("shell", "pidof", APP).trim();
    await page(pages ? `document.documentElement.dataset.theme = "${theme}", 0` : `Capacitor.nativePromise("AppIcon", "set", { theme: "${theme}" })`);
    await wait(1500);
    await home();
    await wait(2500);
    shot(`home-${theme}`);
    const entry = adb("shell", "cmd", "package", "query-activities", "--brief", "-a", "android.intent.action.MAIN", "-c", "android.intent.category.LAUNCHER", APP).match(/com\.biblecomet\.app\/\S+/g) ?? [];
    const right = entry.length === 1 && entry[0].endsWith(theme === "burgundy" ? "/.MainActivity" : `/.icons.${theme}`);
    say(`${right ? "PASS" : "FAIL"} the icon of ${theme}: ${entry.join(", ")}`);
    if (adb("shell", "pidof", APP).trim() !== pid) say("FAIL the app was closed for its new icon");
    if (placed) say(`${icons().length ? "PASS" : "FAIL"} the icon on the home screen stays there`);
  }
  if (!placed) say("(no icon could be put on this home screen)");
} catch (e) {
  say(`FAIL ${e.message}`);
  shot("failed");
  say(`(in front: ${inFront()?.[1] ?? inFront()?.[2]}: ${nodes().map((n) => n.text + (n.checkable ? ` [${n.checked ? "on" : "off"}]` : "")).filter(Boolean).slice(0, 40).join(" | ")})`);
  const log = quiet("logcat", "-d", "-t", "8000");
  writeFileSync(`${OUT}log.txt`, log);
  // what the phone itself did to the app, readable without downloading the log
  log.split("\n").filter((l) => l.includes(APP) && /Killing|Force stop|ANR in|FATAL|has died|am_kill|START u0|PACKAGE_REPLACED|crash/i.test(l)).slice(-25).forEach((l) => say(`log ${l.slice(6, 220)}`));
}
writeFileSync(`${OUT}report.txt`, report.join("\n"));
const failed = report.some((l) => l.startsWith("FAIL"));
console.log(`::${failed ? "error" : "notice"} title=Update on API ${API}::${report.join("%0A")}`);
process.exit(failed ? 1 : 0);
