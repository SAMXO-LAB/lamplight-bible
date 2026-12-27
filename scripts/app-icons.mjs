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
// The same icon in the colours of each theme (mobile/icon/themes.json); burgundy is the one above. The app picks one of
// them by the theme (AppIconPlugin), so a new theme also needs an <activity-alias> in AndroidManifest.xml.
const paint = (markup, { fold, pages = "#fff1d6", ribbon = "#f2b340", comet = "#ffd27a", words = "#fff6e4" }) =>
  markup.replaceAll("#1c040b", fold).replaceAll("#fff1d6", pages).replaceAll("#f2b340", ribbon).replaceAll("#ffd27a", comet).replaceAll("#fff6e4", words);
const XML = '<?xml version="1.0" encoding="utf-8"?>\n';
for (const [theme, colours] of Object.entries(JSON.parse(readFileSync("mobile/icon/themes.json", "utf8")))) {
  const [top, bottom] = colours.cover;
  await draw(`${RES}/drawable-xxxhdpi/ic_${theme}.png`, 432, svg(`<g transform="translate(202.24 202.24) scale(.605)">${paint(pages + art, colours)}</g>`));
  writeFileSync(`${RES}/drawable/ic_${theme}_cover.xml`, `${XML}<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <gradient android:angle="270" android:startColor="${top}" android:endColor="${bottom}" />
</shape>
`);
  writeFileSync(`${RES}/mipmap-anydpi-v26/ic_${theme}.xml`, `${XML}<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_${theme}_cover" />
    <foreground android:drawable="@drawable/ic_${theme}" />
    <monochrome android:drawable="@drawable/ic_monochrome" />
</adaptive-icon>
`);
}
// While the app opens: the comet and the words, inside the circle that it cuts out of the picture.
await draw(`${RES}/drawable-xxhdpi/splash.png`, 864, svg(title, "-75 -233 1286 1286"));
await browser.close();
