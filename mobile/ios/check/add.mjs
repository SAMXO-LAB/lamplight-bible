/** Adds page.js and voices.mjs to the pages inside the iPhone app, for a build that is only for checking. `npx cap sync ios` takes it out again. */
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";

const APP = new URL("../App/App/public/", import.meta.url);
copyFileSync(new URL("page.js", import.meta.url), new URL("check.js", APP));
copyFileSync(new URL("voices.mjs", import.meta.url), new URL("check-voices.mjs", APP));
const index = new URL("index.html", APP);
const html = readFileSync(index, "utf8");
if (!html.includes("/check.js")) writeFileSync(index, html.replace("<head>", '<head><script src="/check.js"></script>'));
