/** Draws the Android launcher icons. Run it when the icon changes (needs Playwright): node scripts/app-icons.mjs icon.svg */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

// Playwright is not one of the site's packages; use the one installed on the computer.
const { chromium } = createRequire(`${execSync("npm root -g").toString().trim()}/`)("playwright");

const RES = "mobile/android/app/src/main/res";
const svg = readFileSync(process.argv[2], "utf8").replace(/<metadata>[\s\S]*<\/metadata>/, "");
const inner = svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));
const backdrop = '<rect width="512" height="512" fill="url(#bg)"/>';
const defs = inner.slice(0, inner.indexOf("</defs>") + "</defs>".length);

// An adaptive icon is 108 units wide, of which a phone shows the middle 72 in a shape of its own choice.
const layers = {
  ic_launcher_foreground: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><svg x="26.5" y="25.5" width="55" height="55" viewBox="0 0 512 512" overflow="visible">${inner.replace(backdrop, "")}</svg></svg>`,
  ic_launcher_background: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}${backdrop}</svg>`,
};
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const browser = await chromium.launch();
for (const [density, scale] of Object.entries(DENSITIES)) {
  mkdirSync(`${RES}/mipmap-${density}`, { recursive: true });
  const px = 108 * scale;
  const page = await browser.newPage({ viewport: { width: px, height: px } });
  for (const [name, markup] of Object.entries(layers)) {
    await page.setContent(`<style>*{margin:0}body{background:none}body>svg{display:block;width:100%}</style>${markup}`);
    writeFileSync(`${RES}/mipmap-${density}/${name}.png`, await page.screenshot({ omitBackground: true }));
  }
  await page.close();
}
await browser.close();
