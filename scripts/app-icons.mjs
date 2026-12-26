/** Draws the icons and opening pictures of the Android app from mobile/icon (needs Playwright): node scripts/app-icons.mjs */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

// Playwright is not one of the site's packages; use the one installed on the computer.
const { chromium } = createRequire(`${execSync("npm root -g").toString().trim()}/`)("playwright");

const read = (name) => {
  const svg = readFileSync(`mobile/icon/${name}.svg`, "utf8").replace(/<metadata>[\s\S]*<\/metadata>/, "");
  return svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));
};
const [cover, pages, art] = ["background", "pages", "art"].map(read);
const ribbon = art.slice(0, art.indexOf("/>") + 2);
const title = art.slice(ribbon.length); // the comet and the words
const svg = (content, viewBox = "0 0 1024 1024") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${content}</svg>`;

const browser = await chromium.launch();
const draw = async (file, px, markup) => {
  const page = await browser.newPage({ viewport: { width: px, height: px } });
  await page.setContent(`<style>*{margin:0}body{background:none}svg{display:block;width:100%}</style>${markup}`);
  mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
  writeFileSync(file, await page.screenshot({ omitBackground: true }));
  await page.close();
};

// Android: a picture 108 units wide, of which a phone shows the middle 72 in a shape of its own choice.
const RES = "mobile/android/app/src/main/res";
for (const [density, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await draw(`${RES}/mipmap-${density}/ic_launcher_background.png`, 108 * scale, svg(cover));
  await draw(`${RES}/mipmap-${density}/ic_launcher_foreground.png`, 108 * scale, svg(`<g transform="translate(202.24 202.24) scale(.605)">${pages}${art}</g>`));
}
// While the app opens: the comet and the words, inside the circle that it cuts out of the picture.
await draw(`${RES}/drawable-xxhdpi/splash.png`, 864, svg(title, "-75 -233 1286 1286"));
await browser.close();
